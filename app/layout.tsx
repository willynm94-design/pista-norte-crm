import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pista Norte 4x4 · CRM",
  description: "Fuente única de verdad de clientes y prospectos de un club de rutas 4x4 con tienda online. Datos 100 % inventados.",
};

const nav = [["/", "Inicio"], ["/contacts", "Contactos"], ["/segments", "Segmentos"], ["/quality", "Calidad de datos"], ["/identity", "Regla de identidad"]];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="font-bold text-accent">Pista Norte 4x4 · CRM</Link>
            <nav className="flex flex-wrap gap-4 text-sm">{nav.map(([h, l]) => <Link key={h} href={h} className="hover:underline">{l}</Link>)}</nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
        <footer className="mx-auto max-w-6xl px-4 pb-10 text-xs text-neutral-500">
          Proyecto académico. Todos los datos son inventados (emails en dominios reservados example.com/.org/.net). Fecha de referencia del CRM: 1 dic 2026.
        </footer>
      </body>
    </html>
  );
}
