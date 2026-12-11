/* eslint-disable @typescript-eslint/no-explicit-any */
import Link from "next/link";
import { notFound } from "next/navigation";
import { applyCriteria, audience, cleanCriteria } from "@/lib/audience";
import { db } from "@/lib/db";
import { eur } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SegmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!Number.isInteger(Number(id))) notFound();
  const { data: seg } = await db().from("segment").select("*").eq("segment_id", Number(id)).maybeSingle();
  if (!seg) notFound();
  const { data, count } = await applyCriteria(audience(seg.channel, "contact_id,display_name,email_norm,phone_norm,lifecycle_stage,n_purchases,total_spend"), cleanCriteria(seg.criteria)).order("contact_id").limit(50) as any;
  return (
    <div className="space-y-4">
      <Link href="/segments" className="text-sm underline">← Segmentos</Link>
      <h1 className="text-2xl font-bold">{seg.name}</h1>
      <p className="max-w-3xl text-sm">{seg.description}</p>
      <div className="flex flex-wrap items-center gap-4">
        <div className="rounded border border-line bg-white px-4 py-2"><span className="text-3xl font-bold">{count}</span> personas ahora, canal {seg.channel}</div>
        <a href={`/segments/${seg.segment_id}/export`} className="rounded bg-accent px-4 py-2 text-sm text-white">Descargar CSV ({count} filas)</a>
      </div>
      <details className="text-sm" open><summary className="cursor-pointer font-semibold">Definición guardada (json)</summary><pre className="mt-2 overflow-x-auto rounded bg-stone-100 p-3 text-xs">{JSON.stringify(seg.criteria, null, 2)}</pre></details>
      <p className="text-xs text-neutral-600">El CSV lleva solo contact_id, nombre de pila y {seg.channel === "whatsapp" ? "teléfono" : "email"}: lo mínimo para enviar. Apellidos, ciudad, gasto e historial se quedan fuera a propósito (minimización de datos).</p>
      <div className="overflow-x-auto rounded border border-line bg-white"><table>
        <thead><tr><th>ID</th><th>Nombre</th><th>{seg.channel === "whatsapp" ? "Teléfono" : "Email"}</th><th>Etapa</th><th>Compras</th><th>Gasto</th></tr></thead>
        <tbody>{data?.map((c: any) => <tr key={c.contact_id}><td><Link className="underline" href={`/contacts/${c.contact_id}`}>{c.contact_id}</Link></td><td>{c.display_name}</td><td>{seg.channel === "whatsapp" ? c.phone_norm : c.email_norm}</td><td>{c.lifecycle_stage}</td><td>{c.n_purchases}</td><td>{eur(c.total_spend)}</td></tr>)}</tbody></table></div>
      {count > 50 && <p className="text-xs text-neutral-500">Mostrando las 50 primeras de {count}.</p>}
    </div>
  );
}
