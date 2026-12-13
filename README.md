# Pista Norte 4x4 · CRM de fuente única de verdad

> Proyecto individual ESIC · *Build your own CRM* · 2026-27. **Todos los datos son inventados** (emails en dominios reservados example.com/.org/.net).
> App en vivo: `(https://pista-norte-3x2kk5rht-gago6.vercel.app)` · Vídeo: `(https://youtu.be/hYoG9JkUjyo)`

## El negocio y el problema
Pista Norte 4x4 es un club de rutas todoterreno con tienda online de accesorios que capta contactos en ferias. Su cliente vive en tres sitios que no se hablan:
inscripciones a rutas (email + teléfono), tienda online (solo email) y escaneos de feria (solo móvil). Resultado: no sabe cuántas personas reales tiene, no ve que
quien hace rutas nunca compra en la tienda, no convierte a los leads de feria en clientes y no puede demostrar a quién tiene permiso para escribir.
Este CRM da a cada persona **un identificador propio**, une sus tres historias y hace del consentimiento una regla que ninguna campaña puede saltarse.

## Qué hace
Contactos (con su línea de tiempo y las filas de origen que lo forman) · Segmentos como reglas con recuento en vivo y exportación mínima en CSV · Panel de calidad con 6 números · Página con la regla de identidad.

## El modelo en una imagen
```mermaid
erDiagram
  contact ||--o{ interaction : "tiene"
  contact ||--o{ contact_source_link : "se formó de"
  contact ||--o{ consent_event : "declaró"
  contact ||--o| contact : "merged_into"
  source_rutas ||--o| contact_source_link : "fila resuelta"
  source_tienda ||--o| contact_source_link : "fila resuelta"
  source_ferias ||--o| contact_source_link : "fila resuelta"
```
Detalle completo en [`docs/MODELO_DE_DATOS.md`](docs/MODELO_DE_DATOS.md).

## La regla de identidad en cinco líneas
1. Mismo **email** normalizado → misma persona (salvo que los primeros nombres no coincidan: email familiar compartido).
2. Fila **sin email** con el mismo **móvil** → misma persona.
3. Mismo móvil con **emails distintos** → se fusiona y se marca (confianza media).
4. Mismo **nombre + ciudad** sin nada más en común → **no se fusiona**: cola de revisión humana.
5. Nada coincide → persona propia, y se cuenta.

Resultado de la carga (818 filas de origen): **15** duplicados exactos pegados a su original · **446** filas resueltas por email · **82** por móvil · **12** fusiones marcadas
(20 filas) · **21** parejas en cola de revisión · **255** filas sin coincidencia → **458 personas únicas**.
Contra la verdad de referencia (`data/ground_truth.csv`): 440 personas reales, **0 contactos que mezclen a dos personas** (precisión 100 %), recall de parejas 94,4 %.
Las 12 fusiones por teléfono coinciden exactamente con las 12 personas con dos emails que inyecté. De las 21 parejas en cola, 16 son realmente la misma persona y 5 son homónimos: por eso no se fusiona por nombre.

## Los seis números de calidad
| Número | Cifra | Denominador |
|---|---|---|
| Contactos con email utilizable | 361 | 458 contactos (78,8 %) |
| Contactos con consentimiento (email o WhatsApp) | 264 | 458 (57,6 %) |
| Duplicados encontrados y fusionados | 360 | 818 filas de origen (44,0 %) |
| Filas de origen sin coincidencia | 255 | 818 filas (31,2 %) |
| Sin interacción en 24 meses | 40 | 458 (8,7 %) |
| Alcanzables por ningún canal | 207 | 458 (45,2 %) |

Lectura de negocio: de 458 personas, solo **197** se pueden escribir por email y **65** por WhatsApp. Casi la mitad no es alcanzable por ningún canal: el primer trabajo del club
es **capturar email con consentimiento** (por ejemplo, ofreciendo algo a cambio en la feria).

## Decisiones que conviene conocer
- **El email no es clave única.** Una familia puede compartir email; por eso `contact.email_norm` no es `unique`. Un email compartido queda **fuera de todas las audiencias** (no se sabe quién consintió).
- **"Hoy" está fijo** en `app_config.as_of_date = 2026-12-01` para que los números sean reproducibles. Cambiar esa fecha mueve todo el CRM.
- **Consentimiento a prueba de errores:** los segmentos solo leen las vistas `audience_email` / `audience_whatsapp`. No hay casilla para incluir a quien no consintió. Sin declaración = no. Gana la última declaración; si empatan, gana el NO.
- **Nada se limpia en su sitio:** las tablas `source_*` guardan lo que llegó; la limpieza vive en `lib/normalize.ts`, que devuelve `null` en vez de adivinar.
- **Seguridad:** la clave `service_role` solo se usa en código de servidor; las tablas tienen RLS activado y sin permisos para claves públicas.

## Qué construiría después
Pantalla para resolver la cola de revisión (fusionar/descartar con un clic y registro), captura de email en feria con doble confirmación (re-permiso), y envío real del primer recorrido (ver [`docs/PLAN_ACTIVACION.md`](docs/PLAN_ACTIVACION.md)).

## Cómo reproducirlo
`python3 scripts/generate_data.py` (datos) · `npm test` (normalización) · `npm run dry` (resolución + evaluación contra la verdad) · `npm run verify-sql` (esquema y vistas en Postgres embebido) · `npm run load` (carga en Supabase) · `npm run seed-sql` (genera los SQL de `supabase/`).
