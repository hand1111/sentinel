import { NextResponse } from "next/server";
import { BRAND, DEPLOYMENTS, PROGRAM } from "@/config/site";

export const dynamic = "force-static";

export function GET() {
  return NextResponse.json({
    name: BRAND.name,
    description: BRAND.shortDescription,
    program_id: DEPLOYMENTS.devnet.programId,
    network: DEPLOYMENTS.stage,
    deployer: DEPLOYMENTS.devnet.deployer,
    version: PROGRAM.version,
    instructions: PROGRAM.instructions,
  });
}
