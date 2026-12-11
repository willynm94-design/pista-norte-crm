import { displayName } from "./normalize";
import type { SRow } from "./sources";

/*
 REGLA DE IDENTIDAD (la misma que se muestra en /identity):
  Pasada 1  mismo email normalizado                          -> fusiona (alta)   [salvo nombres incompatibles: no fusiona]
  Pasada 2  fila SIN email, mismo teléfono normalizado       -> fusiona (alta)
  Pasada 3  mismo teléfono, emails distintos                 -> fusiona y marca (media) [salvo nombres incompatibles]
  Pasada 4  mismo nombre + misma ciudad, sin email/teléfono en común -> NO fusiona, cola de revisión (baja)
  Pasada 5  nada coincide                                    -> persona propia, se cuenta
 "Nombres incompatibles" = ningún primer nombre en común (Javier vs Lucía). Protege los emails/teléfonos compartidos.
 Una fila resuelta en una pasada anterior no se reconsidera.
*/

export interface ContactOut {
  contact_id: number; display_name: string | null; name_norm: string | null; email_norm: string | null; email_alt: string[];
  phone_norm: string | null; city: string | null; merged_into: number | null;
}
export interface LinkOut { contact_id: number; source_name: string; source_row_id: number; match_method: string; match_score: number; pass: number; is_duplicate: boolean }
export interface InteractionOut { contact_id: number; occurred_at: string; type: string; amount_eur: number | null; channel: string; category: string | null; detail: string | null; source_name: string; source_row_id: number }
export interface ConsentOut { contact_id: number; channel: string; granted: boolean; declared_at: string; source_name: string; source_row_id: number; raw_value: string }
export interface MergeOut { loser_id: number; survivor_id: number; pass: number; method: string; reason: string }
export interface ReviewOut { contact_a: number; contact_b: number; pass: number; reason: string }

export interface Resolution {
  contacts: ContactOut[]; links: LinkOut[]; interactions: InteractionOut[]; consents: ConsentOut[]; merges: MergeOut[]; review: ReviewOut[];
  stats: Record<string, number>;
}

