/* eslint-disable @typescript-eslint/no-explicit-any */
import { applyCriteria, audience, cleanCriteria } from "@/lib/audience";
import { db } from "@/lib/db";

const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;

/** CSV mínimo para una campaña: id, nombre de pila y la dirección del canal. Nada de apellidos, gasto, ciudad ni historial. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: seg } = await db().from("segment").select("*").eq("segment_id", Number(id)).maybeSingle();
  if (!seg) return new Response("Segmento no encontrado", { status: 404 });
  const col = seg.channel === "whatsapp" ? "phone_norm" : "email_norm";
  const out: any[] = [];
  for (let from = 0; from < 10000; from += 1000) {
    const { data, error } = await applyCriteria(audience(seg.channel, `contact_id,display_name,${col}`), cleanCriteria(seg.criteria)).order("contact_id").range(from, from + 999) as any;
    if (error) return new Response(error.message, { status: 500 });
    out.push(...data);
    if (data.length < 1000) break;
  }
  const header = ["contact_id", "nombre", seg.channel === "whatsapp" ? "telefono" : "email"];
  const lines = out.map((r) => [r.contact_id, (r.display_name ?? "").split(" ")[0], r[col]].map(esc).join(","));
  return new Response([header.join(","), ...lines].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="segmento-${seg.segment_id}.csv"` },
  });
}
