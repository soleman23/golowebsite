/**
 * GET /api/health — liveness probe for uptime monitors and Hostinger health
 * checks. Intentionally dependency-free (no DB call) so it stays fast and
 * returns 200 even if downstream services are down; that keeps it a true
 * "is the process up?" check. Add a separate readiness endpoint if you later
 * want to gate traffic on the database being reachable.
 */

import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  const revision = process.env.GOLO_SOURCE_REVISION ?? "";
  // Same shape as scripts/source-revision.mjs. A bad env value is omitted.
  const safeRevision = /^[0-9a-f]{40}$/.test(revision) ? revision : undefined;
  return NextResponse.json({
    status: "ok",
    ...(safeRevision ? { revision: safeRevision } : {}),
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}
