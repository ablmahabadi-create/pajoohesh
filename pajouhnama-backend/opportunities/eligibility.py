"""Rule-based Eligibility Engine (spec §14).

This engine is deliberately *not* AI and never produces a definitive verdict.
It evaluates each criterion independently and returns one of:

* ``compatible``
* ``mismatch``
* ``needs_review``

The overall result is never "definitely eligible".
"""

from __future__ import annotations

from dataclasses import dataclass, field

from common.choices import EligibilityResult
from common.clock import now as clock_now

COMPATIBLE = EligibilityResult.COMPATIBLE
MISMATCH = EligibilityResult.MISMATCH
NEEDS_REVIEW = EligibilityResult.NEEDS_REVIEW

OVERALL_MISMATCH = "mismatch"
OVERALL_NEEDS_REVIEW = "needs_review"
OVERALL_COMPATIBLE_WITH_CHECKED = "compatible_with_checked_criteria"

ASPECT_LABELS = {
    "scientific_participation": "Scientific participation",
    "principal_investigator": "Principal investigator role",
    "financial_support_receipt": "Receiving financial support",
    "payment_from_country": "Receiving payment from a specific country",
    "execution_country": "Allowed execution country",
    "host": "Having a host",
    "research_partner": "Having a research partner",
    "legal_entity": "Suitable legal entity",
}


@dataclass
class CriterionResult:
    criterion_id: str
    criterion_title: str
    user_value: object
    required_value: object
    result: str
    reason: str
    mandatory: bool = True
    evidence: str = ""
    source_reference: str = ""
    related_document: str = ""
    clarification_question: str = ""
    aspect: str = ""

    def as_dict(self) -> dict:
        return {
            "criterion_id": self.criterion_id,
            "criterion_title": self.criterion_title,
            "user_value": self.user_value,
            "required_value": self.required_value,
            "result": self.result,
            "reason": self.reason,
            "mandatory": self.mandatory,
            "evidence": self.evidence,
            "source_reference": self.source_reference,
            "related_document": self.related_document,
            "clarification_question": self.clarification_question,
            "aspect": self.aspect,
        }


@dataclass
class UserContext:
    applicant_type: str = ""
    academic_degree: str = ""
    career_stage: str = ""
    expertise: list[str] = field(default_factory=list)
    residence_country: str = ""
    nationality: str = ""
    execution_country: str = ""
    host_country: str = ""
    has_university_host: bool | None = None
    has_supporting_organization: bool | None = None
    has_research_partner: bool | None = None
    has_international_partner: bool | None = None
    institutional_application_capacity: bool | None = None
    languages: list[str] = field(default_factory=list)
    co_funding_capacity: object = None
    legal_entity_type: str = ""
    industry_collaboration_status: str = ""
    intended_role: str = ""

    @classmethod
    def from_payload(cls, payload: dict | None) -> "UserContext":
        payload = payload or {}
        known = {f for f in cls.__dataclass_fields__}  # type: ignore[attr-defined]
        return cls(**{k: v for k, v in payload.items() if k in known})


def _norm(value) -> str:
    from common.normalization import normalize_for_search

    return normalize_for_search(str(value)) if value else ""


def _allowed_match(user_value, allowed) -> bool:
    if not user_value:
        return False
    user_key = _norm(user_value)
    allowed_keys = {_norm(item) for item in allowed or []}
    if "all" in allowed_keys or "no_restriction" in allowed_keys:
        return True
    return user_key in allowed_keys


def _criterion(criterion_id, title, required, user, mandatory=True, aspect="", evidence="",
               source_reference="", clarification="") -> CriterionResult:
    """Evaluate a "user value in required list" style criterion."""
    allowed = required.get("allowed") or required.get("values") or []
    excluded = {_norm(item) for item in (required.get("excluded") or [])}
    if user and _norm(user) in excluded:
        return CriterionResult(
            criterion_id, title, user, allowed, MISMATCH,
            f"{user!r} is explicitly excluded.", mandatory=mandatory, aspect=aspect,
            evidence=evidence, source_reference=source_reference,
        )
    if not user:
        return CriterionResult(
            criterion_id, title, user, allowed, NEEDS_REVIEW,
            "The required information was not provided.", mandatory=mandatory, aspect=aspect,
            evidence=evidence, source_reference=source_reference,
            clarification_question=clarification or f"Please provide your {title.lower()}.",
        )
    if _allowed_match(user, allowed):
        return CriterionResult(
            criterion_id, title, user, allowed, COMPATIBLE,
            "Matches the announced requirement.", mandatory=mandatory, aspect=aspect,
            evidence=evidence, source_reference=source_reference,
        )
    return CriterionResult(
        criterion_id, title, user, allowed, MISMATCH,
        "Does not match the announced requirement.", mandatory=mandatory, aspect=aspect,
        evidence=evidence, source_reference=source_reference,
    )


