"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, type Country } from "@/lib/api";
import { ensureAccessToken } from "@/lib/auth-session";
import { clearAuthSession } from "@/lib/auth-session";

const DEGREES = ["unknown", "bachelor", "master", "phd", "postdoc", "no_restriction"];
const CAREERS = [
  "unknown",
  "early_career",
  "mid_career",
  "senior",
  "assistant_professor",
  "associate_professor",
  "professor",
  "no_restriction",
];
const APPLICANTS = [
  "individual",
  "student",
  "independent_researcher",
  "faculty_member",
  "professor",
  "postdoctoral_researcher",
  "university",
  "research_institute",
  "company",
  "knowledge_based_company",
  "startup",
  "government_organization",
];

export function ProfileClient({ lang }: { lang: string }) {
  const en = lang === "en";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [countries, setCountries] = useState<Country[]>([]);
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    display_name: "",
    academic_title: "",
    academic_degree: "unknown",
    career_stage: "unknown",
    applicant_type: "individual",
    institution: "",
    department: "",
    phone_number: "",
    research_description: "",
    research_interests: "",
    languages: "",
    residence_country: "",
    nationality: "",
  });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        await ensureAccessToken();
        const [profile, countryResponse] = await Promise.all([
          api.me.profile(),
          api.countries.list({ page_size: 300 }),
        ]);
        if (!active) return;
        setCountries(
          Array.isArray(countryResponse)
            ? countryResponse
            : countryResponse.results ?? [],
        );
        setForm({
          first_name: String(profile.first_name ?? ""),
          last_name: String(profile.last_name ?? ""),
          display_name: String(profile.display_name ?? ""),
          academic_title: String(profile.academic_title ?? ""),
          academic_degree: String(profile.academic_degree ?? "unknown"),
          career_stage: String(profile.career_stage ?? "unknown"),
          applicant_type: String(profile.applicant_type ?? "individual"),
          institution: String(profile.institution ?? ""),
          department: String(profile.department ?? ""),
          phone_number: String(profile.phone_number ?? ""),
          research_description: String(profile.research_description ?? ""),
          research_interests: Array.isArray(profile.research_interests)
            ? profile.research_interests.join(", ")
            : "",
          languages: Array.isArray(profile.languages) ? profile.languages.join(", ") : "",
          residence_country: profile.residence_country
            ? String(profile.residence_country)
            : "",
          nationality: profile.nationality ? String(profile.nationality) : "",
        });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : en ? "Could not load profile." : "بارگذاری پروفایل ممکن نشد.");
          clearAuthSession();
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [en]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await ensureAccessToken();
      await api.me.updateProfile({
        first_name: form.first_name,
        last_name: form.last_name,
        display_name: form.display_name,
        academic_title: form.academic_title,
        academic_degree: form.academic_degree,
        career_stage: form.career_stage,
        applicant_type: form.applicant_type,
        institution: form.institution,
        department: form.department,
        phone_number: form.phone_number,
        research_description: form.research_description,
        research_interests: form.research_interests
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        languages: form.languages
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        residence_country: form.residence_country ? Number(form.residence_country) : null,
        nationality: form.nationality ? Number(form.nationality) : null,
      });
      setMessage(en ? "Profile saved." : "پروفایل ذخیره شد.");
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Could not save profile." : "ذخیره پروفایل ممکن نشد.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="muted">{en ? "Loading profile…" : "در حال بارگذاری پروفایل…"}</p>;
  }

  return (
    <form className="panel" onSubmit={save}>
      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <div className="card-grid">
        <label>
          {en ? "First name" : "نام"}
          <input value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} />
        </label>
        <label>
          {en ? "Last name" : "نام خانوادگی"}
          <input value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} />
        </label>
        <label>
          {en ? "Display name" : "نام نمایشی"}
          <input value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} />
        </label>
        <label>
          {en ? "Academic title" : "عنوان علمی"}
          <input value={form.academic_title} onChange={(e) => setForm({ ...form, academic_title: e.target.value })} />
        </label>
        <label>
          {en ? "Academic degree" : "مقطع"}
          <select value={form.academic_degree} onChange={(e) => setForm({ ...form, academic_degree: e.target.value })}>
            {DEGREES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          {en ? "Career stage" : "مرحله شغلی"}
          <select value={form.career_stage} onChange={(e) => setForm({ ...form, career_stage: e.target.value })}>
            {CAREERS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          {en ? "Applicant type" : "نوع متقاضی"}
          <select value={form.applicant_type} onChange={(e) => setForm({ ...form, applicant_type: e.target.value })}>
            {APPLICANTS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          {en ? "Institution" : "دانشگاه / سازمان"}
          <input value={form.institution} onChange={(e) => setForm({ ...form, institution: e.target.value })} />
        </label>
        <label>
          {en ? "Department" : "گروه / دپارتمان"}
          <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
        </label>
        <label>
          {en ? "Phone number" : "شماره تلفن"}
          <input value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} />
        </label>
        <label>
          {en ? "Residence country" : "کشور محل اقامت"}
          <select value={form.residence_country} onChange={(e) => setForm({ ...form, residence_country: e.target.value })}>
            <option value="">{en ? "Not set" : "تعیین نشده"}</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {en ? country.name_en : country.name_fa}
              </option>
            ))}
          </select>
        </label>
        <label>
          {en ? "Nationality" : "ملیت"}
          <select value={form.nationality} onChange={(e) => setForm({ ...form, nationality: e.target.value })}>
            <option value="">{en ? "Not set" : "تعیین نشده"}</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {en ? country.name_en : country.name_fa}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        {en ? "Research interests (comma separated)" : "علایق پژوهشی (با کاما جدا کنید)"}
        <textarea value={form.research_interests} onChange={(e) => setForm({ ...form, research_interests: e.target.value })} />
      </label>
      <label>
        {en ? "Languages (comma separated)" : "زبان‌ها (با کاما جدا کنید)"}
        <textarea value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} />
      </label>
      <label>
        {en ? "Research description" : "توضیح پژوهشی"}
        <textarea value={form.research_description} onChange={(e) => setForm({ ...form, research_description: e.target.value })} />
      </label>
      <button className="primary" type="submit" disabled={saving}>
        {saving ? (en ? "Saving…" : "در حال ذخیره…") : (en ? "Save profile" : "ذخیره پروفایل")}
      </button>
      <p className="muted">
        <Link href={`/${lang}/login`}>{en ? "Sign in" : "ورود"}</Link>
      </p>
    </form>
  );
}
