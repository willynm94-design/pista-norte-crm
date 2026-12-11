import Link from "next/link";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Identity() {
  const sb = db();
  const [{ data: run }, { data: review }, { data: merges }] = await Promise.all([
    sb.from("resolution_run").select("stats,ran_at").order("run_id", { ascending: false }).limit(1).maybeSingle(),
    sb.from("review_queue").select("*").eq("pass", 4).order("review_id").limit(30),
    sb.from("merge_log").select("*").order("merge_id"),
  ]);
  const s = (run?.stats ?? {}) as Record<string, number>;
  const rowsPass = [
    ["Previo", "Duplicado exacto de otra fila (mismo id de origen y mismo contenido)", "Se pega a su original; no cuenta como persona nueva", "Alta", s.pass0_duplicate_rows, "filas"],
    ["1", "Mismo email normalizado (minúsculas, sin espacios)", "Fusiona automáticamente, salvo que los primeros nombres sean incompatibles (email compartido por una familia)", "Alta", s.pass1_rows, "filas"],
    ["2", "Fila sin email y mismo móvil normalizado (+34XXXXXXXXX)", "Fusiona automáticamente", "Alta", s.pass2_rows, "filas"],
    ["3", "Mismo móvil con emails distintos", "Fusiona y deja marca en el rastro de fusiones (salvo nombres incompatibles)", "Media", s.pass3_flagged_merges, "fusiones marcadas"],
    ["4", "Mismo nombre y misma ciudad, sin email ni móvil en común", "NO fusiona. Va a la cola de revisión", "Baja", s.pass4_pairs, "parejas en cola"],
    ["5", "Nada coincide", "Persona propia; se cuenta como el tamaño del problema de identidad", "—", s.pass5_rows, "filas"],
  ];
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Regla de identidad</h1>
      <p className="max-w-3xl text-sm leading-relaxed">Cada persona recibe un número propio del CRM (<code>contact_id</code>) que no pertenece a ninguna fuente y nunca cambia. El email, el móvil o el nombre sirven para <i>encontrar</i> a alguien, nunca para <i>llamarlo</i>.
        Las pasadas se aplican de la más fuerte a la más débil y una fila ya resuelta no se reconsidera. Cada resolución deja una fila en <code>contact_source_link</code> con la regla y la confianza: sin enlace no hay fusión.</p>
      <div className="overflow-x-auto rounded border border-line bg-white"><table>
        <thead><tr><th>Pasada</th><th>Regla</th><th>Qué hace</th><th>Confianza</th><th>Resultado de la última carga</th></tr></thead>
        <tbody>{rowsPass.map((r) => <tr key={String(r[0])}><td>{r[0]}</td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td><b>{r[4] ?? "—"}</b> {r[5]}</td></tr>)}</tbody></table></div>
      <div className="max-w-3xl space-y-2 text-sm">
        <h2 className="text-lg font-semibold">Lo que la regla se niega a hacer</h2>
        <ul className="list-disc pl-5 leading-relaxed">
          <li><b>Fusionar por nombre.</b> Dos “Antonio García” de Madrid pueden ser dos personas. La pasada 4 solo sugiere; una persona decide.</li>
          <li><b>Fusionar un email compartido sin mirar el nombre.</b> Javier y Lucía pueden usar el mismo email familiar. Si los primeros nombres no coinciden, quedan como dos contactos ({s.shared_email_groups ?? "—"} casos). Ese email queda además fuera de toda audiencia, porque nadie sabe quién consintió.</li>
          <li><b>Adivinar datos.</b> Un teléfono o una fecha que no se pueden interpretar se quedan en nulo, no se corrigen.</li>
          <li><b>Borrar identificadores.</b> Un identificador fusionado se conserva apuntando al superviviente (<code>merged_into</code>).</li>
        </ul>
        <p>Consentimiento: se guarda cada declaración con fecha y origen. Vale la última por canal; si empatan el mismo día, gana el NO; sin declaración, es NO.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div><h2 className="mb-2 text-lg font-semibold">Fusiones de la pasada 3 (rastro)</h2>
          <div className="overflow-x-auto rounded border border-line bg-white"><table><thead><tr><th>Id muerto</th><th>Sobrevive</th><th>Motivo</th></tr></thead>
            <tbody>{merges?.map((m) => <tr key={m.merge_id}><td>{m.loser_id}</td><td><Link className="underline" href={`/contacts/${m.survivor_id}`}>{m.survivor_id}</Link></td><td className="text-xs">{m.reason}</td></tr>)}</tbody></table></div></div>
        <div><h2 className="mb-2 text-lg font-semibold">Cola de revisión (pasada 4, primeras 30)</h2>
          <div className="overflow-x-auto rounded border border-line bg-white"><table><thead><tr><th>Contacto A</th><th>Contacto B</th><th>Estado</th></tr></thead>
            <tbody>{review?.map((r) => <tr key={r.review_id}><td><Link className="underline" href={`/contacts/${r.contact_a}`}>{r.contact_a}</Link></td><td><Link className="underline" href={`/contacts/${r.contact_b}`}>{r.contact_b}</Link></td><td>{r.status}</td></tr>)}</tbody></table></div></div>
      </div>
    </div>
  );
}
