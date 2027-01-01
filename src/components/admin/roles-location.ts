// Only group names, never the unrelated member-search payload or session fields.
export function roleQuery(value: string) {
  return Array.from(value.replace(/\p{Cc}/gu, "").trim())
    .slice(0, 150)
    .join("")
    .trim();
}

export function readRolesLocation(params: Pick<URLSearchParams, "get">) {
  const raw = params.get("page") ?? "1";
  const page =
    /^[1-9]\d*$/.test(raw) && Number.isSafeInteger(Number(raw))
      ? Number(raw)
      : 1;
  const view = params.get("view") === "table" ? "table" : "cards";
  return { page, view, query: roleQuery(params.get("search") ?? "") };
}

export function rolesSuffix(params: Pick<URLSearchParams, "get">) {
  const { page, view, query } = readRolesLocation(params);
  const safe = new URLSearchParams();
  if (page > 1) safe.set("page", String(page));
  if (view === "table") safe.set("view", view);
  if (query) safe.set("search", query);
  return safe.size ? `?${safe}` : "";
}
