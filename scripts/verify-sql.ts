/* Prueba el esquema SQL y las vistas en un Postgres embebido (PGlite), sin Supabase. */
import { PGlite } from "@electric-sql/pglite";
import fs from "node:fs";
import { buildTables } from "./tables";

async function main() {
  const pg = new PGlite();
  await pg.exec("create role anon; create role authenticated;");
  await pg.exec(fs.readFileSync("supabase/schema.sql", "utf8"));
  await pg.exec("select reset_crm();");
  for (const [name, rows] of buildTables().tables) {
    const cols = Object.keys(rows[0]).join(", ");
    await pg.query(`insert into ${name} (${cols}) select ${cols} from json_populate_recordset(null::${name}, $1::json)`, [JSON.stringify(rows)]);
  }
  await pg.exec("select sync_sequences();");
  const q = async (label: string, sql: string) => console.log(label, JSON.stringify((await pg.query(sql)).rows));
  await q("data_quality", "select * from data_quality");
  await q("lifecycle", "select lifecycle_stage, count(*) from contact_metrics group by 1 order by 1");
  await q("audience_email", "select count(*) from audience_email");
  await q("audience_whatsapp", "select count(*) from audience_whatsapp");
  await q("seg1 onboarding", `select count(*) from audience_email where lifecycle_stage='cliente' and n_purchases<=1 and days_since_first_purchase between 30 and 180`);
  await q("seg2 cross-sell", "select count(*) from audience_email where 'ruta'=any(types) and not 'compra_online'=any(types)");
  await q("seg3 feria", "select count(*) from audience_whatsapp where lifecycle_stage='prospecto' and 'lead_feria'=any(types) and days_since_last_interaction>=14");
  await q("sin consentimiento en audiencia (debe ser 0)", "select count(*) from audience_email where not consent_email");
  await q("emails compartidos fuera de audiencia", "select count(*) from contact_metrics where email_holders>1 and consent_email");
  await q("muertos con rastro", "select count(*) from contact where merged_into is not null");
}
main().catch((e) => { console.error(e); process.exit(1); });