def _bool_requirement(criterion_id, title, required_flag, user_flag, aspect="",
                      required_label="required") -> CriterionResult:
    if required_flag is None:
        return CriterionResult(
            criterion_id, title, user_flag, required_flag, NEEDS_REVIEW,
            "It is not announced whether this is required.", mandatory=False, aspect=aspect,
        )
    if not required_flag:
        return CriterionResult(
            criterion_id, title, user_flag, required_flag, COMPATIBLE,
            "This is not required.", mandatory=False, aspect=aspect,
        )
    if user_flag is None:
        return CriterionResult(
            criterion_id, title, user_flag, required_flag, NEEDS_REVIEW,
            f"This is {required_label} but you have not declared it.", mandatory=True, aspect=aspect,
            clarification_question=f"Can you provide this ({title.lower()})?",
        )
    if user_flag:
        return CriterionResult(
            criterion_id, title, user_flag, required_flag, COMPATIBLE,
            "Declared and required.", mandatory=True, aspect=aspect,
        )
    return CriterionResult(
        criterion_id, title, user_flag, required_flag, MISMATCH,
        f"This is {required_label} and you do not have it.", mandatory=True, aspect=aspect,
    )


def criteria_from_opportunity(opportunity) -> list[dict]:
    """Synthesize criteria from an opportunity's own structured fields."""
    criteria: list[dict] = []
    seen_stored = False
    for condition in opportunity.eligibility_criteria.all():
        seen_stored = True
        criteria.append(
            {
                "id": str(condition.pk),
                "type": condition.criterion_type,
                "title": condition.criterion_title or condition.criterion_type,
                "value": condition.value or {},
                "mandatory": condition.mandatory,
                "original_text": condition.original_text,
                "evidence": condition.notes,
                "source_reference": getattr(condition.source, "name", "") if condition.source_id else "",
                "related_document": getattr(condition.document, "name", "") if condition.document_id else "",
                "aspect": _aspect_for(condition.criterion_type),
                "verification_status": condition.verification_status,
                "unknown_status": condition.unknown_status,
                "machine_evaluable": condition.machine_evaluable,
            }
        )

    def add(cid, title, value, mandatory=True, aspect="", evidence=""):
        criteria.append(
            {
                "id": cid,
                "type": cid,
                "title": title,
                "value": value,
                "mandatory": mandatory,
                "original_text": "",
                "evidence": evidence,
                "source_reference": "structured opportunity fields",
                "related_document": "",
                "aspect": aspect,
            }
        )

    if opportunity.local_host_required and not any(item["type"] in {"host", "requires_host"} for item in criteria):
        add(
            "requires_host",
            "Local host / physical presence",
            {"required": True},
            aspect="host",
            evidence=opportunity.geographic_notes or opportunity.geographic_restrictions,
        )
    eligible_countries = list(
        opportunity.country_links.filter(role="eligible_applicant").values_list("country__iso_code", flat=True)
    )
    if eligible_countries:
        add(
            "eligible_country",
            "Eligible applicant country",
            {"allowed": eligible_countries},
            aspect="financial_support_receipt",
        )
    return criteria


def _aspect_for(criterion_type: str) -> str:
    mapping = {
        "applicant_type": "principal_investigator",
        "academic_degree": "principal_investigator",
        "career_stage": "principal_investigator",
        "nationality": "financial_support_receipt",
        "residence": "financial_support_receipt",
        "residence_country": "financial_support_receipt",
        "execution_country": "execution_country",
        "host": "host",
        "requires_host": "host",
        "research_partner": "research_partner",
        "legal_entity": "legal_entity",
        "legal_entity_type": "legal_entity",
    }
    return mapping.get(criterion_type, "")


