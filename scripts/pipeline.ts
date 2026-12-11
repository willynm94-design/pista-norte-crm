import { parse } from "csv-parse/sync";
import fs from "node:fs";
import path from "node:path";
import { buildRows, type Raw, type SourceName } from "../lib/sources";
import { resolve } from "../lib/resolve";

export const DATA = path.join(process.cwd(), "data");
export function readCsv(file: string): Raw[] {
  return parse(fs.readFileSync(path.join(DATA, file), "utf8"), { columns: true, skip_empty_lines: true }) as Raw[];
}
export function runPipeline() {
  const raw: Record<SourceName, Raw[]> = { rutas: readCsv("rutas.csv"), tienda: readCsv("tienda_online.csv"), ferias: readCsv("ferias.csv") };
  const built = buildRows(raw);
  const res = resolve(built.rows);
  return { raw, ...built, res };
}

/** Compara con la verdad de referencia (ground_truth.csv). Solo para validar el motor; la app no lo usa. */
export function evaluate(res: ReturnType<typeof resolve>) {
  const truth = new Map<string, string>();
  for (const r of readCsv("ground_truth.csv")) truth.set(`${r.source}:${r.source_row_id}`, r.true_person_id);
  const alive = new Set(res.contacts.filter((c) => c.merged_into === null).map((c) => c.contact_id));
  const byContact = new Map<number, string[]>();
  for (const l of res.links) (byContact.get(l.contact_id) ?? byContact.set(l.contact_id, []).get(l.contact_id)!).push(truth.get(`${l.source_name}:${l.source_row_id}`)!);
  const C2 = (k: number) => (k * (k - 1)) / 2;
  let predicted = 0, tp = 0, impure = 0;
  const personContacts = new Map<string, Set<number>>();
  const personRows = new Map<string, number>();
  for (const [cid, pids] of byContact) {
    predicted += C2(pids.length);
    const cnt = new Map<string, number>();
    pids.forEach((p) => { cnt.set(p, (cnt.get(p) ?? 0) + 1); personRows.set(p, (personRows.get(p) ?? 0) + 1); (personContacts.get(p) ?? personContacts.set(p, new Set()).get(p)!).add(cid); });
    for (const k of cnt.values()) tp += C2(k);
    if (cnt.size > 1) impure++;
  }
  let actual = 0; for (const k of personRows.values()) actual += C2(k);
  const split = [...personContacts.values()].filter((s) => s.size > 1).length;
  const pidOf = (cid: number) => byContact.get(cid)![0];
  const trueReview = res.review.filter((r) => r.pass === 4 && pidOf(r.contact_a) === pidOf(r.contact_b)).length;
  return {
    true_people: personRows.size, contacts_alive: alive.size, contacts_mixing_two_people: impure, people_split_across_contacts: split,
    pair_precision: +(tp / predicted).toFixed(4), pair_recall: +(tp / actual).toFixed(4),
    pass4_pairs_that_are_really_same_person: trueReview, pass4_pairs_total: res.review.filter((r) => r.pass === 4).length,
  };
}
