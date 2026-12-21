import { useState } from "react";
import {
  toJalaali,
  toGregorian,
  jalaaliMonthLength,
  isValidJalaaliDate,
} from "jalaali-js";
import { day, digits } from "./catalog";
import { useAtlas } from "./state";
const months = [
  "فروردین|Farvardin",
  "اردیبهشت|Ordibehesht",
  "خرداد|Khordad",
  "تیر|Tir",
  "مرداد|Mordad",
  "شهریور|Shahrivar",
  "مهر|Mehr",
  "آبان|Aban",
  "آذر|Azar",
  "دی|Dey",
  "بهمن|Bahman",
  "اسفند|Esfand",
];
function iso(y: number, m: number, d: number) {
  const { gy, gm, gd } = toGregorian(y, m, d);
  return [gy, gm, gd].map((n) => String(n).padStart(2, "0")).join("-");
}
export default function Calendar({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const { en, t, num, today } = useAtlas(),
    { jy, jm } = toJalaali(new Date((value || today) + "T12:00:00")),
    [year, setYear] = useState(jy),
    [month, setMonth] = useState(jm),
    [expanded, set] = useState(false);
  const start = (new Date(iso(year, month, 1)).getUTCDay() + 1) % 7;
  function choose(v: string) {
    onChange(v);
    set(false);
  }
  return (
    <div className="calendar">
      <button
        type="button"
        className="outline"
        aria-expanded={expanded}
        onClick={() => set(!expanded)}
      >
        {label} · {value ? day(value, en) : t("انتخاب تاریخ|Pick date")}
      </button>
      {expanded && (
        <div>
          <div className="line">
            <select
              aria-label={t("ماه|Month")}
              value={month}
              onChange={(e) => setMonth(+e.target.value)}
            >
              {months.map((m, i) => (
                <option key={m} value={i + 1}>
                  {t(m)}
                </option>
              ))}
            </select>
            <select
              aria-label={t("سال|Year")}
              value={year}
              onChange={(e) => setYear(+e.target.value)}
            >
              {Array.from({ length: 151 }, (_, i) => (
                <option key={i} value={1350 + i}>
                  {String(1350 + i).replace(/\d/g, (d) => num(+d))}
                </option>
              ))}
            </select>
          </div>
          <div className="days">
            {(en ? "Sa Su Mo Tu We Th Fr" : "ش ی د س چ پ ج")
              .split(" ")
              .map((d) => (
                <small key={d}>{d}</small>
              ))}
            {Array.from({ length: jalaaliMonthLength(year, month) }, (_, i) => {
              const v = iso(year, month, i + 1);
              return (
                <button
                  type="button"
                  style={i === 0 ? { gridColumnStart: start + 1 } : undefined}
                  key={v}
                  aria-pressed={value === v}
                  onClick={() => choose(v)}
                >
                  {num(i + 1)}
                </button>
              );
            })}
          </div>
          <input
            aria-label={label}
            dir="ltr"
            placeholder="1405/01/01"
            onKeyDown={(e) => {
              if (e.key === "Enter") e.preventDefault();
            }}
            onChange={(e) => {
              const [y, m, d] = digits(e.target.value)
                .split(/[/-]/)
                .map(Number);
              const valid =
                /^\d{4}[/-]\d{2}[/-]\d{2}$/.test(digits(e.target.value)) &&
                y >= 1350 &&
                y <= 1500 &&
                isValidJalaaliDate(y, m, d);
              e.target.setCustomValidity(
                valid || !e.target.value ? "" : t("تاریخ نامعتبر|Invalid date"),
              );
              if (valid && e.target.value.length >= 10) choose(iso(y, m, d));
            }}
          />
          <button type="button" onClick={() => choose("")}>
            {t("پاک کردن|Clear")}
          </button>
        </div>
      )}
    </div>
  );
}
