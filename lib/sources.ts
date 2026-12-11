import { firstToken, looksLikePhone, normEmail, normName, normPhone, parseAmount, parseConsent, parseDate } from "./normalize";

export type SourceName = "rutas" | "tienda" | "ferias";
export type Raw = Record<string, string>;

/** Una fila de origen ya normalizada, lista para comparar. */
export interface SRow {
  idx: number;                 // posición global (orden: rutas, tienda, ferias)
  source: SourceName;
  row_id: number;              // nº de línea del CSV (1..n)
  bizId: string;               // id propio de la fuente (R-0001...)
  email: string | null;
  phone: string | null;
  rawName: string | null;      // nombre tal como llegó (null si venía vacío o era un teléfono)
  nameKey: string | null;
  tok: string | null;          // primer nombre normalizado
  rawCity: string | null;
  cityKey: string | null;
  date: string | null;
  amount: number | null;
  type: "ruta" | "compra_online" | "lead_feria";
  channel: string;
  category: string | null;
  detail: string | null;
  consentChannel: "email" | "whatsapp";
  consent: boolean | null;
  consentRaw: string;
  consentDate: string | null;
  dup: boolean;                // duplicado exacto de una fila anterior
  dupOf: number | null;        // idx de la fila original
}

export interface NullReport { [source: string]: { [field: string]: { empty: number; unusable: number } } }

export function buildRows(raw: Record<SourceName, Raw[]>): { rows: SRow[]; nulls: NullReport; phoneInName: number } {
  const nulls: NullReport = {};
  let phoneInName = 0;
  const track = (src: string, field: string, rawVal: string | undefined, norm: unknown) => {
    const f = ((nulls[src] ??= {})[field] ??= { empty: 0, unusable: 0 });
    const empty = !rawVal || !rawVal.trim();
    if (norm === null) { if (empty) f.empty++; else f.unusable++; }
  };
  const rows: SRow[] = [];
  const seen = new Map<string, number>();

  const add = (source: SourceName, n: number, r: Raw, bizId: string, p: Omit<SRow, "idx" | "source" | "row_id" | "bizId" | "dup" | "dupOf" | "nameKey" | "tok" | "cityKey">, nameRaw: string, cityRaw: string) => {
    let name: string | null = nameRaw?.trim() ? nameRaw : null;
    if (name && looksLikePhone(name)) { phoneInName++; name = null; }
    const nameKey = normName(name);
    track(source, "nombre", nameRaw, nameKey);
    const cityKey = normName(cityRaw);
    const sig = source + "|" + JSON.stringify(r);
    const dupOf = seen.get(sig) ?? null; const dup = dupOf !== null; if (!dup) seen.set(sig, rows.length);
    rows.push({ ...p, idx: rows.length, source, row_id: n, bizId, dup, dupOf, rawName: name, nameKey, tok: firstToken(nameKey), rawCity: cityRaw?.trim() || null, cityKey });
  };

  raw.rutas.forEach((r, i) => {
    const email = normEmail(r.email), phone = normPhone(r.telefono), date = parseDate(r.fecha_ruta), amount = parseAmount(r.precio_eur);
    track("rutas", "email", r.email, email); track("rutas", "telefono", r.telefono, phone); track("rutas", "fecha_ruta", r.fecha_ruta, date);
    add("rutas", i + 1, r, r.inscripcion_id, { email, phone, rawName: null, rawCity: null, date, amount, type: "ruta", channel: "ruta", category: null, detail: r.ruta,
      consentChannel: "email", consent: parseConsent(r.acepta_comunicaciones), consentRaw: r.acepta_comunicaciones, consentDate: parseDate(r.inscrito_el) }, r.nombre_completo, r.ciudad);
  });
  raw.tienda.forEach((r, i) => {
    const email = normEmail(r.email_cliente), date = parseDate(r.fecha_pedido), amount = parseAmount(r.importe_eur);
    track("tienda", "email_cliente", r.email_cliente, email); track("tienda", "fecha_pedido", r.fecha_pedido, date);
    add("tienda", i + 1, r, r.pedido_id, { email, phone: null, rawName: null, rawCity: null, date, amount, type: "compra_online", channel: "web", category: r.categoria || null, detail: r.producto,
      consentChannel: "email", consent: parseConsent(r.newsletter), consentRaw: r.newsletter, consentDate: date }, r.nombre, r.ciudad_envio);
  });
  raw.ferias.forEach((r, i) => {
    const phone = normPhone(r.movil), date = parseDate(r.escaneado_el);
    track("ferias", "movil", r.movil, phone); track("ferias", "escaneado_el", r.escaneado_el, date);
    add("ferias", i + 1, r, r.lead_id, { email: null, phone, rawName: null, rawCity: null, date, amount: null, type: "lead_feria", channel: "feria", category: null, detail: `${r.feria} · ${r.interes}`,
      consentChannel: "whatsapp", consent: parseConsent(r.acepta_whatsapp), consentRaw: r.acepta_whatsapp, consentDate: date }, r.nombre_completo, r.ciudad);
  });
  return { rows, nulls, phoneInName };
}
