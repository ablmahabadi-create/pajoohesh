# Eligibility engine

Implemented in `opportunities/eligibility.py`. The engine is rule-based and
deterministic. It never returns a definitive "eligible" verdict.

## Results

Each criterion returns one of:

- `compatible` — the provided user value matches the announced requirement.
- `mismatch` — the provided value violates a mandatory requirement or is
  explicitly excluded.
- `needs_review` — information is missing, unverified, unknown, or not
  machine-evaluable.

Overall results:

- `mismatch` — at least one mandatory criterion is violated.
- `needs_review` — some mandatory information is unknown.
- `compatible_with_checked_criteria` — all checked mandatory criteria are
  compatible (not a guarantee of eligibility).

## Criteria sources

1. Stored `EligibilityCondition` rows for the opportunity.
2. Synthesized criteria from structured fields (e.g. `local_host_required`,
   eligible applicant countries from `OpportunityCountry`).
3. Derived checks (international participation, Iran participation/execution,
   co-funding).

## Machine evaluation guard

A stored condition is only evaluated when it is verified and machine-evaluable:

- `verification_status` must not be `unknown`, `needs_review`, `conflicting`,
  or `outdated`.
- `unknown_status` must be false.
- `machine_evaluable` must not be false.

Otherwise the condition yields `needs_review`.

## Supported criterion types

`applicant_type`, `academic_degree`, `career_stage`, `nationality`,
`residence`, `execution_country`, `eligible_country`, `legal_entity`,
`language`, `requires_host`/`host`, `research_partner`,
`international_partner`, `institutional_application_capacity`,
`expertise`/`discipline`, plus co-funding and derived geography checks.

## User context

Passed as `user_context` to `POST /api/v1/eligibility/check/`. For
authenticated users, missing values are filled from `UserProfile`.

## Tests

`opportunities/test_eligibility.py` and the scenario tests in
`opportunities/test_product_scenarios.py` cover verified/unverified
conditions, co-funding, nationality, residence, execution restrictions,
host/partner requirements and student/independent-researcher scenarios.
