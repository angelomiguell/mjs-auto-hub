import { NextResponse, type NextRequest } from "next/server";
import { isAdmin } from "@/lib/auth";

// The admin area asks for the password (any username, password from ADMIN_PASSWORD).
// The admin API routes check it again themselves.
export function proxy(request: NextRequest) {
  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.rewrite(new URL("/admin-off", request.url), { status: 404 });
  }
  if (isAdmin(request.headers.get("authorization"))) return NextResponse.next();
  return new NextResponse("Password required", {
    status: 401,
    headers: { "WWW-Authenticate": 'Basic realm="MJs Auto Hub staff"', "Cache-Control": "no-store" },
  });
}

export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*"],
};
