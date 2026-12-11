/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/server";
import { applyCriteria, audience, cleanCriteria, type Channel } from "@/lib/audience";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const channel: Channel = body.channel === "whatsapp" ? "whatsapp" : "email";
  const criteria = cleanCriteria(body.criteria);
  const { data, count, error } = await applyCriteria(audience(channel, "contact_id,display_name,email_norm,phone_norm,lifecycle_stage,n_purchases,total_spend"), criteria).order("contact_id").limit(8) as any;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ count, sample: data, criteria });
}
