import { NextResponse, type NextRequest } from "next/server";
import { resolveLocale } from "@/lib/i18n/config";
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  if (resolveLocale(url.searchParams.get("lang")) === "fil") {
    url.pathname = "/fil" + (url.pathname === "/" ? "" : url.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}
export const config = {
  matcher: ["/", "/preview/garden", "/create", "/recover", "/my-gardens"],
};
