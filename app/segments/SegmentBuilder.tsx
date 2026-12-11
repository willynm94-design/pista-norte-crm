"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const STAGES = ["prospecto", "cliente", "recurrente", "inactivo"];
const TYPES = ["ruta", "compra_online", "lead_feria"];
const CATS = ["recuperacion", "neumaticos", "equipamiento", "iluminacion", "suspension"];
const NUMS: [string, string][] = [
  ["min_purchases", "Compras (mín.)"], ["max_purchases", "Compras (máx.)"], ["min_spend", "Gasto € (mín.)"], ["max_spend", "Gasto € (máx.)"],
  ["min_days_since_first_purchase", "Días desde 1.ª compra (mín.)"], ["max_days_since_first_purchase", "Días desde 1.ª compra (máx.)"],
  ["min_days_since_last_purchase", "Días desde última compra (mín.)"], ["max_days_since_last_purchase", "Días desde última compra (máx.)"],
  ["min_days_since_last_interaction", "Días sin actividad (mín.)"], ["max_days_since_last_interaction", "Días sin actividad (máx.)"],
];
type Sample = { contact_id: number; display_name: string | null; email_norm: string | null; phone_norm: string | null; lifecycle_stage: string };

export default function SegmentBuilder() {
  const router = useRouter();
  const [channel, setChannel] = useState("email");
  const [nums, setNums] = useState<Record<string, string>>({});
  const [lists, setLists] = useState<Record<string, string[]>>({});
  const [count, setCount] = useState<number | null>(null);
  const [sample, setSample] = useState<Sample[]>([]);
  const [name, setName] = useState("");
  const [msg, setMsg] = useState("");

  const criteria = () => ({ ...Object.fromEntries(Object.entries(nums).filter(([, v]) => v !== "")), ...Object.fromEntries(Object.entries(lists).filter(([, v]) => v.length)) });
  useEffect(() => {
    const t = setTimeout(async () => {
      const r = await fetch("/api/segments/preview", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ channel, criteria: criteria() }) });
      const j = await r.json();
      if (r.ok) { setCount(j.count); setSample(j.sample); setMsg(""); } else setMsg(j.error ?? "Error");
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel, nums, lists]);

  const toggle = (k: string, v: string) => setLists((l) => ({ ...l, [k]: l[k]?.includes(v) ? l[k].filter((x) => x !== v) : [...(l[k] ?? []), v] }));
  const group = (k: string, label: string, opts: string[]) => (
    <fieldset className="text-sm"><legend className="font-semibold">{label}</legend>
      <div className="flex flex-wrap gap-3">{opts.map((o) => <label key={o}><input type="checkbox" checked={lists[k]?.includes(o) ?? false} onChange={() => toggle(k, o)} /> {o}</label>)}</div></fieldset>
  );
  async function save() {
    const r = await fetch("/api/segments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, channel, criteria: criteria() }) });
    const j = await r.json();
    if (r.ok) router.push(`/segments/${j.id}`); else setMsg(j.error ?? "Error al guardar");
  }
  return (
    <section className="space-y-4 rounded border border-line bg-white p-4">
      <h2 className="text-lg font-semibold">Crear un segmento</h2>
      <label className="text-sm">Canal: <select value={channel} onChange={(e) => setChannel(e.target.value)} className="rounded border border-line px-2 py-1"><option value="email">email</option><option value="whatsapp">whatsapp</option></select></label>
      {group("stages", "Etapa del ciclo de vida", STAGES)}
      {group("has_types", "Ha hecho (alguna vez)", TYPES)}
      {group("not_types", "Nunca ha hecho", TYPES)}
      {group("has_categories", "Ha comprado en categoría", CATS)}
      {group("not_categories", "Nunca ha comprado en categoría", CATS)}
      <div className="grid gap-2 md:grid-cols-5">{NUMS.map(([k, l]) => <label key={k} className="text-xs">{l}<input type="number" min={0} value={nums[k] ?? ""} onChange={(e) => setNums((n) => ({ ...n, [k]: e.target.value }))} className="mt-1 w-full rounded border border-line px-2 py-1" /></label>)}</div>
      <div className="rounded bg-stone-100 p-3 text-sm">
        <div className="text-2xl font-bold">{count === null ? "…" : count} <span className="text-sm font-normal">personas contactables por {channel} con estos criterios</span></div>
        <div className="mt-2 text-xs">{sample.map((s) => <div key={s.contact_id}>#{s.contact_id} {s.display_name ?? "(sin nombre)"} · {channel === "email" ? s.email_norm : s.phone_norm} · {s.lifecycle_stage}</div>)}</div>
      </div>
      <div className="flex flex-wrap gap-2 text-sm"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nombre del segmento" className="w-72 rounded border border-line px-3 py-1.5" />
        <button onClick={save} disabled={!name.trim()} className="rounded bg-accent px-4 py-1.5 text-white disabled:opacity-40">Guardar la regla</button></div>
      {msg && <p className="text-sm text-red-700">{msg}</p>}
    </section>
  );
}
