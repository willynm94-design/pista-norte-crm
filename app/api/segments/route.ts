import { NextResponse } from "next/server";
import { cleanCriteria } from "@/lib/audience";
import { db } from "@/lib/db";

/** Guardar un segmento = guardar la DEFINICIÓN (json), nunca las filas. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const name = String(body.name ?? "").trim().slice(0, 120);
  if (!name) return NextResponse.json({ error: "Falta el nombre" }, { status: 400 });
  const channel = body.channel === "whatsapp" ? "whatsapp" : "email";
  const { data, error } = await db().from("segment").insert({ name, description: String(body.description ?? "").slice(0, 300) || null, channel, criteria: cleanCriteria(body.criteria) }).select("segment_id").single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ id: data.segment_id });
}
