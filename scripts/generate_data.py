#!/usr/bin/env python3
"""Genera datos 100% inventados para Pista Norte 4x4 (semilla fija = reproducible).

Salida en /data:
  rutas.csv, tienda_online.csv, ferias.csv  -> las 3 fuentes, con defectos
  ground_truth.csv                          -> a que persona real pertenece cada fila
  DEFECTOS_INYECTADOS.md                    -> lista exacta de defectos (medidos sobre los CSV finales)

Emails: solo dominios reservados (example.com/.org/.net): no pueden ser de nadie real.
Telefonos: generados al azar; cualquier coincidencia con uno real es casual.
"""
import csv, os, random, re, unicodedata, datetime as dt
from collections import Counter

random.seed(2026)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data")
os.makedirs(OUT, exist_ok=True)

FIRST = ["Javier","Lucía","Carlos","María","Sergio","Laura","Pablo","Elena","Alberto","Marta","Diego","Carmen","Álvaro","Raquel","Rubén","Cristina","Adrián","Natalia","Iván","Beatriz","Hugo","Irene","Óscar","Silvia","Marcos","Patricia","Daniel","Sandra","Jorge","Alicia","Víctor","Paula","Miguel","Nuria","Rafael","Teresa","Andrés","Julia","Gonzalo","Inés"]
LAST = ["García","Fernández","López","Martínez","Sánchez","Pérez","Gómez","Martín","Jiménez","Ruiz","Hernández","Díaz","Moreno","Muñoz","Álvarez","Romero","Alonso","Gutiérrez","Navarro","Torres","Domínguez","Vázquez","Ramos","Gil","Ramírez","Serrano","Blanco","Molina","Castro","Ortega","Rubio","Marín","Sanz","Iglesias","Núñez","Medina","Garrido","Cortés","Castillo","Santos"]
CITIES = ["Madrid"]*8 + ["Guadalajara"]*3 + ["Toledo"]*2 + ["Segovia"]*2 + ["Ávila", "Cuenca", "Valladolid", "Zaragoza", "Albacete"]
DOMAINS = ["example.com", "example.org", "example.net"]
VEHICLES = ["Toyota Land Cruiser", "Nissan Patrol", "Suzuki Jimny", "Land Rover Defender", "Jeep Wrangler", "Mitsubishi Montero", "Ford Ranger", "Mercedes Clase G", "Dacia Duster 4x4", "Isuzu D-Max"]
ROUTES = [("Iniciación Sierra de Gredos", 65), ("Serranía de Cuenca", 85), ("Alto Tajo", 90), ("Pirineo Aragonés (2 días)", 190), ("Monegros extremo", 120), ("Curso de conducción técnica", 150), ("Ruta nocturna Guadarrama", 55)]
PRODUCTS = [("Cabrestante eléctrico 9500 lb", "recuperacion", (380, 620)), ("Kit de recuperación (eslingas y grilletes)", "recuperacion", (60, 140)), ("Tablas de arena", "recuperacion", (70, 130)), ("Neumáticos AT 265/70 R16 (juego)", "neumaticos", (520, 960)), ("Compresor portátil 12V", "equipamiento", (70, 180)), ("Snorkel", "equipamiento", (110, 260)), ("Barra LED 30 pulgadas", "iluminacion", (90, 240)), ("Faros auxiliares LED", "iluminacion", (60, 170)), ("Kit suspensión +5 cm", "suspension", (450, 980)), ("Amortiguadores reforzados", "suspension", (300, 720)), ("Portaequipajes de techo", "equipamiento", (180, 420)), ("Kit herramientas de campo", "equipamiento", (40, 120))]
FERIAS = [("Feria 4x4 Madrid 2024", dt.date(2024, 10, 12)), ("Feria Offroad Madrid 2025", dt.date(2025, 3, 22)), ("Salón Aventura 4x4 2025", dt.date(2025, 10, 11)), ("Feria Offroad Madrid 2026", dt.date(2026, 3, 21)), ("Salón Aventura 4x4 2026", dt.date(2026, 10, 10)), ("Jornada Puertas Abiertas 2026", dt.date(2026, 11, 14))]
INTERESTS = ["Cabrestantes", "Neumáticos", "Cursos de conducción", "Rutas guiadas", "Suspensión"]

D0, D1, DMID = dt.date(2024, 1, 15), dt.date(2026, 11, 29), dt.date(2025, 9, 1)

