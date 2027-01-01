"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  CircleUserRound,
  ExternalLink,
  Globe2,
  LogOut,
  Monitor,
  Moon,
  Search,
  ShieldCheck,
  Sun,
} from "lucide-react";
import {
  ADMIN_THEME_OPTIONS,
  adminText,
  type AdminTheme,
} from "@/config/admin/navigation";
import { Button, buttonVariants } from "@/components/admin/metronic/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/admin/metronic/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/admin/metronic/ui/tooltip";
import { rolesSuffix } from "@/components/admin/roles-location";
import { AdminBreadcrumb } from "./AdminBreadcrumb";
import { AdminCommandPalette } from "./AdminCommandPalette";
import { AdminMobileNavigation } from "./AdminMobileNavigation";
import { useAdminLayout } from "./AdminLayoutProvider";

function ThemeIcon({ theme, className }: { theme: AdminTheme; className?: string }) {
  if (theme === "light") return <Sun className={className} aria-hidden />;
  if (theme === "dark") return <Moon className={className} aria-hidden />;
  return <Monitor className={className} aria-hidden />;
}

export function AdminHeader() {
  const router = useRouter();
  const { lang, theme, pathname, pages, user, onThemeChange, onLogout } = useAdminLayout();
  const [paletteOpen, setPaletteOpen] = React.useState(false);

  React.useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
    };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, []);

  const roleLabel = user.isSuperuser
    ? "Super Admin"
    : user.roles.join(lang === "fa" ? "، " : ", ");
  const initial = user.name.trim().slice(0, 1).toLocaleUpperCase() || "G";
  const currentTheme = ADMIN_THEME_OPTIONS.find((option) => option.id === theme) ?? ADMIN_THEME_OPTIONS[0];
  const themeTitle = `${adminText(lang, "پوسته", "Theme")}: ${adminText(lang, currentTheme.fa, currentTheme.en)}`;
  const quickSearchLabel = adminText(lang, "جست‌وجوی سریع (Ctrl+K)", "Quick search (Ctrl+K)");
  const switchLanguageLabel =
    lang === "fa" ? "تغییر زبان به انگلیسی" : "Switch language to Persian";

  const handleThemeChange = (value: string) => {
    const next = ADMIN_THEME_OPTIONS.find((option) => option.id === value);
    if (next) onThemeChange(next.id);
  };

  const switchLanguage = () => {
    const next = pathname.replace(/^\/(fa|en)(?=\/|$)/, lang === "fa" ? "/en" : "/fa");
    const suffix = /^\/(fa|en)\/admin\/roles(?:\/\d+)?\/?$/.test(pathname)
      ? rolesSuffix(new URLSearchParams(window.location.search))
      : "";
    router.push(next + suffix);
  };

  const themeItems = ADMIN_THEME_OPTIONS.map((option) => (
    <DropdownMenuRadioItem key={option.id} value={option.id} className="gap-2">
      <ThemeIcon theme={option.id} className="size-4 text-muted-foreground" />
      {adminText(lang, option.fa, option.en)}
    </DropdownMenuRadioItem>
  ));

  return (
    <header className="admin-header sticky top-0 z-30 shrink-0 border-b border-border bg-card shadow-none">
      <div className="mx-auto flex h-full w-full max-w-[1440px] items-center gap-2 px-4 sm:px-6 lg:gap-3 lg:px-8">
        <AdminMobileNavigation />

        <Link
          href={`/${lang}/admin${pages[0]?.path ?? ""}`}
          aria-label={adminText(lang, "گیتیرا — داشبورد مدیریت", "Gitira — Admin dashboard")}
          className="flex items-center gap-2 lg:hidden"
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-xs font-extrabold text-primary-foreground">
            G
          </span>
          <span className="text-sm font-bold text-foreground">
            {adminText(lang, "گیتیرا", "Gitira")}
          </span>
        </Link>

        <div className="hidden min-w-0 flex-1 lg:flex">
          <AdminBreadcrumb />
        </div>

        <div className="ms-auto flex items-center gap-1 sm:gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                mode="icon"
                size="icon"
                onClick={() => setPaletteOpen(true)}
                aria-label={quickSearchLabel}
                className="size-10 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Search className="size-[18px]" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent variant="light">{quickSearchLabel}</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                mode="icon"
                size="icon"
                onClick={switchLanguage}
                aria-label={switchLanguageLabel}
                className="size-10 text-muted-foreground hover:bg-accent hover:text-foreground"
              >
                <Globe2 className="size-[18px]" aria-hidden />
              </Button>
            </TooltipTrigger>
            <TooltipContent variant="light">{switchLanguageLabel}</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                mode="icon"
                size="icon"
                aria-label={themeTitle}
                className="hidden size-10 text-muted-foreground hover:bg-accent hover:text-foreground md:inline-flex"
              >
                <ThemeIcon theme={theme} className="size-[18px]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuLabel>{adminText(lang, "پوسته", "Theme")}</DropdownMenuLabel>
              <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                {themeItems}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                href={`/${lang}`}
                aria-label={adminText(lang, "مشاهده سایت", "View site")}
                className={buttonVariants({
                  variant: "ghost",
                  mode: "icon",
                  size: "icon",
                  className:
                    "hidden size-10 text-muted-foreground hover:bg-accent hover:text-foreground lg:inline-flex",
                })}
              >
                <ExternalLink className="size-[18px]" aria-hidden />
              </Link>
            </TooltipTrigger>
            <TooltipContent variant="light">{adminText(lang, "مشاهده سایت", "View site")}</TooltipContent>
          </Tooltip>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                className="h-10 gap-2 rounded-lg px-1.5 text-foreground hover:bg-accent"
              >
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground"
                  aria-hidden
                >
                  {initial}
                </span>
                <span className="hidden min-w-0 flex-col text-start leading-tight xl:flex">
                  <strong className="max-w-[9rem] truncate text-xs font-semibold text-foreground">
                    {user.name}
                  </strong>
                  <small className="max-w-[9rem] truncate text-[10px] font-normal text-muted-foreground">
                    {roleLabel}
                  </small>
                </span>
                <ChevronDown className="hidden size-4 text-muted-foreground xl:block" aria-hidden />
                <span className="sr-only">{adminText(lang, "منوی حساب کاربری", "Account menu")}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
              <div className="flex items-center gap-3 p-2 pb-2.5">
                <span
                  className="grid size-9 shrink-0 place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground"
                  aria-hidden
                >
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="m-0 truncate text-sm font-semibold text-foreground">
                    {user.name || "—"}
                  </p>
                  <p className="m-0 truncate text-xs text-muted-foreground">{roleLabel}</p>
                </div>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href={`/${lang}/admin/profile`} className="flex items-center gap-2">
                  <CircleUserRound aria-hidden />
                  {adminText(lang, "پروفایل من", "My profile")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/${lang}/admin/sessions`} className="flex items-center gap-2">
                  <ShieldCheck aria-hidden />
                  {adminText(lang, "نشست‌های فعال", "Active sessions")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href={`/${lang}`} className="flex items-center gap-2">
                  <ExternalLink aria-hidden />
                  {adminText(lang, "مشاهده سایت", "View site")}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="flex items-center gap-2">
                  <ThemeIcon theme={theme} className="size-4" />
                  {adminText(lang, "پوسته", "Theme")}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-40">
                  <DropdownMenuRadioGroup value={theme} onValueChange={handleThemeChange}>
                    {themeItems}
                  </DropdownMenuRadioGroup>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={onLogout}
                className="flex items-center gap-2"
              >
                <LogOut className="size-4" aria-hidden />
                {adminText(lang, "خروج از حساب", "Sign out")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <AdminCommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </header>
  );
}
