"use client";

import { useRouter } from "next/navigation";
import { Monitor, Moon, Sun } from "lucide-react";
import {
  ADMIN_THEME_OPTIONS,
  adminHref,
  adminText,
  type AdminTheme,
} from "@/config/admin/navigation";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/admin/metronic/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/admin/metronic/ui/dialog";
import { useAdminLayout } from "./AdminLayoutProvider";

function ThemeIcon({ theme, className }: { theme: AdminTheme; className?: string }) {
  if (theme === "light") return <Sun className={className} aria-hidden />;
  if (theme === "dark") return <Moon className={className} aria-hidden />;
  return <Monitor className={className} aria-hidden />;
}

export function AdminCommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const { lang, pages, onThemeChange } = useAdminLayout();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-[12vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0"
      >
        <DialogTitle className="sr-only">
          {adminText(lang, "جست‌وجوی سریع مدیریتی", "Admin quick search")}
        </DialogTitle>
        <Command loop>
          <CommandInput
            placeholder={adminText(lang, "جست‌وجوی صفحات و فرمان‌ها…", "Search pages and commands…")}
          />
          <CommandList className="max-h-[min(60vh,22rem)]">
            <CommandEmpty>{adminText(lang, "نتیجه‌ای پیدا نشد.", "No results found.")}</CommandEmpty>
            <CommandGroup heading={adminText(lang, "صفحات", "Pages")}>
              {pages.map((page) => (
                <CommandItem
                  key={page.path || "dashboard"}
                  value={`${page.fa} ${page.en} ${page.keywords}`}
                  onSelect={() => {
                    onOpenChange(false);
                    router.push(adminHref(lang, page.path));
                  }}
                >
                  <page.icon aria-hidden />
                  <span>{page[lang]}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading={adminText(lang, "پوسته", "Theme")}>
              {ADMIN_THEME_OPTIONS.map((option) => (
                <CommandItem
                  key={option.id}
                  value={`${option.fa} ${option.en} ${option.id} theme پوسته ظاهر`}
                  onSelect={() => {
                    onThemeChange(option.id);
                    onOpenChange(false);
                  }}
                >
                  <ThemeIcon theme={option.id} />
                  <span>{adminText(lang, option.fa, option.en)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
