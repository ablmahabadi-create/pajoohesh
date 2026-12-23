import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Language-less URLs render inside the Persian tree so that unknown pages
// always get the branded, server-rendered 404 of the [lang] segment.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  return NextResponse.rewrite(new URL(`/fa${pathname}${search}`, request.url));
}

export const config = {
  // Skip the language trees, Next internals and any asset (has a file extension).
  matcher: ["/((?!fa(?:$|/)|en(?:$|/)|api(?:$|/)|_next|.*\\..*).*)"],
};
