# Registro de IA

> **BORRADOR: edítalo.** Los puntos 2 y 3 describen cosas que ocurrieron de verdad al construir este proyecto con Claude. Antes de entregarlo, añade lo que **tú** comprobaste, preguntaste o corregiste,
> y quita lo que no puedas explicar. Lo que se marca es que supieras dirigirla, y en el vídeo tendrás que explicar la regla de memoria.

**Herramienta usada:** Claude (chat) para diseñar el modelo, escribir el generador de datos, la normalización, la resolución de identidad, el SQL y las pantallas.

## 1. Lo que pedí y salió bien a la primera
- El generador de datos con defectos inyectados y una lista exacta de lo inyectado, más un fichero `ground_truth.csv` que dice a qué persona real pertenece cada fila.
- Funciones de normalización puras que devuelven `null` en lugar de adivinar, con tests incluyendo casos feos (`31/02/2026`, un móvil escrito en el campo nombre).
- El esquema SQL con la tabla de enlace y `merged_into`, probado en un Postgres embebido antes de tocar Supabase.

## 2. Lo que hizo mal con total seguridad y cómo se detectó
- **Restricción `unique` sobre `email_norm`.** La guía técnica la propone, pero el enunciado dice que dos personas pueden compartir email (la familia). Con la restricción, el CRM no podría ni guardar a la segunda persona. La quité, la sustituí por un índice normal, y traté el caso en la regla (primeros nombres incompatibles → no se fusiona, y ese email sale de las audiencias). Lo detecté al contrastar la guía con el enunciado.
- **Duplicados exactos como personas fantasma.** En la primera versión del motor, un duplicado exacto de una fila que no coincidía con nada creaba un segundo contacto vacío. Lo vi al razonar sobre qué pasaba con las 15 filas duplicadas inyectadas, y añadí un paso previo que las pega a su original sin contarlas como persona nueva.
- **Configuración de Next.js 16.** El proyecto generado traía `cacheComponents` activado y la compilación fallaba con `export const dynamic`. Lo vi en el error de `npm run build`; desactivé la opción porque las páginas deben ser dinámicas y mostrar números en vivo.
- **Fuentes de Google en la plantilla.** Dependían de red en el build; las quité para que compile en cualquier entorno.
- - **Permisos de la clave del servidor.** El esquema SQL que generó la IA no daba permisos de lectura a service_role. En mi proyecto de Supabase no los tenía por defecto, y la web desplegada mostraba "permission denied". Lo detecté al probar la web en vivo, lo diagnostiqué con una consulta de permisos en el SQL Editor y lo arreglé con cuatro sentencias GRANT, que después añadí al esquema del repositorio.
    
## 3. Lo que acabé escribiendo o decidiendo yo
- Qué es una persona en este negocio, qué etapas del ciclo de vida hay y que *inactivo* son 365 días sin comprar.
- Que el consentimiento no sea un criterio, sino la puerta de entrada: los segmentos solo leen `audience_email` / `audience_whatsapp`.
- Fijar la fecha "hoy" del CRM (`as_of_date`) para que los números sean reproducibles.
- La política de consentimiento: gana la última declaración; en empate, el NO; sin declaración, no.
- Las variables de Vercel

## 4. Una cosa que ahora entiendo y antes no
La precisión de una regla de identidad no se mide con "cuántas fusiones hace", sino con cuántas **debería haber hecho**: por eso la verdad de referencia vale más que el código. Mi motor tiene precisión del 100 % y recall del 94,4 %: los 18 fallos son personas que **no** puede unir (tienda y feria no comparten ningún dato) y que prefiere dejar en revisión antes que fusionar mal.
