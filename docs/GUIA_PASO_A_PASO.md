# Guía paso a paso (sin programar y sin terminal)

Todo se hace desde el navegador. Tiempo estimado: 1-2 horas. Todo es gratis y no pide tarjeta.
Descomprime el .zip del proyecto en tu ordenador: verás carpetas (`app`, `lib`, `data`, `docs`, `scripts`, `supabase`, `public`) y ficheros sueltos.

## 1. Cuentas
1. Crea una cuenta en **github.com**. Después entra en **vercel.com** y **supabase.com** con el botón "Continue with GitHub" (así tienes una sola contraseña).

## 2. Repositorio y primera subida (commit 1: la base de la app)
1. En GitHub: **New repository** → nombre `pista-norte-crm` → **Public** → *Create repository*.
2. En la página del repositorio vacío pulsa **uploading an existing file**.
3. Arrastra: la carpeta `public`, la carpeta `app`, la carpeta `lib` (todas), y los ficheros `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `next-env.d.ts`.
4. Mensaje del commit: `Base de la app Next.js` → **Commit changes**.
5. Crea el fichero oculto `.gitignore`: **Add file → Create new file**, nombre `.gitignore`, y pega las líneas `/node_modules`, `/.next/`, `.env*`, `!.env.example`, `.DS_Store` (una por línea). Commit.

## 3. Desplegar vacío (para tener URL desde el principio)
1. En Vercel: **Add New → Project** → importa `pista-norte-crm` → **Deploy**. Espera ~1 minuto.
2. Abre la URL `…vercel.app`. Verás la portada con un aviso amarillo de que la base de datos no está conectada. Es lo esperado. Ábrela también en el móvil.

## 4. Base de datos (commits 2-4)
1. En Supabase: **New project** (nombre `pista-norte`, región cercana, guarda la contraseña).
2. Abre **SQL Editor → New query**, pega **todo** el contenido de `supabase/schema.sql` y pulsa **Run**. Debe decir "Success".
3. Sube a GitHub, en commits separados, (a) `supabase/schema.sql` + `docs/MODELO_DE_DATOS.md`, (b) la carpeta `data` + `scripts/generate_data.py`, (c) la carpeta `scripts` completa y `.env.example`.
4. Carga los datos: en el SQL Editor ejecuta, **uno por uno y en este orden**, el contenido de `supabase/seed_1_fuentes.sql`, `seed_2_contactos.sql` y `seed_3_actividad.sql` (son ficheros largos: abre cada uno con el Bloc de notas, copia todo, pega y Run). Si el editor se queja del tamaño, cuéntamelo y lo troceo.
5. Comprueba en **Table Editor** que `contact` tiene 458 filas vivas (más 12 fusionadas) y `contact_source_link` 818.
6. Sube a GitHub la carpeta `supabase` completa (con los tres seed) como otro commit.

## 5. Conectar la app
1. En Supabase: **Project Settings → API**. Copia el **Project URL** y la clave **service_role** (en la pestaña *Legacy API keys*; si solo ves "Secret keys", sirve la `sb_secret_…`). **No la pegues en ningún fichero ni la subas a GitHub.**
2. En Vercel: tu proyecto → **Settings → Environment Variables** y añade:
   - `NEXT_PUBLIC_SUPABASE_URL` = el Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = la clave service_role
3. **Deployments → ⋯ → Redeploy.** (Una variable nueva no hace nada hasta redesplegar.)
4. Abre la URL: debe mostrar las cifras (818 filas, 458 personas…). Recorre las 5 pantallas en la web real, también en el móvil.

## 6. Documentación (commits finales)
Sube `README.md` (edita arriba tu URL y el enlace del vídeo), `docs/PLAN_ACTIVACION.md`, `docs/REGISTRO_IA.md` (**edítalo con lo tuyo**) y `docs/GUION_VIDEO.md`. Un commit por cosa: tu historial de commits también se valora.

## 7. Si algo falla
| Síntoma | Causa casi segura |
|---|---|
| La web pasa a mostrar error 500 | Variables mal copiadas o sin redesplegar |
| Las listas salen vacías | Los tres `seed` no se ejecutaron, o en otro orden |
| El build en Vercel sale rojo | Copia el mensaje **entero** del log y pégamelo |
| El SQL Editor da un error | Cópialo entero y pégamelo |

## 8. Antes de entregar
☐ URL abre en ventana privada y en el móvil · ☐ 5 pantallas funcionan · ☐ repositorio público con varios commits · ☐ ninguna clave en GitHub · ☐ README con URL y vídeo ·
☐ registro de IA editado con lo tuyo · ☐ vídeo de menos de 3 minutos con el código cerrado cuando explicas la regla.