export function resolve(rows: SRow[]): Resolution {
  const n = rows.length;
  const parent = rows.map((_, i) => i);
  const memb = new Map<number, number[]>(rows.map((_, i) => [i, [i]]));
  const find = (x: number): number => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  const union = (a: number, b: number): boolean => {
    const ra = find(a), rb = find(b);
    if (ra === rb) return false;
    const [keep, drop] = ra < rb ? [ra, rb] : [rb, ra];   // sobrevive el de menor índice (= el más antiguo)
    parent[drop] = keep; memb.get(keep)!.push(...memb.get(drop)!); memb.delete(drop);
    return true;
  };
  const rowPass = new Array<number>(n).fill(0), rowMethod = new Array<string>(n).fill(""), rowScore = new Array<number>(n).fill(0);
  const mark = (i: number, pass: number, method: string, score: number) => { if (rowMethod[i] === "") { rowPass[i] = pass; rowMethod[i] = method; rowScore[i] = score; } };
  const toks = (root: number) => new Set(memb.get(root)!.map((i) => rows[i].tok).filter((t): t is string => !!t));
  const compatible = (a: Set<string>, b: Set<string>) => a.size === 0 || b.size === 0 || [...a].some((t) => b.has(t));
  const stats: Record<string, number> = { source_rows: n, shared_email_groups: 0 };

  // ---------- Paso previo: duplicados exactos se pegan a su original (no cuentan como persona nueva) ----------
  for (const r of rows) if (r.dupOf !== null) { union(r.dupOf, r.idx); mark(r.idx, 0, "duplicado_exacto", 1); }

  // ---------- Pasada 1: email exacto ----------
  const byEmail = new Map<string, number[]>();
  rows.forEach((r) => { if (r.email && !r.dup) (byEmail.get(r.email) ?? byEmail.set(r.email, []).get(r.email)!).push(r.idx); });
  for (const [, idxs] of byEmail) {
    if (idxs.length < 2) continue;
    const ordered = [...idxs.filter((i) => rows[i].tok), ...idxs.filter((i) => !rows[i].tok)];
    const subs: { tok: string | null; idxs: number[] }[] = [];
    for (const i of ordered) {
      const t = rows[i].tok;
      let s = t ? subs.find((x) => x.tok === t) : subs[0];
      if (!s) { s = { tok: t, idxs: [] }; subs.push(s); }
      s.idxs.push(i);
    }
    const split = subs.length > 1;
    if (split) stats.shared_email_groups++;
    for (const s of subs) {
      if (s.idxs.length < 2) continue;
      for (const i of s.idxs) { union(s.idxs[0], i); mark(i, 1, split ? "email_exact_split" : "email_exact", split ? 0.6 : 1); }
    }
  }

  // ---------- Pasada 2: sin email, mismo teléfono ----------
  for (const r of rows) {
    if (r.email || !r.phone || rowMethod[r.idx] !== "") continue;
    const cand = new Set<number>();
    for (const o of rows) if (!o.dup && o.idx !== r.idx && o.phone === r.phone) cand.add(find(o.idx));
    cand.delete(find(r.idx));
    const mine = toks(find(r.idx));
    const ok = [...cand].filter((c) => compatible(toks(c), mine)).sort((a, b) => a - b);
    if (!ok.length) continue;
    union(r.idx, ok[0]);
    for (const i of memb.get(find(r.idx))!) mark(i, 2, "phone_exact", 0.95);
  }

  // ---------- Se mintean los identificadores (uno por grupo; los menores sobreviven) ----------
  const roots = [...memb.keys()].sort((a, b) => a - b);
  const idOf = new Map<number, number>(roots.map((r, k) => [r, k + 1]));
  const snapshot = new Map<number, number[]>(roots.map((r) => [r, [...memb.get(r)!]]));

  // ---------- Pasada 3: mismo teléfono, emails distintos ----------
  const merges: MergeOut[] = [], review: ReviewOut[] = [];
  const phoneRoots = new Map<string, Set<number>>();
  rows.forEach((r) => { if (r.phone) (phoneRoots.get(r.phone) ?? phoneRoots.set(r.phone, new Set()).get(r.phone)!).add(find(r.idx)); });
  for (const [phone, set] of phoneRoots) {
    const list = [...set].sort((a, b) => a - b);
    for (let k = 1; k < list.length; k++) {
      const ra = find(list[0]), rb = find(list[k]);
      if (ra === rb) continue;
      if (!compatible(toks(ra), toks(rb))) {
        review.push({ contact_a: idOf.get(ra)!, contact_b: idOf.get(rb)!, pass: 3, reason: `mismo teléfono ${phone} pero nombres distintos: no se fusiona` });
        continue;
      }
      const loser = Math.max(ra, rb), survivor = Math.min(ra, rb);
      union(ra, rb);
      merges.push({ loser_id: idOf.get(loser)!, survivor_id: idOf.get(survivor)!, pass: 3, method: "phone_diff_email", reason: `mismo teléfono ${phone}, emails distintos (confianza media)` });
      for (const i of memb.get(find(ra))!) mark(i, 3, "phone_diff_email", 0.7);
    }
  }
  stats.pass3_merges = merges.length;

  // ---------- Pasada 5 (se asigna aquí; la 4 solo mira grupos ya cerrados) ----------
  rows.forEach((r) => mark(r.idx, 5, "sin_coincidencia", 0));

  // ---------- Contactos vivos y muertos ----------
  const best = <T,>(vals: (T | null)[]): T | null => vals.find((v) => v !== null) ?? null;
  const build = (rootsRows: number[], id: number, mergedInto: number | null): ContactOut => {
    const rs = rootsRows.map((i) => rows[i]).sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "") || b.idx - a.idx); // más reciente primero
    const emails = [...new Set(rs.map((r) => r.email).filter((e): e is string => !!e))];
    const names = rs.map((r) => r.rawName).filter((x): x is string => !!x).map((x) => x.replace(/\s+/g, " ").trim());
    const score = (s: string) => (s !== s.toUpperCase() ? 2 : 0) + (/[^\x00-\x7f]/.test(s) ? 1 : 0);
    const disp = [...names].sort((a, b) => score(b) - score(a) || b.split(" ").length - a.split(" ").length)[0] ?? null;
    return {
      contact_id: id, display_name: disp ? displayName(disp) : null, name_norm: best(rs.map((r) => r.nameKey)),
      email_norm: emails[0] ?? null, email_alt: emails.slice(1), phone_norm: best(rs.map((r) => r.phone)),
      city: best(rs.map((r) => r.rawCity)), merged_into: mergedInto,
    };
  };
  const contacts: ContactOut[] = [];
  const alive: number[] = [];
  for (const r of roots) {
    const fr = find(r);
    if (fr === r) { alive.push(r); contacts.push(build(memb.get(r)!, idOf.get(r)!, null)); }
    else contacts.push(build(snapshot.get(r)!, idOf.get(r)!, idOf.get(fr)!));
  }
  // los merged_into ya apuntan al superviviente final (find aplana la cadena)
  for (const m of merges) m.survivor_id = idOf.get(find(roots.find((r) => idOf.get(r) === m.survivor_id)!))!;

  // ---------- Pasada 4: mismo nombre + ciudad, sin nada en común -> cola de revisión ----------
  const sets = (root: number) => {
    const rs = memb.get(root)!.map((i) => rows[i]);
    return { e: new Set(rs.map((r) => r.email).filter(Boolean)), p: new Set(rs.map((r) => r.phone).filter(Boolean)), nk: new Set(rs.map((r) => r.nameKey).filter(Boolean)), ck: new Set(rs.map((r) => r.cityKey).filter(Boolean)) };
  };
  const info = new Map(alive.map((r) => [r, sets(r)]));
  const byNameCity = new Map<string, number[]>();
  for (const [r, s] of info) for (const nk of s.nk) for (const ck of s.ck) (byNameCity.get(`${nk}|${ck}`) ?? byNameCity.set(`${nk}|${ck}`, []).get(`${nk}|${ck}`)!).push(r);
  const seenPair = new Set<string>();
  for (const [, list] of byNameCity) {
    for (let a = 0; a < list.length; a++) for (let b = a + 1; b < list.length; b++) {
      const A = info.get(list[a])!, B = info.get(list[b])!;
      const share = [...A.e].some((x) => B.e.has(x)) || [...A.p].some((x) => B.p.has(x));
      const key = `${list[a]}-${list[b]}`;
      if (share || seenPair.has(key)) continue;
      seenPair.add(key);
      review.push({ contact_a: idOf.get(list[a])!, contact_b: idOf.get(list[b])!, pass: 4, reason: "mismo nombre y ciudad, sin email ni teléfono en común: revisar a mano" });
    }
  }

  // ---------- Enlaces, interacciones, consentimientos ----------
  const links: LinkOut[] = [], interactions: InteractionOut[] = [], consents: ConsentOut[] = [];
  let noDate = 0;
  for (const r of rows) {
    const cid = idOf.get(find(r.idx))!;
    links.push({ contact_id: cid, source_name: r.source, source_row_id: r.row_id, match_method: rowMethod[r.idx], match_score: rowScore[r.idx], pass: rowPass[r.idx], is_duplicate: r.dup });
    if (r.dup) continue;
    if (r.date) interactions.push({ contact_id: cid, occurred_at: r.date, type: r.type, amount_eur: r.amount, channel: r.channel, category: r.category, detail: r.detail, source_name: r.source, source_row_id: r.row_id });
    else noDate++;
    if (r.consent !== null && r.consentDate) consents.push({ contact_id: cid, channel: r.consentChannel, granted: r.consent, declared_at: r.consentDate, source_name: r.source, source_row_id: r.row_id, raw_value: r.consentRaw });
  }

  const count = (p: number) => rowPass.filter((x) => x === p).length;
  stats.pass0_duplicate_rows = count(0);
  Object.assign(stats, {
    pass1_rows: count(1), pass2_rows: count(2), pass3_rows: count(3), pass3_flagged_merges: merges.length,
    pass4_pairs: review.filter((x) => x.pass === 4).length, pass3_review_pairs: review.filter((x) => x.pass === 3).length,
    pass5_rows: count(5), contacts_alive: alive.length, ids_merged_away: roots.length - alive.length,
    duplicate_rows: rows.filter((r) => r.dup).length, interactions: interactions.length, consent_events: consents.length, rows_without_date: noDate,
  });
  return { contacts, links, interactions, consents, merges, review, stats };
}
