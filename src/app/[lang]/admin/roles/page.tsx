"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpRight,
  LayoutGrid,
  List,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/admin/metronic/ui/button";
import { Badge } from "@/components/admin/metronic/ui/badge";
import { Card } from "@/components/admin/metronic/ui/card";
import { Skeleton } from "@/components/admin/metronic/ui/skeleton";
import { adminFetch, clearTokens, getAccessToken } from "@/lib/admin-session";
import {
  readRolesLocation,
  roleQuery,
  rolesSuffix,
} from "@/components/admin/roles-location";
import styles from "./roles.module.css";

type Role = {
  version: number | null;
  id: number;
  name: string;
  system: boolean;
  member_count: number;
  description: string | null;
};
type Result = {
  count: number;
  next: string | null;
  previous: string | null;
  results: Role[];
};

type Access = "loading" | "allowed" | "denied" | "failed" | "expired";

function useDetailsAccess(expire: () => void) {
  const [access, setAccess] = useState<Access>("loading");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    adminFetch("/admin/roles/effective/", { signal })
      .then(async (response) => {
        if (signal.aborted) return;
        if (response.status === 401) {
          setAccess("expired");
          expire();
          return;
        }
        if (response.status === 403) {
          setAccess("denied");
          return;
        }
        if (!response.ok) throw new Error();
        const { permissions } = await response.json();
        if (
          !Array.isArray(permissions) ||
          !permissions.every((code) => typeof code === "string")
        )
          throw new Error();
        if (!signal.aborted)
          setAccess(
            permissions.includes("gitira_view_role") ? "allowed" : "denied",
          );
      })
      .catch(() => {
        if (!signal.aborted) setAccess("failed");
      });
    return () => controller.abort();
  }, [attempt, expire]);
  return {
    access,
    reload: () => {
      setAccess("loading");
      retry((n) => n + 1);
    },
  };
}

function updateLocation(changes: Record<string, string>, replace = false) {
  const params = new URLSearchParams(window.location.search);
  for (const [key, value] of Object.entries(changes)) {
    if (value) params.set(key, value);
    else params.delete(key);
  }
  const url = window.location.pathname + rolesSuffix(params);
  if (replace) window.history.replaceState(null, "", url);
  else window.history.pushState(null, "", url);
}

