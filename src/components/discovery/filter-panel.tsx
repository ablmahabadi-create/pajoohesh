"use client";

import { type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { Country, Discipline, Facets, Organization } from "@/lib/api";
import {
  ACADEMIC_DEGREES,
  ACCEPTANCE_STATUSES,
  APPLICANT_TYPES,
  CAREER_STAGES,
  COLLECTION_TYPES,
  OPPORTUNITY_TYPES,
  SUPPORT_TYPES,
  VALIDITY_STATUSES,
  facetValues,
  label,
  makeT,
  optionsFrom,
  orderingOptions,
} from "@/lib/discovery";
import { pageUrl, withChanges, type DiscoveryQuery } from "@/lib/search-params";

type CheckItem = { value: string; label: string; count: number | null };

function FacetGroup({
  title,
  items,
  selected,
  onToggle,
  open = false,
}: {
  title: string;
  items: CheckItem[];
  selected: string[];
  onToggle: (value: string) => void;
  open?: boolean;
}) {
  if (items.length === 0) return null;
  return (
    <details className="filter-group" open={open}>
      <summary>{title}</summary>
      <div className="facet-list">
        {items.map((item) => (
          <label className="facet-row" key={item.value}>
            <input
              type="checkbox"
              checked={selected.includes(item.value)}
              onChange={() => onToggle(item.value)}
            />
            <span className="facet-label">{item.label}</span>
            {item.count !== null && (
              <span className="facet-count" aria-label={`${item.count}`}>
                {item.count.toLocaleString("fa-IR")}
              </span>
            )}
          </label>
        ))}
      </div>
    </details>
  );
}

function SelectGroup({
  title,
  value,
  onChange,
  options,
  idPrefix,
  open = false,
}: {
  title: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  idPrefix: string;
  open?: boolean;
}) {
  const id = `${idPrefix}-select-${title.replace(/\s+/g, "-")}`;
  return (
    <details className="filter-group" open={open}>
      <summary>{title}</summary>
      <div className="filter-field">
        <label className="sr-only" htmlFor={id}>
          {title}
        </label>
        <select id={id} value={value} onChange={(event) => onChange(event.target.value)}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </details>
  );
}

/**
 * Faceted filter sidebar. Every control maps to a real backend filter; counts
 * come from the API facets for the current result set. Changing a control
 * updates the shareable URL so Refresh, Back and Forward keep working.
 */
export function FilterPanel({
  lang,
  base,
  query,
  en,
  facets,
  countries,
  disciplines,
  organizations,
  full = false,
  mode = "opportunities",
  idPrefix = "aside",
}: {
  lang: string;
  base: string;
  query: DiscoveryQuery;
  en: boolean;
  facets: Facets | undefined;
  countries: Country[];
  disciplines: Discipline[];
  organizations: Organization[];
  full?: boolean;
  mode?: "opportunities" | "search";
  idPrefix?: string;
}) {
  const router = useRouter();
  const t = makeT(en);
  const amountKey = `${query.minAmount}|${query.maxAmount}`;

  function update(patch: Partial<DiscoveryQuery>) {
    router.push(pageUrl(lang, base, withChanges(query, patch)), { scroll: false });
  }

  function toggle(key: "types" | "statuses" | "disciplines", value: string) {
    const list = query[key];
    update({ [key]: list.includes(value) ? list.filter((item) => item !== value) : [...list, value] });
  }

  // Real facet counts. Discipline/organization facets carry names, while the
  // filters accept numeric IDs, so counts are matched back to the lookups.
  const disciplineCounts = new Map<string, number>();
  for (const facet of facetValues(facets, "discipline")) {
    const match = disciplines.find(
      (item) =>
        item.name_fa.trim() === facet.value.trim() ||
        item.name_en.trim().toLowerCase() === facet.value.trim().toLowerCase(),
    );
    if (match) disciplineCounts.set(String(match.id), facet.count);
  }
  const disciplineItems: CheckItem[] = Array.from(disciplineCounts.entries())
    .map(([id, count]) => {
      const item = disciplines.find((entry) => String(entry.id) === id);
      return {
        value: id,
        label: item ? (en ? item.name_en : item.name_fa) : id,
        count,
      };
    })
    .sort((a, b) => (b.count ?? 0) - (a.count ?? 0));

  const countryFacets = facetValues(facets, "country");
  const countryItems: CheckItem[] = countryFacets
    .map((facet) => {
      const match = countries.find(
        (item) => item.iso_code.toUpperCase() === facet.value.toUpperCase(),
      );
      return {
        value: facet.value,
        label: match ? (en ? match.name_en : match.name_fa) : facet.value,
        count: facet.count,
      };
    })
    .sort((a, b) => b.count - a.count);

  const orgFacets = facetValues(facets, "organization");
  const orgOptions = orgFacets
    .map((facet) => {
      const match = organizations.find(
        (item) =>
          item.name.trim() === facet.value.trim() ||
          (item.name_fa || "").trim() === facet.value.trim() ||
          (item.name_en || "").trim() === facet.value.trim(),
      );
      if (!match) return null;
      return {
        value: String(match.id),
        label: `${en ? match.name_en || match.name : match.name_fa || match.name} (${facet.count.toLocaleString("fa-IR")})`,
      };
    })
    .filter((item): item is { value: string; label: string } => item !== null)
    .sort((a, b) => a.label.localeCompare(b.label));

  const currencyItems: CheckItem[] = facetValues(facets, "currency").map((facet) => ({
    value: facet.value,
    label: facet.value,
    count: facet.count,
  }));

  const typeItems: CheckItem[] = facetValues(facets, "opportunity_type").map((facet) => ({
    value: facet.value,
    label: label(OPPORTUNITY_TYPES, facet.value, en),
    count: facet.count,
  }));
  const statusItems: CheckItem[] = facetValues(facets, "acceptance_status").map((facet) => ({
    value: facet.value,
    label: label(ACCEPTANCE_STATUSES, facet.value, en),
    count: facet.count,
  }));
  const validityItems: CheckItem[] = facetValues(facets, "validity_status").map((facet) => ({
    value: facet.value,
    label: label(VALIDITY_STATUSES, facet.value, en),
    count: facet.count,
  }));

  const collectionOptions = (mode === "search"
    ? [
        { value: "", label: t("همه نتایج (فرصت، نیاز و همایش)|All results (opportunities, needs and conferences)") },
        { value: "all", label: t("فقط فرصت‌های پژوهشی|Opportunities only") },
        { value: "needs", label: t("فقط نیازهای پژوهشی|Research needs only") },
        { value: "conferences", label: label(COLLECTION_TYPES, "conferences", en) },
        { value: "open", label: label(COLLECTION_TYPES, "open", en) },
        { value: "upcoming", label: label(COLLECTION_TYPES, "upcoming", en) },
        { value: "rolling", label: label(COLLECTION_TYPES, "rolling", en) },
        { value: "closed", label: label(COLLECTION_TYPES, "closed", en) },
      ]
    : [
        { value: "", label: t("همه فرصت‌ها|All opportunities") },
        { value: "open", label: label(COLLECTION_TYPES, "open", en) },
        { value: "upcoming", label: label(COLLECTION_TYPES, "upcoming", en) },
        { value: "rolling", label: label(COLLECTION_TYPES, "rolling", en) },
        { value: "closed", label: label(COLLECTION_TYPES, "closed", en) },
        { value: "archived", label: label(COLLECTION_TYPES, "archived", en) },
      ]
  );

  const hasFacets = Boolean(facets && Object.keys(facets).length > 0);

  function applyAmount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    update({
      minAmount: String(data.get("min_amount") || "").trim(),
      maxAmount: String(data.get("max_amount") || "").trim(),
    });
  }

  return (
    <div className="filter-panel" aria-label={t("فیلترهای نتایج|Result filters")}>
      <div className="filter-panel__head">
        <strong>{t("فیلترها|Filters")}</strong>
        {hasFacets && (
          <small className="muted">
            {t("تعدادها بر اساس نتایج فعلی|Counts follow current results")}
          </small>
        )}
      </div>

      <SelectGroup
        title={mode === "search" ? t("نوع نتایج|Result scope") : t("وضعیت فراخوان|Call status")}
        value={query.collection}
        onChange={(value) => update({ collection: value })}
        options={collectionOptions}
        idPrefix={idPrefix}
        open
      />

      {full && (
        <SelectGroup
          title={t("مرتب‌سازی|Sort by")}
          value={query.ordering}
          onChange={(value) => update({ ordering: value })}
          options={[
            ...orderingOptions(en),
            ...(orderingOptions(en).some((option) => option.value === query.ordering)
              ? []
              : [{ value: query.ordering, label: query.ordering }]),
          ]}
          idPrefix={idPrefix}
        />
      )}

      <FacetGroup
        title={t("نوع فرصت|Opportunity type")}
        items={typeItems}
        selected={query.types}
        onToggle={(value) => toggle("types", value)}
        open
      />
      <FacetGroup
        title={t("وضعیت|Status")}
        items={statusItems}
        selected={query.statuses}
        onToggle={(value) => toggle("statuses", value)}
        open
      />

      {mode === "opportunities" && (
        <>
          <SelectGroup
            title={t("کشور|Country")}
            value={query.country}
            onChange={(value) => update({ country: value })}
            options={[
              { value: "", label: t("همه کشورها|All countries") },
              ...(countryItems.length > 0
                ? countryItems.map((item) => ({
                    value: item.value,
                    label: `${item.label} (${(item.count ?? 0).toLocaleString("fa-IR")})`,
                  }))
                : countries.map((item) => ({
                    value: item.iso_code,
                    label: en ? item.name_en : item.name_fa,
                  }))),
            ]}
            idPrefix={idPrefix}
          />
          {orgOptions.length > 0 && (
            <SelectGroup
              title={t("سازمان|Organization")}
              value={query.organization}
              onChange={(value) => update({ organization: value })}
              options={[{ value: "", label: t("همه سازمان‌ها|All organizations") }, ...orgOptions]}
              idPrefix={idPrefix}
            />
          )}
        </>
      )}

      <FacetGroup
        title={t("حوزه علمی|Discipline")}
        items={disciplineItems}
        selected={query.disciplines}
        onToggle={(value) => toggle("disciplines", value)}
      />

      {mode === "opportunities" && (
        <>
          <SelectGroup
            title={t("مقطع تحصیلی|Academic degree")}
            value={query.academicDegree}
            onChange={(value) => update({ academicDegree: value })}
            options={[
              { value: "", label: t("همه مقاطع|All degrees") },
              ...optionsFrom(ACADEMIC_DEGREES, en),
            ]}
            idPrefix={idPrefix}
          />
          <SelectGroup
            title={t("مخاطب|Applicant type")}
            value={query.applicantType}
            onChange={(value) => update({ applicantType: value })}
            options={[
              { value: "", label: t("همه مخاطبان|All applicant types") },
              ...optionsFrom(APPLICANT_TYPES, en),
            ]}
            idPrefix={idPrefix}
          />
          <SelectGroup
            title={t("نوع حمایت|Support type")}
            value={query.supportType}
            onChange={(value) => update({ supportType: value })}
            options={[
              { value: "", label: t("همه انواع حمایت|All support types") },
              ...optionsFrom(SUPPORT_TYPES, en),
            ]}
            idPrefix={idPrefix}
          />
          <SelectGroup
            title={t("ارز|Currency")}
            value={query.currency}
            onChange={(value) => update({ currency: value })}
            options={[
              { value: "", label: t("همه ارزها|All currencies") },
              ...(currencyItems.length > 0
                ? currencyItems.map((item) => ({
                    value: item.value,
                    label: `${item.label} (${(item.count ?? 0).toLocaleString("fa-IR")})`,
                  }))
                : []),
            ]}
            idPrefix={idPrefix}
          />

          <details className="filter-group" open={query.minAmount !== "" || query.maxAmount !== ""}>
            <summary>{t("بودجه (بازه مبلغ)|Budget (amount range)")}</summary>
            <form className="amount-range" key={amountKey} onSubmit={applyAmount}>
              <div className="filter-field">
                <label htmlFor={`${idPrefix}-min-amount`}>{t("حداقل مبلغ|Minimum amount")}</label>
                <input
                  id={`${idPrefix}-min-amount`}
                  name="min_amount"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  defaultValue={query.minAmount}
                />
              </div>
              <div className="filter-field">
                <label htmlFor={`${idPrefix}-max-amount`}>{t("حداکثر مبلغ|Maximum amount")}</label>
                <input
                  id={`${idPrefix}-max-amount`}
                  name="max_amount"
                  type="number"
                  min="0"
                  inputMode="numeric"
                  defaultValue={query.maxAmount}
                />
              </div>
              <div className="amount-range__actions">
                <button className="outline sm" type="submit">
                  {t("اعمال مبلغ|Apply amount")}
                </button>
                {(query.minAmount || query.maxAmount) && (
                  <button
                    className="link-btn"
                    type="button"
                    onClick={() => update({ minAmount: "", maxAmount: "" })}
                  >
                    {t("حذف بازه مبلغ|Clear amount")}
                  </button>
                )}
              </div>
            </form>
          </details>

          <details
            className="filter-group"
            open={Boolean(query.publishedAfter || query.publishedBefore)}
          >
            <summary>{t("تاریخ انتشار|Publication date")}</summary>
            <div className="filter-field">
              <label htmlFor={`${idPrefix}-published-after`}>{t("از تاریخ|From")}</label>
              <input
                id={`${idPrefix}-published-after`}
                type="date"
                value={query.publishedAfter}
                onChange={(event) => update({ publishedAfter: event.target.value })}
              />
            </div>
            <div className="filter-field">
              <label htmlFor={`${idPrefix}-published-before`}>{t("تا تاریخ|Until")}</label>
              <input
                id={`${idPrefix}-published-before`}
                type="date"
                value={query.publishedBefore}
                onChange={(event) => update({ publishedBefore: event.target.value })}
              />
            </div>
          </details>

          <details
            className="filter-group"
            open={Boolean(query.deadlineAfter || query.deadlineBefore)}
          >
            <summary>{t("مهلت درخواست|Application deadline")}</summary>
            <div className="filter-field">
              <label htmlFor={`${idPrefix}-deadline-after`}>{t("مهلت از|Deadline from")}</label>
              <input
                id={`${idPrefix}-deadline-after`}
                type="date"
                value={query.deadlineAfter}
                onChange={(event) => update({ deadlineAfter: event.target.value })}
              />
            </div>
            <div className="filter-field">
              <label htmlFor={`${idPrefix}-deadline-before`}>{t("مهلت تا|Deadline until")}</label>
              <input
                id={`${idPrefix}-deadline-before`}
                type="date"
                value={query.deadlineBefore}
                onChange={(event) => update({ deadlineBefore: event.target.value })}
              />
            </div>
          </details>

          {full && (
            <>
              <SelectGroup
                title={t("اعتبار داده|Data validity")}
                value={query.validity}
                onChange={(value) => update({ validity: value })}
                options={[
                  { value: "", label: t("همه وضعیت‌ها|All validity states") },
                  ...(validityItems.length > 0
                    ? validityItems.map((item) => ({
                        value: item.value,
                        label: `${item.label} (${(item.count ?? 0).toLocaleString("fa-IR")})`,
                      }))
                    : optionsFrom(VALIDITY_STATUSES, en)),
                ]}
                idPrefix={idPrefix}
              />
              <SelectGroup
                title={t("مرحله شغلی|Career stage")}
                value={query.careerStage}
                onChange={(value) => update({ careerStage: value })}
                options={[
                  { value: "", label: t("همه مراحل|All stages") },
                  ...optionsFrom(CAREER_STAGES, en),
                ]}
                idPrefix={idPrefix}
              />
              <details className="filter-group" open={query.coFunding}>
                <summary>{t("شرایط متقاضی|Applicant conditions")}</summary>
                <label className="facet-row">
                  <input
                    type="checkbox"
                    checked={query.coFunding}
                    onChange={(event) => update({ coFunding: event.target.checked })}
                  />
                  <span className="facet-label">
                    {t("تأمین مالی مشترک الزامی است|Co-funding required")}
                  </span>
                </label>
              </details>
            </>
          )}
        </>
      )}
    </div>
  );
}
