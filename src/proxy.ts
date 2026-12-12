import { NextResponse, type NextRequest } from "next/server";
import { localeCookieName } from "./i18n/locale-preference.ts";

export function proxy(request: NextRequest) {
  const english = request.nextUrl.pathname === "/en";
  if (english || request.cookies.get(localeCookieName)?.value === "en") {
    request.cookies.set(localeCookieName, english ? "en" : "zh");
  }
  return NextResponse.next({ request: { headers: request.headers } });
}
export const config = { matcher: ["/", "/en"] };
