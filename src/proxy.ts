import { NextResponse, type NextRequest } from "next/server";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function proxy(request: NextRequest) {
  const match = request.nextUrl.pathname.match(/^\/story\/([^/]+)\/?$/);
  if (match && !UUID_RE.test(match[1])) {
    // Rewrite to an unmatched path before streaming starts so Next.js serves
    // the branded app/not-found.tsx UI with a real HTTP 404 status.
    return NextResponse.rewrite(new URL("/__not-found__", request.url), {
      status: 404,
    });
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/story/:path*"],
};
