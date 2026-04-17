import { NextResponse } from "next/server";
import { BRAND, DEPLOYMENTS, PROGRAM } from "@/config/site";

export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({
    status: "ok",
    name: BRAND.name,
    network: DEPLOYMENTS.stage,
    program: DEPLOYMENTS.devnet.programId,
    version: PROGRAM.version,
  });
}
