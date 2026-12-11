export const eur = (n: number | null | undefined) => (n === null || n === undefined ? "—" : new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(Number(n)));
export const eur2 = (n: number | null | undefined) => (n === null || n === undefined ? "—" : new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(Number(n)));
export const fdate = (d: string | null | undefined) => (d ? new Date(d + "T12:00:00Z").toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }) : "—");
export const pct = (a: number, b: number) => (b ? `${((a / b) * 100).toFixed(1).replace(".", ",")} %` : "—");
export const num = (n: number | null | undefined) => new Intl.NumberFormat("es-ES").format(Number(n ?? 0));
