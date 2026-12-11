/* eslint-disable @typescript-eslint/no-explicit-any */
import { db } from "./db";

export type Channel = "email" | "whatsapp";
export interface Criteria {
  stages?: string[];
  min_purchases?: number; max_purchases?: number;
  min_spend?: number; max_spend?: number;
  min_days_since_first_purchase?: number; max_days_since_first_purchase?: number;
  min_days_since_last_purchase?: number; max_days_since_last_purchase?: number;
  min_days_since_last_interaction?: number; max_days_since_last_interaction?: number;
  has_types?: string[]; not_types?: string[];
  has_categories?: string[]; not_categories?: string[];
  from_sources?: string[];
}
export const STAGES = ["prospecto", "cliente", "recurrente", "inactivo"];
export const TYPES = ["ruta", "compra_online", "lead_feria"];
export const CATEGORIES = ["recuperacion", "neumaticos", "equipamiento", "iluminacion", "suspension"];
export const SOURCES = ["rutas", "tienda", "ferias"];

const NUM_KEYS = ["min_purchases", "max_purchases", "min_spend", "max_spend", "min_days_since_first_purchase", "max_days_since_first_purchase",
  "min_days_since_last_purchase", "max_days_since_last_purchase", "min_days_since_last_interaction", "max_days_since_last_interaction"] as const;
const LIST_KEYS: [keyof Criteria, string[]][] = [["stages", STAGES], ["has_types", TYPES], ["not_types", TYPES], ["has_categories", CATEGORIES], ["not_categories", CATEGORIES], ["from_sources", SOURCES]];

/** Solo se aceptan claves y valores conocidos: el JSON del navegador nunca llega tal cual a la consulta. */
export function cleanCriteria(input: any): Criteria {
  const out: any = {};
  for (const k of NUM_KEYS) { const v = input?.[k]; if (v !== undefined && v !== null && v !== "" && Number.isFinite(Number(v))) out[k] = Number(v); }
  for (const [k, allowed] of LIST_KEYS) { const v = input?.[k]; if (Array.isArray(v)) { const ok = v.filter((x) => allowed.includes(x)); if (ok.length) out[k] = ok; } }
  return out;
}

/** ÚNICA puerta de entrada a una audiencia. Lee solo audience_email / audience_whatsapp, que ya excluyen a quien no ha
 *  consentido en ese canal. El consentimiento no es un criterio: no hay parámetro para saltárselo. */
export function audience(channel: Channel, columns: string, head = false) {
  const view = channel === "whatsapp" ? "audience_whatsapp" : "audience_email";
  return head ? db().from(view).select(columns, { count: "exact", head: true }) : db().from(view).select(columns, { count: "exact" });
}

export function applyCriteria(q: any, c: Criteria) {
  if (c.stages?.length) q = q.in("lifecycle_stage", c.stages);
  const range: [keyof Criteria, string, "gte" | "lte"][] = [
    ["min_purchases", "n_purchases", "gte"], ["max_purchases", "n_purchases", "lte"], ["min_spend", "total_spend", "gte"], ["max_spend", "total_spend", "lte"],
    ["min_days_since_first_purchase", "days_since_first_purchase", "gte"], ["max_days_since_first_purchase", "days_since_first_purchase", "lte"],
    ["min_days_since_last_purchase", "days_since_last_purchase", "gte"], ["max_days_since_last_purchase", "days_since_last_purchase", "lte"],
    ["min_days_since_last_interaction", "days_since_last_interaction", "gte"], ["max_days_since_last_interaction", "days_since_last_interaction", "lte"],
  ];
  for (const [key, col, op] of range) if (c[key] !== undefined) q = q[op](col, c[key]);
  if (c.has_types?.length) q = q.contains("types", c.has_types);
  if (c.not_types?.length) q = q.not("types", "ov", `{${c.not_types.join(",")}}`);
  if (c.has_categories?.length) q = q.contains("categories", c.has_categories);
  if (c.not_categories?.length) q = q.not("categories", "ov", `{${c.not_categories.join(",")}}`);
  if (c.from_sources?.length) q = q.contains("sources", c.from_sources);
  return q;
}

export async function countAudience(channel: Channel, c: Criteria): Promise<number> {
  const { count, error } = await applyCriteria(audience(channel, "contact_id", true), c);
  if (error) throw new Error(error.message);
  return count ?? 0;
}
