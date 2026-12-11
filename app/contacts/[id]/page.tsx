import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { eur2, fdate } from "@/lib/format";

export const dynamic = "force-dynamic";
const SRC_TABLE: Record<string, string> = { rutas: "source_rutas", tienda: "source_tienda", ferias: "source_ferias" };
const METHOD: Record<string, string> = {
  email_exact: "Pasada 1 · mismo email", email_exact_split: "Pasada 1 · mismo email (email compartido: separado por nombre)", phone_exact: "Pasada 2 · mismo teléfono (fila sin email)",
  phone_diff_email: "Pasada 3 · mismo teléfono, emails distintos (confianza media)", sin_coincidencia: "Pasada 5 · sin coincidencia: persona propia", duplicado_exacto: "Duplicado exacto de otra fila",
};

type Params = { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> };

export default async function ContactPage({ params, searchParams }: Params) {
  const { id } = await params;
  const { from } = await searchParams;
  const cid = Number(id);
  if (!Number.isInteger(cid) || cid < 1) notFound();
  const sb = db();
  const { data: c } = await sb.from("contact").select("contact_id,merged_into").eq("contact_id", cid).maybeSingle();
  if (!c) notFound();
  if (c.merged_into) redirect(`/contacts/${c.merged_into}?from=${cid}`);

  const [m, inter, links, consents, merges, review] = await Promise.all([
    sb.from("contact_metrics").select("*").eq("contact_id", cid).single(),
    sb.from("interaction").select("*").eq("contact_id", cid).order("occurred_at", { ascending: false }),
    sb.from("contact_source_link").select("*").eq("contact_id", cid).order("source_name").order("source_row_id"),
    sb.from("consent_event").select("*").eq("contact_id", cid).order("declared_at", { ascending: false }),
    sb.from("merge_log").select("*").eq("survivor_id", cid),
    sb.from("review_queue").select("*").or(`contact_a.eq.${cid},contact_b.eq.${cid}`),
  ]);
  const p = m.data;
  if (!p) notFound();

  // Filas de origen tal como llegaron
  const raw: Record<string, Record<number, Record<string, string>>> = {};
  for (const s of Object.keys(SRC_TABLE)) {
    const ids = (links.data ?? []).filter((l) => l.source_name === s).map((l) => l.source_row_id);
    raw[s] = {};
    if (ids.length) {
      const { data } = await sb.from(SRC_TABLE[s]).select("*").in("row_id", ids);
      for (const r of data ?? []) raw[s][r.row_id] = r;
    }
  }
  const rawText = (s: string, id: number) => Object.entries(raw[s]?.[id] ?? {}).filter(([k]) => k !== "row_id").map(([, v]) => v).join(" | ");

  return (
    <div className="space-y-6">
      <Link href="/contacts" className="text-sm underline">← Contactos</Link>
      {from && <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">El identificador <b>{from}</b> se fusionó con este: sigue existiendo y apunta aquí, así que nada enlazado al número antiguo se pierde.</p>}
      <div>
        <h1 className="text-2xl font-bold">{p.display_name ?? "(sin nombre)"} <span className="text-base font-normal text-neutral-500">· contacto nº {p.contact_id}</span></h1>
        <p className="text-sm text-neutral-600">{p.city ?? "Ciudad desconocida"} · etapa <b>{p.lifecycle_stage}</b></p>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded border border-line bg-white p-4 text-sm"><h2 className="mb-2 font-semibold">Datos de contacto</h2>
          Email: {p.email_norm ?? "—"}{p.email_holders > 1 && <span className="ml-1 rounded bg-amber-100 px-1 text-xs">compartido con {p.email_holders - 1} más</span>}<br />
          Teléfono: {p.phone_norm ?? "—"}<br />Fuentes: {p.sources.join(", ")}</div>
        <div className="rounded border border-line bg-white p-4 text-sm"><h2 className="mb-2 font-semibold">Consentimiento vigente</h2>
          <div className={p.consent_email ? "text-emerald-800" : "text-red-800"}>Email: {p.consent_email ? `SÍ (${fdate(p.consent_email_date)}, ${p.consent_email_source})` : "NO"}</div>
          <div className={p.consent_whatsapp ? "text-emerald-800" : "text-red-800"}>WhatsApp: {p.consent_whatsapp ? `SÍ (${fdate(p.consent_whatsapp_date)}, ${p.consent_whatsapp_source})` : "NO"}</div>
          <div className="mt-1 text-xs text-neutral-500">Gana la última declaración. Sin declaración = no.</div></div>
        <div className="rounded border border-line bg-white p-4 text-sm"><h2 className="mb-2 font-semibold">Atributos derivados</h2>
          Compras: {p.n_purchases} · Gasto: {eur2(p.total_spend)}<br />Primera compra: {fdate(p.first_purchase_at)}<br />Última compra: {fdate(p.last_purchase_at)}<br />Última actividad: {fdate(p.last_interaction_at)}</div>
      </section>

      <section><h2 className="mb-2 text-lg font-semibold">Línea de tiempo (todas las fuentes)</h2>
        <div className="overflow-x-auto rounded border border-line bg-white"><table>
          <thead><tr><th>Fecha</th><th>Tipo</th><th>Detalle</th><th>Importe</th><th>Fuente</th></tr></thead>
          <tbody>{inter.data?.map((i) => <tr key={i.interaction_id}><td>{fdate(i.occurred_at)}</td><td>{i.type}</td><td>{i.detail}</td><td>{eur2(i.amount_eur)}</td><td>{i.source_name} #{i.source_row_id}</td></tr>)}
            {!inter.data?.length && <tr><td colSpan={5} className="text-neutral-500">Sin interacciones con fecha válida.</td></tr>}</tbody></table></div></section>

      <section><h2 className="mb-2 text-lg font-semibold">Filas de origen resueltas en esta persona</h2>
        <div className="overflow-x-auto rounded border border-line bg-white"><table>
          <thead><tr><th>Fuente</th><th>Fila</th><th>Cómo llegó (sin tocar)</th><th>Regla</th><th>Confianza</th></tr></thead>
          <tbody>{links.data?.map((l) => <tr key={l.link_id}><td>{l.source_name}</td><td>{l.source_row_id}</td><td className="text-xs">{rawText(l.source_name, l.source_row_id)}</td>
            <td>{METHOD[l.match_method] ?? l.match_method}{l.is_duplicate && " · duplicado"}</td><td>{l.match_score}</td></tr>)}</tbody></table></div></section>

      <section className="grid gap-4 md:grid-cols-2">
        <div><h2 className="mb-2 text-lg font-semibold">Historial de consentimiento</h2>
          <div className="rounded border border-line bg-white"><table><thead><tr><th>Fecha</th><th>Canal</th><th>Valor</th><th>Origen</th></tr></thead>
            <tbody>{consents.data?.map((e) => <tr key={e.consent_id}><td>{fdate(e.declared_at)}</td><td>{e.channel}</td><td>{e.granted ? "acepta" : "rechaza"}</td><td>{e.source_name} #{e.source_row_id}</td></tr>)}
              {!consents.data?.length && <tr><td colSpan={4} className="text-neutral-500">Ninguna declaración: no se le puede escribir.</td></tr>}</tbody></table></div></div>
        <div><h2 className="mb-2 text-lg font-semibold">Fusiones y revisiones</h2>
          <div className="space-y-2 rounded border border-line bg-white p-3 text-sm">
            {merges.data?.map((x) => <div key={x.merge_id}>El identificador {x.loser_id} se fusionó aquí: {x.reason}</div>)}
            {review.data?.map((x) => <div key={x.review_id}>Posible duplicado: <Link className="underline" href={`/contacts/${x.contact_a === cid ? x.contact_b : x.contact_a}`}>contacto {x.contact_a === cid ? x.contact_b : x.contact_a}</Link> (pasada {x.pass}, {x.reason})</div>)}
            {!merges.data?.length && !review.data?.length && <span className="text-neutral-500">Sin fusiones ni dudas.</span>}</div></div>
      </section>
    </div>
  );
}
