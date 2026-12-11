/* Carga los CSV en Supabase: fuentes crudas -> normalización -> resolución -> tablas del CRM.
   Es repetible: borra y reconstruye, así que ejecutarlo dos veces NO duplica contactos. */
import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { buildTables } from "./tables";
dotenv.config({ path: ".env.local" });

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local");
  const sb = createClient(url, key, { auth: { persistSession: false } });
  const { tables } = buildTables();
  let r = await sb.rpc("reset_crm"); if (r.error) throw r.error;
  for (const [name, rows] of tables) {
    for (let i = 0; i < rows.length; i += 500) {
      const { error } = await sb.from(name).insert(rows.slice(i, i + 500));
      if (error) throw new Error(`${name}: ${error.message}`);
    }
    console.log(`${name}: ${rows.length} filas`);
  }
  r = await sb.rpc("sync_sequences"); if (r.error) throw r.error;
  console.log("Listo.");
}
main().catch((e) => { console.error(e); process.exit(1); });
