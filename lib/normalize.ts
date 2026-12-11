// Funciones PURAS de normalización. Regla de oro: si un valor no se puede interpretar, devuelven null.
// Nunca adivinan ni corrigen en silencio. El valor original se conserva siempre en la tabla de origen.

/** Email: recorta y pasa a minúsculas. NO quitamos puntos ni +etiquetas de Gmail (decisión: no adivinar). */
export function normEmail(raw?: string | null): string | null {
  if (!raw) return null;
  const e = raw.trim().toLowerCase();
  return /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(e) ? e : null;
}

/** Móvil español -> "+34XXXXXXXXX". Acepta espacios, guiones, paréntesis, +34, 0034 y 34. Si no es un móvil válido: null. */
export function normPhone(raw?: string | null): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("0034")) d = d.slice(4);
  else if (d.length === 11 && d.startsWith("34")) d = d.slice(2);
  return /^[67]\d{8}$/.test(d) ? `+34${d}` : null;
}

/** ¿Parece un teléfono escrito en un campo de nombre? */
export function looksLikePhone(s: string): boolean {
  return /^[\d\s+()-]{7,}$/.test(s.trim());
}

/** Clave de nombre SOLO para comparar: minúsculas, sin acentos, espacios colapsados. Null si no hay nombre usable. */
export function normName(raw?: string | null): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (!s || looksLikePhone(s)) return null;
  const k = s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z\s-]/g, " ").replace(/\s+/g, " ").trim();
  return k || null;
}

export const firstToken = (nameKey: string | null): string | null => (nameKey ? nameKey.split(" ")[0] : null);

/** Nombre para mostrar: espacios colapsados; si venía TODO EN MAYÚSCULAS lo pasamos a Título. */
export function displayName(raw: string): string {
  const s = raw.replace(/\s+/g, " ").trim();
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
}

/** Fecha dd/mm/yyyy o yyyy-mm-dd -> "yyyy-mm-dd". Fechas imposibles (31/02, mes 13): null. */
export function parseDate(raw?: string | null): string | null {
  if (!raw) return null;
  const s = raw.trim();
  let y: number, m: number, d: number;
  let mt = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (mt) { y = +mt[1]; m = +mt[2]; d = +mt[3]; }
  else if ((mt = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { d = +mt[1]; m = +mt[2]; y = +mt[3]; }
  else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function parseAmount(raw?: string | null): number | null {
  if (!raw || !raw.trim()) return null;
  const n = Number(raw.trim().replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Consentimiento: sí/no explícito. Vacío o raro = null (sin declaración = NO consentido). */
export function parseConsent(raw?: string | null): boolean | null {
  if (!raw) return null;
  const v = raw.trim().toLowerCase();
  if (["si", "sí", "s", "1", "true", "yes", "y"].includes(v)) return true;
  if (["no", "n", "0", "false"].includes(v)) return false;
  return null;
}