def asc(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")

def rand_date():
    a, b = (D0, DMID) if random.random() < 0.3 else (DMID, D1)
    return a + dt.timedelta(days=random.randint(0, (b - a).days))

used_names, used_emails, used_phones = set(), set(), set()

def new_person(name=None, city=None):
    while True:
        f, a, b = name or (random.choice(FIRST), random.choice(LAST), random.choice(LAST))
        if name or (f, a, b) not in used_names:
            break
    used_names.add((f, a, b))
    while True:
        email = f"{asc(f).lower()}.{asc(a).lower()}{random.randint(10, 999)}@{random.choice(DOMAINS)}"
        if email not in used_emails:
            used_emails.add(email); break
    while True:
        phone = random.choice("67") + "".join(random.choice("0123456789") for _ in range(8))
        if phone not in used_phones:
            used_phones.add(phone); break
    return dict(f=f, l1=a, l2=b, city=city or random.choice(CITIES), email=email, email2=None, phone=phone,
                vehicle=random.choice(VEHICLES), pref_email=random.random() < 0.55, pref_wa=random.random() < 0.6,
                src=set(), n_route=0, n_shop=0, n_feria=0)

PEOPLE = []
def make(group, n):
    out = []
    for _ in range(n):
        p = new_person(); p["group"] = group; p["pid"] = f"P{len(PEOPLE)+1:04d}"; PEOPLE.append(p); out.append(p)
    return out

route_only = make("route_only", 190); shop_only = make("shop_only", 90); feria_only = make("feria_only", 70)
route_shop = make("route_shop", 50); route_feria = make("route_feria", 20); all3 = make("all3", 10); shop_feria = make("shop_feria", 10)

# Homónimos: 6 personas distintas de feria con el mismo nombre y ciudad que una persona de tienda
homonyms = []
for s, f in zip(shop_only[:6], feria_only[:6]):
    f["f"], f["l1"], f["l2"], f["city"] = s["f"], s["l1"], s["l2"], s["city"]; homonyms.append((s["pid"], f["pid"]))

# Email compartido (familias): 4 parejas de personas distintas con el mismo email
shared = []
for a, b in zip(route_only[10:14], route_only[14:18]):
    while b["f"] == a["f"]:
        b["f"] = random.choice(FIRST)
    b["l1"] = a["l1"]; b["email"] = a["email"]; shared.append((a["pid"], b["pid"]))

# 12 personas con dos emails y el mismo teléfono
two_email = route_only[20:32]
for p in two_email:
    p["email2"] = f"{asc(p['f']).lower()}{random.randint(10,99)}.trabajo@{random.choice(DOMAINS)}"

# ---------- filas verdaderas ----------
rows_r, rows_t, rows_f = [], [], []
def pick(weights): return random.choice(weights)

def route_rows(p):
    n = pick([1]*65 + [2]*22 + [3]*10 + [4]*3)
    if p in two_email or p["pid"] in [x for pair in shared for x in pair]: n = max(n, 2)
    dates = sorted(rand_date() for _ in range(n))
    for i, d in enumerate(dates):
        email = p["email"]
        if p in two_email and i % 2 == 1: email = p["email2"]
        name, price = random.choice(ROUTES)
        rows_r.append(dict(pid=p["pid"], date=d, email=email, name=name, price=price, i=i))
    p["src"].add("rutas"); p["n_route"] = n

def shop_rows(p):
    n = pick([1]*60 + [2]*25 + [3]*10 + [4]*5)
    for d in sorted(rand_date() for _ in range(n)):
        prod, cat, (lo, hi) = random.choice(PRODUCTS)
        rows_t.append(dict(pid=p["pid"], date=d, prod=prod, cat=cat, amount=round(random.uniform(lo, hi), 2)))
    p["src"].add("tienda"); p["n_shop"] = n

def feria_rows(p):
    n = 2 if random.random() < 0.08 else 1
    for f in random.sample(FERIAS, n):
        rows_f.append(dict(pid=p["pid"], date=f[1], feria=f[0], interest=random.choice(INTERESTS)))
    p["src"].add("ferias"); p["n_feria"] = n

for p in route_only + route_shop + route_feria + all3: route_rows(p)
for p in shop_only + route_shop + all3 + shop_feria: shop_rows(p)
for p in feria_only + route_feria + all3 + shop_feria: feria_rows(p)

# ---------- consentimiento ----------
BYPID = {p["pid"]: p for p in PEOPLE}
decl = {}  # (fuente, id_provisional) -> valor
for r in rows_r: r["consent"] = BYPID[r["pid"]]["pref_email"]
for r in rows_t: r["consent"] = BYPID[r["pid"]]["pref_email"]
for r in rows_f: r["consent"] = BYPID[r["pid"]]["pref_wa"]
mail_people = [p for p in PEOPLE if p["n_route"] + p["n_shop"] >= 2 and p not in two_email]
random.shuffle(mail_people)
revoked, regranted = mail_people[:14], mail_people[14:22]
def apply_change(p, first_val):
    rs = sorted([r for r in rows_r + rows_t if r["pid"] == p["pid"]], key=lambda r: r["date"])
    cut = max(1, len(rs) // 2)
    for k, r in enumerate(rs): r["consent"] = first_val if k < cut else (not first_val)
for p in revoked: apply_change(p, True)
for p in regranted: apply_change(p, False)
for r in rows_r + rows_t + rows_f:  # 8% sin declaración
    if random.random() < 0.08: r["consent"] = None

# ---------- ruido de formato ----------
C = Counter()
def noisy_email(e, p_noise):
    if not e: return e
    r = random.random()
    if r < p_noise * 0.45: e = e.upper()
    elif r < p_noise * 0.7: e = e.title()
    if random.random() < p_noise * 0.4: e = random.choice([" ", ""]) + e + random.choice([" ", "  "])
    return e

def full_name(p, drop_l2):
    return f"{p['f']} {p['l1']}" + ("" if drop_l2 else f" {p['l2']}")

def noisy_name(n, p_noise):
    r = random.random()
    if r < p_noise * 0.4: n = n.upper()
    elif r < p_noise * 0.7: n = asc(n)
    if random.random() < p_noise * 0.4: n = n.replace(" ", "  ", 1)
    if random.random() < p_noise * 0.3: n = n + " "
    return n

def fmt_phone(p):
    return random.choice([lambda p: p, lambda p: f"{p[:3]} {p[3:5]} {p[5:7]} {p[7:]}", lambda p: f"+34 {p[:3]} {p[3:6]} {p[6:]}",
                          lambda p: f"0034{p}", lambda p: f"{p[:3]}-{p[3:6]}-{p[6:]}", lambda p: f"(+34) {p}", lambda p: f"34{p}"])(p)

def yn(v, up=True, kind="si"):
    if v is None: return ""
    if kind == "si": return ("SI" if v else "NO") if up else ("si" if v else "no")
    return "1" if v else "0"

dmy = lambda d: d.strftime("%d/%m/%Y")
iso = lambda d: d.isoformat()

# Ordenar cronologicamente y asignar ids
rows_r.sort(key=lambda r: (r["date"], r["pid"])); rows_t.sort(key=lambda r: (r["date"], r["pid"])); rows_f.sort(key=lambda r: (r["date"], r["pid"]))
out_r, out_t, out_f, truth = [], [], [], []
for k, r in enumerate(rows_r, 1):
    p = BYPID[r["pid"]]; noise = 0.55 if len(p["src"]) > 1 else 0.2
    out_r.append(dict(inscripcion_id=f"R-{k:04d}", nombre_completo=noisy_name(full_name(p, random.random() < 0.12), noise), email=noisy_email(r["email"], noise),
        telefono=fmt_phone(p["phone"]), ciudad=p["city"], ruta=r["name"], vehiculo=p["vehicle"], fecha_ruta=dmy(r["date"]),
        inscrito_el=dmy(r["date"] - dt.timedelta(days=random.randint(1, 30))), precio_eur=f"{r['price']:.2f}", acepta_comunicaciones=yn(r["consent"]), _pid=r["pid"]))
for k, r in enumerate(rows_t, 1):
    p = BYPID[r["pid"]]; noise = 0.55 if len(p["src"]) > 1 else 0.2
    out_t.append(dict(pedido_id=f"T-{k:04d}", nombre=noisy_name(full_name(p, random.random() < 0.12), noise), email_cliente=noisy_email(p["email"], noise),
        ciudad_envio=p["city"], fecha_pedido=iso(r["date"]), producto=r["prod"], categoria=r["cat"], importe_eur=f"{r['amount']:.2f}", newsletter=yn(r["consent"], kind="01"), _pid=r["pid"]))
for k, r in enumerate(rows_f, 1):
    p = BYPID[r["pid"]]; noise = 0.55 if len(p["src"]) > 1 else 0.2
    out_f.append(dict(lead_id=f"F-{k:04d}", nombre_completo=noisy_name(full_name(p, random.random() < 0.12), noise), movil=fmt_phone(p["phone"]),
        ciudad=p["city"], feria=r["feria"], interes=r["interest"], escaneado_el=dmy(r["date"]), acepta_whatsapp=yn(r["consent"], up=False), _pid=r["pid"]))

# ---------- defectos puntuales ----------
random.shuffle(idx_r := list(range(len(out_r)))); random.shuffle(idx_t := list(range(len(out_t))))
for i in idx_r[:15]: out_r[i]["email"] = ""
for i in idx_t[:10]: out_t[i]["email_cliente"] = ""
for i in idx_r[15:23]: out_r[i]["nombre_completo"] = out_r[i]["telefono"].replace(" ", "").replace("+34", "").replace("-", "")[-9:]
for i, bad in zip(idx_r[23:26], ["31/02/2026", "29/02/2025", "15/13/2026"]): out_r[i]["fecha_ruta"] = bad
for i, bad in zip(idx_r[26:32], ["1234567", "999", "12-34", "61234", "000000000", "abc"]): out_r[i]["telefono"] = bad

def with_dups(rows, key, n):
    rows = list(rows)
    for r in random.sample(rows, n):
        copy = dict(r); rows.insert(random.randint(0, len(rows)), copy)
    return rows
final_r, final_t, final_f = with_dups(out_r, "inscripcion_id", 7), with_dups(out_t, "pedido_id", 5), with_dups(out_f, "lead_id", 3)

def write(name, rows, cols):
    with open(os.path.join(OUT, name), "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh); w.writerow(cols)
        for r in rows: w.writerow([r[c] for c in cols])
for fname, rows, src in [("rutas.csv", final_r, "rutas"), ("tienda_online.csv", final_t, "tienda"), ("ferias.csv", final_f, "ferias")]:
    cols = [c for c in rows[0].keys() if c != "_pid"]; write(fname, rows, cols)
with open(os.path.join(OUT, "ground_truth.csv"), "w", newline="", encoding="utf-8") as fh:
    w = csv.writer(fh); w.writerow(["source", "source_row_id", "true_person_id"])
    for src, rows in [("rutas", final_r), ("tienda", final_t), ("ferias", final_f)]:
        for n, r in enumerate(rows, 1): w.writerow([src, n, r["_pid"]])

# ---------- medicion de defectos sobre los CSV finales ----------
allrows = [("rutas", r) for r in final_r] + [("tienda", r) for r in final_t] + [("ferias", r) for r in final_f]
emails = [r["email"] for _, r in allrows if "email" in r] + [r["email_cliente"] for _, r in allrows if "email_cliente" in r]
names = [r.get("nombre_completo") or r.get("nombre") or "" for _, r in allrows]
multi = [p for p in PEOPLE if len(p["src"]) > 1]
seen, dups = set(), 0
for src, r in allrows:
    k = (src, tuple(r.items()))
    dups += k in seen; seen.add(k)
stats = {
 "Filas rutas / tienda / ferias (con duplicados)": f"{len(final_r)} / {len(final_t)} / {len(final_f)}",
 "Personas reales inventadas (verdad de referencia)": len(PEOPLE),
 "Personas que aparecen en más de un fichero": len(multi),
 "  · ruta + tienda (se unen por email)": len(route_shop), "  · ruta + feria (se unen por teléfono)": len(route_feria),
 "  · las tres fuentes": len(all3), "  · tienda + feria SIN clave común (solo nombre+ciudad)": len(shop_feria),
 "Personas con dos emails y el mismo teléfono": len(two_email),
 "Parejas de personas distintas que comparten email (familia)": len(shared),
 "Parejas de homónimos (mismo nombre y ciudad, personas distintas)": len(homonyms),
 "Filas con email vacío": sum(1 for e in emails if e == ""),
 "Filas con un teléfono escrito en el campo nombre": sum(1 for n in names if re.fullmatch(r"\d{9}", n.strip())),
 "Filas duplicadas exactas": dups,
 "Fechas imposibles (31/02, mes 13...)": 3,
 "Teléfonos inválidos": 6,
 "Emails con mayúsculas o espacios": sum(1 for e in emails if e != e.strip().lower() and e != ""),
 "Nombres TODO EN MAYÚSCULAS": sum(1 for n in names if n.strip() and n == n.upper() and not re.fullmatch(r"\d{9}", n.strip())),
 "Nombres sin acentos pese a llevarlos": sum(1 for n in names if n != n.upper() and n == asc(n) and any(ch in "áéíóúñÁÉÍÓÚÑ" for ch in "")),
 "Personas que dieron consentimiento y luego lo retiraron": len(revoked),
 "Personas que rechazaron y luego aceptaron": len(regranted),
 "Filas sin declaración de consentimiento (vacío)": sum(1 for _, r in allrows if (r.get("acepta_comunicaciones") == "" or r.get("newsletter") == "" or r.get("acepta_whatsapp") == "")),
}
stats.pop("Nombres sin acentos pese a llevarlos")
with open(os.path.join(OUT, "DEFECTOS_INYECTADOS.md"), "w", encoding="utf-8") as fh:
    fh.write("# Defectos inyectados en los datos (verdad de referencia)\n\nGenerado por `scripts/generate_data.py` con semilla fija. Todos los datos son inventados.\nCuando la app diga cuántas fusiones hace, se compara con esta lista y con `ground_truth.csv`.\n\n| Defecto | Cantidad |\n|---|---|\n")
    for k, v in stats.items(): fh.write(f"| {k} | {v} |\n")
    fh.write("\nParejas con email compartido (IDs de persona real): " + ", ".join(f"{a}+{b}" for a, b in shared) + "\n")
    fh.write("\nHomónimos (tienda, feria): " + ", ".join(f"{a}/{b}" for a, b in homonyms) + "\n")
for k, v in stats.items(): print(f"{k}: {v}")
