import Link from "next/link";
import { countAudience, type Channel, type Criteria } from "@/lib/audience";
import { db } from "@/lib/db";
import SegmentBuilder from "./SegmentBuilder";

export const dynamic = "force-dynamic";

export default async function Segments() {
  const { data: segs } = await db().from("segment").select("*").order("segment_id");
  const counts = await Promise.all((segs ?? []).map((s) => countAudience(s.channel as Channel, s.criteria as Criteria).catch(() => -1)));
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Segmentos</h1>
      <p className="max-w-3xl text-sm">Un segmento es una <b>regla</b>, no una lista exportada: al abrirlo se vuelve a calcular. El consentimiento no es un criterio que se pueda quitar: las audiencias solo leen a quien ha aceptado ese canal y tiene dato para usarlo.</p>
      <div className="overflow-x-auto rounded border border-line bg-white"><table>
        <thead><tr><th>Segmento</th><th>Canal</th><th>Personas ahora</th></tr></thead>
        <tbody>{segs?.map((s, i) => <tr key={s.segment_id}><td><Link className="text-accent underline" href={`/segments/${s.segment_id}`}>{s.name}</Link><div className="text-xs text-neutral-500">{s.description}</div></td><td>{s.channel}</td><td className="font-bold">{counts[i] >= 0 ? counts[i] : "error"}</td></tr>)}</tbody></table></div>
      <SegmentBuilder />
    </div>
  );
}
