"use client";

import { Menu } from "lucide-react";
import { adminText } from "@/config/admin/navigation";
import { Button } from "@/components/admin/metronic/ui/button";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/admin/metronic/ui/sheet";
import { AdminSidebar } from "./AdminSidebar";
import { useAdminLayout } from "./AdminLayoutProvider";

export function AdminMobileNavigation() {
  const { lang, mobileOpen, onMobileOpenChange } = useAdminLayout();

  return (
    <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
      <SheetTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          mode="icon"
          size="icon"
          className="size-10 shrink-0 text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
          aria-label={adminText(lang, "باز کردن منوی مدیریت", "Open admin menu")}
        >
          <Menu className="size-5" aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent
        side={lang === "fa" ? "right" : "left"}
        close={false}
        aria-describedby={undefined}
        className="admin-mobile-sheet w-[280px] max-w-[85vw] gap-0 border-0 bg-sidebar p-0 text-sidebar-foreground shadow-xl sm:max-w-[280px]"
      >
        <SheetHeader className="sr-only p-0">
          <SheetTitle>{adminText(lang, "منوی مدیریت", "Admin menu")}</SheetTitle>
          <SheetDescription>
            {adminText(lang, "ناوبری صفحات پنل مدیریت", "Admin panel navigation")}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="flex min-h-0 flex-1 flex-col overflow-hidden p-0">
          <AdminSidebar variant="mobile" />
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
