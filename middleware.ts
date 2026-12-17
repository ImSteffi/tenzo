import { NextResponse, type NextRequest } from "next/server";

/**
 * Request routing that runs before every page:
 * - every request carries its path in `x-tenzo-pathname`, so server components know where they are;
 * - old preview and region URLs (from emails and ads) land on the front page, query string and all.
 * The brand (Tenzo or Shap3D) is chosen per request from the host name, in lib/brand.ts, not here.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-tenzo-pathname", pathname);

  // The front page used to live at /new4.
  if (/^\/new4\/?$/.test(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url, 307);
  }

  // Retired region pages: /asia, /amea/x ... land on / (or /x), ?lang= and all.
  const region = /^\/(?:asia|amea|americas|destinations)(\/.*)?$/.exec(pathname);
  if (region) {
    const url = request.nextUrl.clone();
    url.pathname = region[1] && region[1] !== "/" ? region[1] : "/";
    return NextResponse.redirect(url, 308);
  }

  return NextResponse.next({ request: { headers: requestHeaders } });
}

export const config = {
  matcher: [
    /*
     * Skip static assets and Next internals.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
