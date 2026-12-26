import { handle } from "@/lib/api";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ action: string }> };
export async function GET(req: Request, { params }: Ctx) { return handle((await params).action, req); }
export async function POST(req: Request, { params }: Ctx) { return handle((await params).action, req); }
