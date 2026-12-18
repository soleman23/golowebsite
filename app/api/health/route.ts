/**
 * GET /api/health — liveness probe for uptime monitors and Hostinger health
 * checks. Intentionally dependency-free (no DB call) so it stays fast and
 * returns 200 even if downstream services are down; that keeps it a true
 * "is the process up?" check. Add a separate readiness endpoint if you later
 * want to gate traffic on the database being reachable.
 */

import { NextResponse } from "next/server";
import { normalizeRevision } from "@/scripts/revision-format.mjs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  // Inlined from next.config.mjs at build. Not read from the live process.
  const revision = normalizeRevision(process.env.GOLO_SOURCE_REVISION);
  return NextResponse.json({
    status: "ok",
    ...(revision ? { revision } : {}),
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}
