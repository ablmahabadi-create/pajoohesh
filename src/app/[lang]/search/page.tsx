import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Filter, Search, SearchX } from "lucide-react";
import { PageShell, PageHead } from "@/components/PageShell";
import { OpportunityCard } from "@/components/opportunity-card";
import { tr } from "../../catalog";
import { buildQuery, listResults, type Country, type Discipline, type OpportunityListItem, type Paginated } from "@/lib/api";
import { serverFetch } from "@/lib/server-api";
import { COLLECTION_TYPES, TYPE_GROUPS, label } from "@/lib/labels";

export const metadata: Metadata = {
  title: "جست‌وجو campuses | Search opportunities",
};