export default function RolesPage() {
  return (
    <Suspense fallback={<Skeleton className={styles.skeletonLine} />}>
      <RolesOverview />
    </Suspense>
  );
}
function RolesOverview() {
  const en = usePathname().startsWith("/en/");
  const lang = en ? "en" : "fa";
  const router = useRouter();
  const params = useSearchParams();
  const { page, query, view } = readRolesLocation(params);
  const [search, setSearch] = useState(query);
  const [previousQuery, setPreviousQuery] = useState(query);
  if (previousQuery !== query) {
    setPreviousQuery(query);
    setSearch(query);
  }
  const key = `${page}:${query}`;
  const [result, setResult] = useState<
    { key: string; data: Result } | { key: string; error: number }
  >();
  const [retry, setRetry] = useState(0);
  const [expired, setExpired] = useState(false);
  const expire = useCallback(() => {
    setExpired(true);
    clearTokens();
    router.replace(`/${lang}/admin/login`);
  }, [lang, router]);
  const { access, reload } = useDetailsAccess(expire);
  const canView = access === "allowed";
  const pending = roleQuery(search) !== query;
  const current = result?.key === key ? result : undefined;
  const data = current && "data" in current ? current.data : undefined;
  const error = current && "error" in current ? current.error : 0;
  useEffect(() => {
    if (!pending) return;
    const timer = window.setTimeout(
      () => updateLocation({ page: "1", search: roleQuery(search) }, true),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [pending, search]);
  useEffect(() => {
    function restore() {
      setSearch(
        roleQuery(
          new URLSearchParams(window.location.search).get("search") ?? "",
        ),
      );
    }
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page) });
    if (query) params.set("search", query);
    const token = getAccessToken();
    adminFetch(`/admin/roles/?${params}`, { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw response.status;
        const value: Result = await response.json();
        if (
          !Array.isArray(value.results) ||
          !Number.isSafeInteger(value.count) ||
          value.count < 0 ||
          !value.results.every(
            (role) =>
              role &&
              Number.isSafeInteger(role.id) &&
              typeof role.name === "string" &&
              typeof role.system === "boolean" &&
              Number.isSafeInteger(role.member_count) &&
              (role.description == null ||
                typeof role.description === "string"),
          )
        )
          throw new Error();
        if (!controller.signal.aborted && token === getAccessToken())
          setResult({ key, data: value });
      })
      .catch((reason) => {
        if (controller.signal.aborted || token !== getAccessToken()) return;
        if (reason === 401) expire();
        else
          setResult({ key, error: typeof reason === "number" ? reason : 500 });
      });
    return () => controller.abort();
  }, [page, query, key, retry, expire]);

  if (expired || access === "expired") return null;
  function changePage(value: number) {
    updateLocation({ page: String(value) });
  }
  function setView(value: string) {
    if (value !== view) updateLocation({ view: value });
  }
  function changeSearch(value: string) {
    setSearch(value);
  }
  const group = data?.count === 1 ? "group" : "groups";
  const number = (value: number) => new Intl.NumberFormat(lang).format(value);
  const kind = (role: Role) =>
    role.system
      ? en
        ? "System"
        : "سیستمی"
      : role.version === null
        ? en
          ? "Unmanaged group"
          : "گروه مدیریت‌نشده"
        : en
          ? "Non-system"
          : "غیرسیستمی";
  const memberText = (role: Role) =>
    `${number(role.member_count)} ${en ? (role.member_count === 1 ? "member" : "members") : "عضو"}`;
  const details = (role: Role) =>
    canView && (
      <Link
        prefetch={false}
        className={styles.details}
        aria-label={
          en ? `View details for ${role.name}` : `مشاهده جزئیات ${role.name}`
        }
        href={`/${lang}/admin/roles/${role.id}${rolesSuffix(params)}`}
      >
        {en ? "View details" : "مشاهده جزئیات"}
        <ArrowUpRight size={16} aria-hidden="true" />
      </Link>
    );

  return (
    <section className={styles.page}>
      <header className={styles.heading}>
        <div>
          <span className={styles.eyebrow}>
            {en ? "IDENTITY & ACCESS" : "هویت و دسترسی"}
          </span>
          <h1>{en ? "Roles" : "نقش‌ها"}</h1>
          <p>
            {en
              ? "Review role groups and their membership across your organization."
              : "گروه‌های نقش و اعضای آن‌ها را در سازمان بررسی کنید."}
          </p>
        </div>
        <div className={styles.headingIcon}>
          <ShieldCheck size={24} aria-hidden="true" />
        </div>
      </header>
      <div className={styles.toolbar}>
        <label className={styles.search}>
          <Search size={18} aria-hidden="true" />
          <span className={styles.srOnly}>
            {en ? "Search roles" : "جست‌وجوی نقش‌ها"}
          </span>
          <input
            type="search"
            maxLength={150}
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder={en ? "Search role names" : "جست‌وجوی نام نقش"}
          />
        </label>
        <div
          className={styles.viewSwitch}
          role="group"
          aria-label={en ? "Display view" : "شیوهٔ نمایش"}
        >
          <Button
            type="button"
            variant={view === "cards" ? "secondary" : "ghost"}
            aria-pressed={view === "cards"}
            aria-label={en ? "Card view" : "نمای کارتی"}
            onClick={() => setView("cards")}
          >
            <LayoutGrid size={17} aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant={view === "table" ? "secondary" : "ghost"}
            aria-pressed={view === "table"}
            aria-label={en ? "Table view" : "نمای جدولی"}
            onClick={() => setView("table")}
          >
            <List size={17} aria-hidden="true" />
          </Button>
        </div>
      </div>
      {access === "failed" && (
        <div className={styles.warning} role="status">
          <span>
            {en
              ? "Could not check access to role details."
              : "بررسی مجوز مشاهدهٔ جزئیات نقش‌ها ممکن نشد."}
          </span>
          <Button variant="outline" onClick={reload}>
            {en ? "Retry permissions" : "بررسی دوبارهٔ مجوزها"}
          </Button>
        </div>
      )}
      {error && !pending ? (
        <Card className={styles.message} role="alert">
          <strong>
            {error === 403
              ? en
                ? "Access denied"
                : "دسترسی مجاز نیست"
              : en
                ? "Unable to load roles"
                : "بارگذاری نقش‌ها انجام نشد"}
          </strong>
          <p>
            {en
              ? "Please check your access or try again."
              : "دسترسی خود را بررسی کنید یا دوباره تلاش کنید."}
          </p>
          {error === 404 && page > 1 ? (
            <Button variant="outline" onClick={() => changePage(1)}>
              {en ? "First page" : "صفحهٔ اول"}
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={() => {
                setResult(undefined);
                setRetry((value) => value + 1);
              }}
            >
              {en ? "Try again" : "تلاش دوباره"}
            </Button>
          )}
        </Card>
      ) : !data || pending ? (
        <div
          className={styles.grid}
          role="status"
          aria-label={en ? "Loading roles" : "در حال بارگذاری نقش‌ها"}
        >
          {[1, 2, 3].map((item) => (
            <Card className={styles.skeletonCard} key={item}>
              <Skeleton className={styles.skeletonLine} />
              <Skeleton className={styles.skeletonLine} />
            </Card>
          ))}
        </div>
      ) : (
        <>
          <div className={styles.results}>
            <strong>{en ? "Role directory" : "فهرست نقش‌ها"}</strong>
            <span role="status">
              {number(data.count)}{" "}
              {query
                ? en
                  ? `matching ${group}`
                  : "گروه مطابق جست‌وجو"
                : en
                  ? `${group} in total`
                  : "گروه در مجموع"}
            </span>
          </div>
          {!data.results.length ? (
            <Card className={styles.message}>
              <strong>
                {query
                  ? en
                    ? "No matching roles"
                    : "نقشی با این جست‌وجو پیدا نشد"
                  : en
                    ? "No roles found"
                    : "نقشی یافت نشد"}
              </strong>
              <p>
                {query
                  ? en
                    ? "Try another role name."
                    : "نام دیگری را جست‌وجو کنید."
                  : en
                    ? "There are no groups to display."
                    : "گروهی برای نمایش وجود ندارد."}
              </p>
              {query && (
                <Button variant="outline" onClick={() => changeSearch("")}>
                  {en ? "Clear search" : "پاک کردن جست‌وجو"}
                </Button>
              )}
            </Card>
          ) : view === "cards" ? (
            <div className={styles.grid}>
              {data.results.map((role) => (
                <Card className={styles.roleCard} key={role.id}>
                  <div className={styles.cardTop}>
                    <span className={styles.roleIcon}>
                      <ShieldCheck size={20} aria-hidden="true" />
                    </span>
                    <Badge variant="outline">{kind(role)}</Badge>
                  </div>
                  <h2>
                    <bdi dir="auto">{role.name}</bdi>
                  </h2>
                  <p className={styles.description}>
                    {role.description ||
                      (en
                        ? "No description provided."
                        : "توضیحی ثبت نشده است.")}
                  </p>
                  <div className={styles.cardFooter}>
                    <span>
                      <Users size={16} aria-hidden="true" />
                      {memberText(role)}
                    </span>
                    {details(role)}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div
              className={styles.tableWrap}
              tabIndex={0}
              role="region"
              aria-label={en ? "Roles table" : "جدول نقش‌ها"}
            >
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th scope="col">{en ? "Role" : "نقش"}</th>
                    <th scope="col">{en ? "Type" : "نوع"}</th>
                    <th scope="col">{en ? "Members" : "اعضا"}</th>
                    {canView && (
                      <th scope="col">{en ? "Details" : "جزئیات"}</th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {data.results.map((role) => (
                    <tr key={role.id}>
                      <td>
                        <strong>
                          <bdi dir="auto">{role.name}</bdi>
                        </strong>
                        <span className={styles.tableDescription}>
                          {role.description ||
                            (en
                              ? "No description provided."
                              : "توضیحی ثبت نشده است.")}
                        </span>
                      </td>
                      <td>
                        <Badge variant="outline">{kind(role)}</Badge>
                      </td>
                      <td>{memberText(role)}</td>
                      {canView && <td>{details(role)}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div className={styles.pagination}>
            <span>{en ? `Page ${number(page)}` : `صفحهٔ ${number(page)}`}</span>
            <Button
              variant="outline"
              disabled={!data.previous}
              onClick={() => changePage(page - 1)}
            >
              {en ? "Previous" : "قبلی"}
            </Button>
            <Button
              variant="outline"
              disabled={!data.next}
              onClick={() => changePage(page + 1)}
            >
              {en ? "Next" : "بعدی"}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
