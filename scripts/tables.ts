import { runPipeline } from "./pipeline";

/** Todas las tablas que se cargan, en orden de inserción (respeta las claves foráneas). */
export function buildTables() {
  const p = runPipeline();
  const src = (name: string, rows: Record<string, string>[]) => rows.map((r, i) => ({ row_id: i + 1, ...r }));
  const tables: [string, Record<string, unknown>[]][] = [
    ["source_rutas", src("rutas", p.raw.rutas)],
    ["source_tienda", src("tienda", p.raw.tienda)],
    ["source_ferias", src("ferias", p.raw.ferias)],
    ["contact", p.res.contacts as unknown as Record<string, unknown>[]],
    ["contact_source_link", p.res.links as unknown as Record<string, unknown>[]],
    ["interaction", p.res.interactions as unknown as Record<string, unknown>[]],
    ["consent_event", p.res.consents as unknown as Record<string, unknown>[]],
    ["merge_log", p.res.merges as unknown as Record<string, unknown>[]],
    ["review_queue", p.res.review as unknown as Record<string, unknown>[]],
    ["resolution_run", [{ stats: { ...p.res.stats, nulls: p.nulls, phone_in_name_field: p.phoneInName } }]],
  ];
  return { tables, pipeline: p };
}
