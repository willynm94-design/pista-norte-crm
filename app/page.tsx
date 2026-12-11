import Link from "next/link";
import { db } from "@/lib/db";
import { num, pct } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  let q: Record<string, number> | null = null;
  try { q = (await db().from("data_quality").select("*").single()).data; } catch { q = null; }
  return (
    <div className="space-y-8">
      <section>
        <h1 className="text-2xl font-bold">Pista Norte 4x4: una sola ficha por persona</h1>
        <p className="mt-3 max-w-3xl leading-relaxed">
          Pista Norte 4x4 es un club de rutas todoterreno con tienda online de accesorios que además capta contactos en ferias. Hoy su cliente vive
          en tres sitios que no se hablan: las inscripciones a rutas (email y teléfono), la tienda online (solo email) y los escaneos de feria (solo
          móvil, sin email). Sin una fuente única de verdad el club no puede saber cuántas personas reales tiene (la misma persona cuenta dos o tres
          veces), no puede ver qué participante de rutas nunca compra en la tienda, no puede tratar como cliente al lead de feria que acaba comprando,
          y lo más grave: no puede demostrar a quién tiene permiso para escribir ni por qué canal. Este CRM da a cada persona un identificador propio,
          une sus tres historias y deja el consentimiento como una regla que ninguna campaña puede saltarse.
        </p>
      </section>
      {!q && <p className="rounded border border-amber-300 bg-amber-50 p-3 text-sm">La base de datos todavía no está conectada o no tiene datos. Cuando lo esté, aquí verás las cifras.</p>}
      {q && (
        <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["Filas de origen", num(q.source_rows), "3 ficheros"],
            ["Personas únicas", num(q.total_contacts), `${num(q.rows_absorbed)} filas absorbidas`],
            ["Contactables por email", num(q.reachable_email), pct(q.reachable_email, q.total_contacts) + " del total"],
            ["Contactables por WhatsApp", num(q.reachable_whatsapp), pct(q.reachable_whatsapp, q.total_contacts) + " del total"],
          ].map(([a, b, c]) => (
            <div key={a} className="rounded border border-line bg-white p-4"><div className="text-sm text-neutral-600">{a}</div><div className="text-2xl font-bold">{b}</div><div className="text-xs text-neutral-500">{c}</div></div>
          ))}
        </section>
      )}
      <section className="grid gap-4 md:grid-cols-2 text-sm">
        <Link href="/contacts" className="rounded border border-line bg-white p-4 hover:border-accent"><b>Contactos</b><br />Busca a una persona y mira sus tres fuentes en una sola línea de tiempo.</Link>
        <Link href="/segments" className="rounded border border-line bg-white p-4 hover:border-accent"><b>Segmentos</b><br />Reglas con recuento en vivo. Solo salen personas con consentimiento.</Link>
        <Link href="/quality" className="rounded border border-line bg-white p-4 hover:border-accent"><b>Calidad de datos</b><br />Seis números con su denominador y la consulta que los calcula.</Link>
        <Link href="/identity" className="rounded border border-line bg-white p-4 hover:border-accent"><b>Regla de identidad</b><br />Cuándo dos filas son la misma persona, y cuándo se niega a fusionarlas.</Link>
      </section>
    </div>
  );
}
