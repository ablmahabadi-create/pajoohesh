"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Clock3, Search, SearchX, Telescope, X } from "lucide-react";
import { api, type SearchSuggestion } from "@/lib/api";
import { SEARCH_MODES, label } from "@/lib/labels";
import {
  hiddenInputs,
  pageUrl,
  withChanges,
  type DiscoveryQuery,
} from "@/lib/search-params";

const RECENT_KEY = "atlas-recent";

function loadRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string").slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

function saveRecent(list: string[]) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    // Storage unavailable: recent searches just stay empty.
  }
}

type Option = {
  kind: "recent" | "query" | "glossary" | "opportunity";
  key: string;
  label: string;
  value?: string;
  id?: string;
};

/**
 * Large discovery search bar with real suggestions from GET /search/suggestions/.
 * Debounces typing, aborts stale requests, supports full keyboard navigation,
 * recent searches from this device, and a no-JS GET form fallback.
 */
export function DiscoverySearch({
  lang,
  base,
  query,
  en,
  showSearchOptions = false,
}: {
  lang: string;
  base: string;
  query: DiscoveryQuery;
  en: boolean;
  showSearchOptions?: boolean;
}) {
  const router = useRouter();
  const [value, setValue] = useState(query.q);
  const [mode, setMode] = useState(query.mode);
  const [titleOnly, setTitleOnly] = useState(query.titleOnly);
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [shown, setShown] = useState(false);
  const [loading, setLoading] = useState(false);
  const [active, setActive] = useState(-1);
  const requestRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const boxRef = useRef<HTMLFormElement>(null);

  const t = (fa: string, enText: string) => (en ? enText : fa);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setRecent(loadRecent()));
    return () => cancelAnimationFrame(frame);
  }, []);

  // The parent remounts this component (key) when URL query values change
  // through Back/Forward or chip removal, so the local input state resets.
  const term = value.trim();

  useEffect(() => {
    abortRef.current?.abort();
    const requestId = ++requestRef.current;
    if (term.length < 2) {
      const frame = requestAnimationFrame(() => {
        setSuggestions([]);
        setLoading(false);
        setActive(-1);
      });
      return () => cancelAnimationFrame(frame);
    }
    const controller = new AbortController();
    abortRef.current = controller;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.search.suggestions({ q: term }, { signal: controller.signal });
        if (requestId !== requestRef.current) return;
        setSuggestions((data.results ?? []).slice(0, 8));
        setLoading(false);
        setActive(-1);
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
        if (requestId !== requestRef.current) return;
        setSuggestions([]);
        setLoading(false);
      }
    }, 220);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [term]);

  const options: Option[] = [
    ...(term
      ? []
      : recent.map((item) => ({
          kind: "recent" as const,
          key: `recent-${item}`,
          label: item,
          value: item,
        }))),
    ...(term
      ? [{ kind: "query" as const, key: "query", label: term, value: term }]
      : []),
    ...(term
      ? suggestions.map((item) =>
          item.type === "opportunity"
            ? {
                kind: "opportunity" as const,
                key: `opp-${item.id}`,
                label: item.title,
                id: item.id,
              }
            : {
                kind: "glossary" as const,
                key: `glossary-${item.term}`,
                label: item.term,
                value: item.term,
              },
        )
      : []),
  ];

  function update(patch: Partial<DiscoveryQuery>) {
    router.push(pageUrl(lang, base, withChanges(query, patch)));
  }

  function remember(text: string) {
    const cleaned = text.trim();
    if (!cleaned) return;
    const next = [cleaned, ...recent.filter((item) => item !== cleaned)].slice(0, 8);
    setRecent(next);
    saveRecent(next);
  }

  function submitText(text: string) {
    const cleaned = text.trim();
    if (!cleaned) {
      update({ q: "" });
      setShown(false);
      return;
    }
    remember(cleaned);
    setValue(cleaned);
    setShown(false);
    setActive(-1);
    update({ q: cleaned });
  }

  function choose(option: Option) {
    if (option.kind === "opportunity" && option.id) {
      router.push(`/${lang}/opportunities/${option.id}/detail`);
      return;
    }
    submitText(option.value ?? "");
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (shown && active >= 0 && options[active]) {
      choose(options[active]);
      return;
    }
    submitText(value);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      setShown(false);
      setActive(-1);
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!options.length) return;
      event.preventDefault();
      setShown(true);
      setActive((current) =>
        event.key === "ArrowDown"
          ? (current + 1) % options.length
          : (current - 1 + options.length) % options.length,
      );
    }
  }

  function applySearchOption(patch: { mode?: DiscoveryQuery["mode"]; titleOnly?: boolean }) {
    if (patch.mode !== undefined) setMode(patch.mode);
    if (patch.titleOnly !== undefined) setTitleOnly(patch.titleOnly);
    update({
      q: value.trim(),
      ...(patch.mode !== undefined ? { mode: patch.mode } : {}),
      ...(patch.titleOnly !== undefined ? { titleOnly: patch.titleOnly } : {}),
    });
  }

  const hidden = hiddenInputs(query, [
    "q",
    "mode",
    "title_only",
    "page",
    ...(showSearchOptions ? [] : ["mode", "title_only"]),
  ]);

  return (
    <form
      ref={boxRef}
      className="discovery-search"
      role="search"
      method="get"
      action={`/${lang}${base}`}
      onSubmit={onSubmit}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setShown(false);
          setActive(-1);
        }
      }}
    >
      <label className="sr-only" htmlFor={`discovery-q-${base}`}>
        {t("عبارت جست‌وجو", "Search query")}
      </label>
      <div className="discovery-search__box">
        <Search size={22} aria-hidden="true" />
        <input
          id={`discovery-q-${base}`}
          name="q"
          type="search"
          autoComplete="off"
          role="combobox"
          aria-expanded={shown && options.length > 0}
          aria-controls={`discovery-suggest-${base}`}
          aria-autocomplete="list"
          aria-activedescendant={
            shown && active >= 0 ? `discovery-opt-${base}-${active}` : undefined
          }
          value={value}
          placeholder={t(
            "موضوع، سازمان، کشور، عنوان فراخوان یا کلیدواژه…",
            "Topic, organization, country, call title or keyword…",
          )}
          onChange={(event) => {
            setValue(event.target.value);
            setShown(true);
          }}
          onFocus={() => setShown(true)}
          onClick={() => setShown(true)}
          onKeyDown={onKeyDown}
        />
        {value && (
          <button
            type="button"
            className="icon-plain"
            aria-label={t("پاک کردن عبارت", "Clear query")}
            onClick={() => {
              setValue("");
              setActive(-1);
              setShown(true);
            }}
          >
            <X size={18} />
          </button>
        )}
        <button className="primary discovery-search__submit" type="submit">
          <Search size={18} aria-hidden="true" />
          <span>{t("جست‌وجو", "Search")}</span>
        </button>

        {shown && (options.length > 0 || loading || (!term && recent.length === 0)) && (
          <div className="discovery-suggest">
            {!term && recent.length > 0 && (
              <div className="discovery-suggest__head">
                <small>{t("جست‌وجوهای اخیر", "Recent searches")}</small>
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    setRecent([]);
                    saveRecent([]);
                  }}
                >
                  {t("پاک کردن تاریخچه", "Clear history")}
                </button>
              </div>
            )}
            <div
              role="listbox"
              id={`discovery-suggest-${base}`}
              aria-label={t("پیشنهادهای جست‌وجو", "Search suggestions")}
            >
              {loading && options.length === 0 && (
                <p className="discovery-suggest__empty" role="status">
                  {t("در حال دریافت پیشنهادها…", "Loading suggestions…")}
                </p>
              )}
              {options.map((option, i) => {
                const Icon =
                  option.kind === "recent"
                    ? Clock3
                    : option.kind === "opportunity"
                      ? Telescope
                      : Search;
                const prefix =
                  option.kind === "recent"
                    ? t("اخیر", "Recent")
                    : option.kind === "glossary"
                      ? t("واژه‌نامه", "Glossary")
                      : option.kind === "opportunity"
                        ? t("فرصت پژوهشی", "Opportunity")
                        : t("جست‌وجو برای", "Search for");
                return (
                  <div
                    role="option"
                    key={option.key}
                    id={`discovery-opt-${base}-${i}`}
                    aria-selected={i === active}
                    className={`discovery-option${i === active ? " is-active" : ""}`}
                    onMouseEnter={() => setActive(i)}
                  >
                    <button type="button" onClick={() => choose(option)}>
                      <Icon size={16} aria-hidden="true" />
                      <span>
                        <small>{prefix}</small>
                        <span>{option.label}</span>
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
            {term && !loading && options.length <= 1 && (
              <p className="discovery-suggest__empty" role="status">
                <SearchX size={15} aria-hidden="true" />
                {t("پیشنهاد دیگری یافت نشد.", "No other suggestion found.")}
              </p>
            )}
          </div>
        )}
      </div>

      {hidden.map(([key, item], i) => (
        <input key={`${key}-${i}`} type="hidden" name={key} value={item} />
      ))}

      {showSearchOptions && (
        <div className="discovery-search__options">
          <label>
            <span>{t("حالت جست‌وجو", "Search mode")}</span>
            <select
              name="mode"
              value={mode}
              onChange={(event) =>
                applySearchOption({ mode: event.target.value as DiscoveryQuery["mode"] })
              }
            >
              <option value="">
                {t("همه کلمات (پیش‌فرض)", "All words (default)")}
              </option>
              {Object.keys(SEARCH_MODES).map((key) => (
                <option key={key} value={key}>
                  {label(SEARCH_MODES, key, en)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>{t("دامنه", "Scope")}</span>
            <select
              name="title_only"
              value={titleOnly ? "1" : ""}
              onChange={(event) =>
                applySearchOption({ titleOnly: event.target.value === "1" })
              }
            >
              <option value="">{t("عنوان و متن", "Title and body")}</option>
              <option value="1">{t("فقط عنوان‌ها", "Titles only")}</option>
            </select>
          </label>
          <p className="discovery-search__hint">
            {t(
              "موتور جست‌وجو تفاوت فارسی و انگلیسی، مترادف‌ها و مفاهیم مرتبط را خودش تشخیص می‌دهد.",
              "The search engine handles Persian/English equivalents, glossary terms and related concepts itself.",
            )}
          </p>
        </div>
      )}
      <noscript>
        <button className="outline sm" type="submit">
          {t("جست‌وجو", "Search")}
        </button>
      </noscript>
    </form>
  );
}

export { RECENT_KEY };
export type { SearchSuggestion };
