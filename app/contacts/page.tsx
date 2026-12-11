import Link from "next/link";
import { db } from "@/lib/db";
import { eur, fdate } from "@/lib/format";

export const dynamic = "force-dynamic";
const PAGE = 25;
const STAGES = ["prospecto", "cliente", "recurrente", "inactivo"];
const tone: Record<string, string> = { prospecto: "bg-sky-100 text-sky-900", cliente: "bg-emerald-100 text-emerald-900", recurrente: "bg-green-200 text-green-950", inactivo: "bg-stone-200 text-stone-800" };

export default async function Contacts({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; stage?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").replace(/[,()%*\\]/g, " ").trim();
  const page = Math.max(1, Number(sp.page) || 1);
  const stage = STAGES.includes(sp.stage ?? "") ? sp.stage! : "";
  let query = db().from("contact_metrics").select("contact_id,display_name,email_norm,phone_norm,city,lifecycle_stage,n_purchases,total_spend,last_interaction_at,consent_email,consent_whatsapp,sources", { count: "exact" });
  if (q) query = query.or(`display_name.ilike.%${q}%,email_norm.ilike.%${q}%,phone_norm.ilike.%${q}%`);
  if (stage) query = query.eq("lifecycle_stage", stage);
  const { data, count, error } = await query.order("contact_id").range((page - 1) * PAGE, page * PAGE - 1);
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE));
  const href = (p: number) => `/contacts?${new URLSearchParams({ ...(q && { q }), ...(stage && { stage }), page: String(p) })}`;
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Contactos</h1>
      <form className="flex flex-wrap gap-2 text-sm">
        <input name="q" defaultValue={q} placeholder="Nombre, email o teléfono" className="w-64 rounded border border-line bg-white px-3 py-1.5" />
        <select name="stage" defaultValue={stage} className="rounded border border-line bg-white px-2 py-1.5"><option value="">Todas las etapas</option>{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
        <button className="rounded bg-accent px-4 py-1.5 text-white">Buscar</button>
      </form>
      {error && <p className="text-red-700">Error: {error.message}</p>}
      <p className="text-sm text-neutral-600">{count ?? 0} personas · página {page} de {pages}</p>
      <div className="overflow-x-auto rounded border border-line bg-white">
        <table>
          <thead><tr><th>ID</th><th>Nombre</th><th>Email / teléfono</th><th>Ciudad</th><th>Etapa</th><th>Compras</th><th>Gasto</th><th>Última actividad</th><th>Consentimiento</th></tr></thead>
          <tbody>
            {data?.map((c) => (
              <tr key={c.contact_id}>
                <td><Link className="text-accent underline" href={`/contacts/${c.contact_id}`}>{c.contact_id}</Link></td>
                <td>{c.display_name ?? <span className="text-neutral-400">(sin nombre)</span>}</td>
                <td className="text-xs">{c.email_norm ?? "—"}<br />{c.phone_norm ?? "—"}</td>
                <td>{c.city ?? "—"}</td>
                <td><span className={`rounded px-2 py-0.5 text-xs ${tone[c.lifecycle_stage]}`}>{c.lifecycle_stage}</span></td>
                <td>{c.n_purchases}</td><td>{eur(c.total_spend)}</td><td>{fdate(c.last_interaction_at)}</td>
                <td className="text-xs">
                  <span className={c.consent_email ? "text-emerald-800" : "text-neutral-400"}>{c.consent_email ? "✔ email" : "✘ email"}</span><br />
                  <span className={c.consent_whatsapp ? "text-emerald-800" : "text-neutral-400"}>{c.consent_whatsapp ? "✔ WhatsApp" : "✘ WhatsApp"}</span>
                </td>
              </tr>
            ))}
            {!data?.length && <tr><td colSpan={9} className="py-6 text-center text-neutral-500">Sin resultados.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3 text-sm">
        {page > 1 && <Link href={href(page - 1)} className="underline">← Anterior</Link>}
        {page < pages && <Link href={href(page + 1)} className="underline">Siguiente →</Link>}
      </div>
    </div>
  );
}
