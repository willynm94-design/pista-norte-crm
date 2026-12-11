import { db } from "@/lib/db";
import { num, pct } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Quality() {
  const { data: q, error } = await db().from("data_quality").select("*").single();
  if (error || !q) return <p className="text-red-700">No se pudo leer data_quality: {error?.message}</p>;
  const cards: { t: string; v: number; d: number; dl: string; why: string; sql: string }[] = [
    { t: "Contactos con email utilizable", v: q.with_email, d: q.total_contacts, dl: "contactos", why: "Es el techo de cualquier audiencia por email.",
      sql: "select count(*) from contact_metrics where email_norm is not null" },
    { t: "Contactos con consentimiento", v: q.with_consent, d: q.total_contacts, dl: "contactos", why: "Legalmente es el techo real: sin consentimiento no se escribe. (Email o WhatsApp.)",
      sql: "select count(*) from contact_metrics where consent_email or consent_whatsapp" },
    { t: "Duplicados encontrados y fusionados", v: q.rows_absorbed, d: q.source_rows, dl: "filas de origen", why: `Lo que el CRM compra el día uno: ${num(q.source_rows)} filas son ${num(q.total_contacts)} personas. Incluye ${q.exact_duplicate_rows} duplicados exactos y ${q.ids_merged_away} identificadores fusionados por teléfono.`,
      sql: "select (select count(*) from contact_source_link) - (select count(*) from contact_metrics)" },
    { t: "Filas de origen sin coincidencia", v: q.rows_unmatched, d: q.source_rows, dl: "filas de origen", why: `Lo que todavía no se puede unir con nada. Hay además ${q.review_pending} parejas esperando revisión humana.`,
      sql: "select count(*) from contact_source_link where pass = 5" },
    { t: "Sin interacción en 24 meses", v: q.stale_24m, d: q.total_contacts, dl: "contactos", why: "Base dormida: candidata a reactivación o a limpieza.",
      sql: "select count(*) from contact_metrics where last_interaction_at is null or days_since_last_interaction > 730" },
    { t: "Alcanzables por ningún canal", v: q.unreachable, d: q.total_contacts, dl: "contactos", why: "Los que pagas por guardar y no puedes usar.",
      sql: "select count(*) from contact_metrics where not reachable_email and not reachable_whatsapp" },
  ];
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Calidad de datos</h1>
      <p className="text-sm text-neutral-600">Seis números calculados en vivo desde la base de datos. Cada uno muestra su denominador y la consulta que lo produce (definida en <code>supabase/schema.sql</code>, vista <code>data_quality</code>).</p>
      <div className="grid gap-4 md:grid-cols-2">
        {cards.map((c) => (
          <div key={c.t} className="rounded border border-line bg-white p-4">
            <div className="text-sm font-semibold">{c.t}</div>
            <div className="mt-1 text-3xl font-bold">{num(c.v)} <span className="text-base font-normal text-neutral-500">de {num(c.d)} {c.dl} · {pct(c.v, c.d)}</span></div>
            <p className="mt-2 text-sm">{c.why}</p>
            <pre className="mt-2 overflow-x-auto rounded bg-stone-100 p-2 text-xs">{c.sql}</pre>
          </div>
        ))}
      </div>
    </div>
  );
}
