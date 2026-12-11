/* Genera supabase/seed_*.sql: la misma carga, pero como SQL para pegar en el SQL Editor (sin terminal). */
import fs from "node:fs";
import { buildTables } from "./tables";
const { tables } = buildTables();
const lit = (rows: unknown) => JSON.stringify(rows).replace(/'/g, "''");
const stmt = (name: string, rows: Record<string, unknown>[]) => {
  const cols = Object.keys(rows[0]).join(", ");
  return `insert into ${name} (${cols}) select ${cols} from json_populate_recordset(null::${name}, '${lit(rows)}'::json);\n`;
};
const groups: Record<string, string[]> = {
  "seed_1_fuentes.sql": ["source_rutas", "source_tienda", "source_ferias"],
  "seed_2_contactos.sql": ["contact", "contact_source_link"],
  "seed_3_actividad.sql": ["interaction", "consent_event", "merge_log", "review_queue", "resolution_run"],
};
for (const [file, names] of Object.entries(groups)) {
  let sql = "-- Generado por scripts/make-seed-sql.ts. Ejecutar los tres seed en orden (1, 2, 3) tras schema.sql.\n";
  if (file === "seed_1_fuentes.sql") sql += "select reset_crm();\n";
  for (const n of names) sql += stmt(n, tables.find((t) => t[0] === n)![1]);
  if (file === "seed_3_actividad.sql") sql += "select sync_sequences();\n";
  fs.writeFileSync(`supabase/${file}`, sql);
  console.log(file, (sql.length / 1024).toFixed(0), "KB");
}