class EligibilityEngine:
    def evaluate(self, opportunity, payload: dict | None = None, at=None) -> dict:
        context = UserContext.from_payload(payload)
        results: list[CriterionResult] = []

        for criterion in criteria_from_opportunity(opportunity):
            results.append(self._evaluate_criterion(criterion, context))

        results.extend(self._derived_checks(opportunity, context))
        results.extend(self._co_funding_check(opportunity, context))

        overall = self._overall(results)
        aspects = self._aspects(results)
        return {
            "generated_at": (at or clock_now()).isoformat(),
            "overall_result": overall,
            "overall_note": _overall_note(overall),
            "criteria": [r.as_dict() for r in results],
            "aspects": aspects,
        }

    def _evaluate_criterion(self, criterion: dict, ctx: UserContext) -> CriterionResult:
        ctype = criterion["type"]
        value = criterion.get("value") or {}
        cid = criterion["id"]
        title = criterion["title"]
        mandatory = criterion.get("mandatory", True)
        aspect = criterion.get("aspect", "")
        evidence = criterion.get("evidence", "")
        source_reference = criterion.get("source_reference", "")

        if criterion.get("unknown_status") or criterion.get("verification_status") in {"unknown", "needs_review", "conflicting", "outdated"} or criterion.get("machine_evaluable") is False:
            return CriterionResult(cid, title, None, value, NEEDS_REVIEW,
                                   "The requirement is unverified or requires manual review.",
                                   mandatory=mandatory, aspect=aspect, evidence=evidence,
                                   source_reference=source_reference,
                                   related_document=criterion.get("related_document", ""))

        if ctype in {"applicant_type", "applicant_types"}:
            return _criterion(cid, title, value, ctx.applicant_type, mandatory, aspect, evidence, source_reference)
        if ctype in {"academic_degree", "degree"}:
            return _criterion(cid, title, value, ctx.academic_degree, mandatory, aspect, evidence, source_reference)
        if ctype in {"career_stage"}:
            return _criterion(cid, title, value, ctx.career_stage, mandatory, aspect, evidence, source_reference)
        if ctype in {"nationality", "nationality_requirement"}:
            return _criterion(cid, title, value, ctx.nationality, mandatory, aspect, evidence, source_reference)
        if ctype in {"residence", "residence_country"}:
            return _criterion(cid, title, value, ctx.residence_country, mandatory, aspect, evidence, source_reference)
        if ctype in {"execution_country"}:
            return _criterion(cid, title, value, ctx.execution_country, mandatory, aspect, evidence, source_reference)
        if ctype in {"eligible_country"}:
            return _criterion(cid, title, value, ctx.residence_country or ctx.nationality, mandatory, aspect, evidence, source_reference)
        if ctype in {"legal_entity", "legal_entity_type"}:
            return _criterion(cid, title, value, ctx.legal_entity_type, mandatory, aspect, evidence, source_reference)
        if ctype in {"language", "languages"}:
            user_langs = [ctx.languages] if isinstance(ctx.languages, str) else (ctx.languages or [])
            allowed = value.get("allowed") or value.get("values") or []
            if not user_langs:
                return CriterionResult(cid, title, user_langs, allowed, NEEDS_REVIEW,
                                       "Language requirements were not declared.", mandatory, aspect)
            ok = any(_norm(lang) in {_norm(a) for a in allowed} for lang in user_langs) if allowed else True
            return CriterionResult(
                cid, title, user_langs, allowed, COMPATIBLE if ok else MISMATCH,
                "Language requirement satisfied." if ok else "Language requirement not met.",
                mandatory, aspect,
            )
        if ctype in {"requires_host", "host"}:
            required = value.get("required", True)
            user_flag = ctx.has_university_host
            countries = value.get("countries") or []
            if countries and ctx.has_university_host and not ctx.host_country:
                return CriterionResult(cid, title, ctx.host_country, countries, NEEDS_REVIEW,
                                       "A host is required in a specific country but the host country is unknown.",
                                       mandatory=mandatory, aspect=aspect)
            if countries and ctx.has_university_host and not _allowed_match(ctx.host_country, countries):
                return CriterionResult(cid, title, ctx.host_country, countries, MISMATCH,
                                       "The host country does not match the requirement.",
                                       mandatory=mandatory, aspect=aspect)
            return _bool_requirement(cid, title, required, user_flag, aspect, "mandatory")
        if ctype in {"research_partner", "requires_research_partner"}:
            return _bool_requirement(cid, title, value.get("required", True), ctx.has_research_partner, aspect)
        if ctype in {"international_partner", "requires_international_partner"}:
            return _bool_requirement(
                cid, title, value.get("required", True), ctx.has_international_partner, aspect
            )
        if ctype in {"institutional_capacity", "institutional_application_capacity"}:
            return _bool_requirement(
                cid, title, value.get("required", True), ctx.institutional_application_capacity, aspect
            )
        if ctype in {"expertise", "discipline", "research_experience"}:
            required_keywords = [*(value.get("required_keywords") or []), *(value.get("allowed") or [])]
            if not ctx.expertise:
                return CriterionResult(cid, title, ctx.expertise, required_keywords, NEEDS_REVIEW,
                                       "Your expertise was not provided.", mandatory, aspect,
                                       clarification_question="What is your area of expertise?")
            user_keys = {_norm(e) for e in ctx.expertise}
            required_keys = {_norm(k) for k in required_keywords}
            ok = bool(user_keys & required_keys) if required_keys else False
            return CriterionResult(
                cid, title, ctx.expertise, required_keywords,
                COMPATIBLE if ok else (NEEDS_REVIEW if not required_keys else MISMATCH),
                "Expertise matches." if ok else "Expertise could not be matched automatically.",
                mandatory, aspect,
            )
        # Unknown criterion type -> never guess.
        return CriterionResult(
            cid, title, None, value, NEEDS_REVIEW,
            "This requirement is not machine-evaluable and needs manual review.",
            mandatory, aspect, evidence, source_reference,
            clarification_question=criterion.get("original_text") or "",
        )

    def _derived_checks(self, opportunity, ctx: UserContext) -> list[CriterionResult]:
        results: list[CriterionResult] = []
        if opportunity.international_participation_allowed is False:
            results.append(
                CriterionResult(
                    "derived.international_participation",
                    "Scientific participation (international)",
                    ctx.has_international_partner,
                    False,
                    NEEDS_REVIEW,
                    "International participation status requires verification.",
                    mandatory=False,
                    aspect="scientific_participation",
                )
            )
        if opportunity.iran_participation_status:
            status = _norm(opportunity.iran_participation_status)
            results.append(
                CriterionResult(
                    "derived.iran_participation",
                    "Participation from Iran",
                    ctx.nationality or ctx.residence_country,
                    opportunity.iran_participation_status,
                    COMPATIBLE if status in {"allowed", "permitted"} else NEEDS_REVIEW,
                    f"Announced status: {opportunity.iran_participation_status}.",
                    mandatory=False,
                    aspect="scientific_participation",
                )
            )
        if opportunity.iran_execution_status and _norm(opportunity.iran_execution_status) in {
            "not_allowed", "excluded", "not_permitted",
        }:
            results.append(
                CriterionResult(
                    "derived.execution_country",
                    "Execution country",
                    ctx.execution_country,
                    opportunity.iran_execution_status,
                    MISMATCH if _norm(ctx.execution_country) in {"ir", "iran", "ایران"} else NEEDS_REVIEW,
                    "Execution in Iran is not permitted for this opportunity.",
                    mandatory=False,
                    aspect="execution_country",
                )
            )
        return results

    def _co_funding_check(self, opportunity, ctx: UserContext) -> list[CriterionResult]:
        if opportunity.co_funding_required is None:
            return []
        if not opportunity.co_funding_required:
            return [
                CriterionResult(
                    "derived.co_funding", "Co-funding",
                    ctx.co_funding_capacity, False, COMPATIBLE,
                    "Co-funding is not required.", mandatory=False,
                    aspect="financial_support_receipt",
                )
            ]
        if ctx.co_funding_capacity is None:
            return [
                CriterionResult(
                    "derived.co_funding", "Co-funding",
                    ctx.co_funding_capacity, True, NEEDS_REVIEW,
                    "Co-funding is required but your capacity was not declared.",
                    mandatory=True, aspect="financial_support_receipt",
                    clarification_question="What co-funding can you provide?",
                )
            ]
        if ctx.co_funding_capacity is False or ctx.co_funding_capacity == 0:
            return [CriterionResult("derived.co_funding", "Co-funding", ctx.co_funding_capacity, True,
                                    MISMATCH, "Co-funding is required but unavailable.",
                                    mandatory=True, aspect="financial_support_receipt")]
        return [
            CriterionResult(
                "derived.co_funding", "Co-funding",
                ctx.co_funding_capacity, True, COMPATIBLE,
                "Co-funding capacity declared.", mandatory=True,
                aspect="financial_support_receipt",
            )
        ]

    @staticmethod
    def _overall(results: list[CriterionResult]) -> str:
        mandatory = [r for r in results if r.mandatory]
        if any(r.result == MISMATCH for r in mandatory):
            return OVERALL_MISMATCH
        if any(r.result == NEEDS_REVIEW for r in mandatory):
            return OVERALL_NEEDS_REVIEW
        if not mandatory:
            return OVERALL_NEEDS_REVIEW
        return OVERALL_COMPATIBLE_WITH_CHECKED

    @staticmethod
    def _aspects(results: list[CriterionResult]) -> dict:
        aspects: dict[str, str] = {}
        for r in results:
            if not r.aspect:
                continue
            current = aspects.get(r.aspect)
            aspects[r.aspect] = _worse(current, r.result)
        return {
            key: {"label": ASPECT_LABELS.get(key, key), "result": value}
            for key, value in aspects.items()
        }


def _worse(current: str | None, new: str) -> str:
    order = {MISMATCH: 0, NEEDS_REVIEW: 1, COMPATIBLE: 2}
    if current is None:
        return new
    return current if order.get(current, 3) <= order.get(new, 3) else new


def _overall_note(overall: str) -> str:
    return {
        OVERALL_MISMATCH: "At least one mandatory requirement appears to be violated. Please verify before applying.",
        OVERALL_NEEDS_REVIEW: "Some mandatory information is unknown. The result cannot be confirmed automatically.",
        OVERALL_COMPATIBLE_WITH_CHECKED: (
            "All checked mandatory criteria are compatible. This is not a guarantee of eligibility; "
            "final decisions are made by the funding organisation."
        ),
    }[overall]
