import { NextResponse, type NextRequest } from "next/server";
import { resolveLocale } from "@/lib/i18n/config";
import { configuredOrigin } from "@/features/invitations/links";
import { env, workerRuntime } from "@/lib/env/runtime";
export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();
  if (resolveLocale(url.searchParams.get("lang")) === "fil") {
    url.pathname = "/fil" + (url.pathname === "/" ? "" : url.pathname);
    // Next's proxy adapter requires an absolute Location. The Worker accepts
    // a relative path and needs no ambient authority for language switching.
    if (!workerRuntime) {
      const base = configuredOrigin(env.APP_URL, env.APP_ENV);
      if (!base) return NextResponse.next();
      return NextResponse.redirect(new URL(url.pathname + url.search, base));
    }
    return new NextResponse(null, {
      status: 307,
      headers: { Location: url.pathname + url.search },
    });
  }
  return NextResponse.next();
}
export const config = {
  matcher: ["/", "/preview/garden", "/create", "/recover", "/my-gardens"],
};
