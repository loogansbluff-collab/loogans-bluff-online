import { handlers, playerAuthConfigured } from "@/lib/playerAuth";
import { NextRequest, NextResponse } from "next/server";
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The existing wallet challenge/verify/session/logout routes retain priority.
export function GET(request: NextRequest) {
  if (!playerAuthConfigured()) return NextResponse.json({error:"Player accounts are not configured"}, {status:503});
  return handlers.GET(request);
}
export function POST(request: NextRequest) {
  if (!playerAuthConfigured()) return NextResponse.json({error:"Player accounts are not configured"}, {status:503});
  return handlers.POST(request);
}
