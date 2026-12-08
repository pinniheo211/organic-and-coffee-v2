import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Recognized authentication cookie names across environments:
 * - auth_token: Client-synchronized JWT token
 * - accessToken / access_token: Direct JWT cookies from backend
 * - om_session_dev / __Host-om_session: Backend session cookies
 * - token / jwt / session: Generic standard tokens
 */
const AUTH_COOKIE_NAMES = [
  "auth_token",
  "accessToken",
  "access_token",
  "token",
  "jwt",
  "om_session_dev",
  "om_session",
  "__Host-om_session",
  "session",
];

function hasValidAuthCookie(request: NextRequest): boolean {
  return AUTH_COOKIE_NAMES.some((cookieName) => {
    const value = request.cookies.get(cookieName)?.value;
    return typeof value === "string" && value.trim().length > 0;
  });
}

/**
 * Next.js 16 Proxy (renamed from Middleware).
 * Handles authentication checks, redirects unauthenticated users away from /account,
 * Login and registration pages remain reachable even when a stale session cookie exists.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthenticated = hasValidAuthCookie(request);
  // 1. Protected routes: must be authenticated
  if (pathname === "/account" || pathname.startsWith("/account/")) {
    if (!isAuthenticated) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/account",
    "/account/:path*",
    "/login",
    "/register",
  ],
};
