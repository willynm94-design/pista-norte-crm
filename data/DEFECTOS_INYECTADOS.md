# Defectos inyectados en los datos (verdad de referencia)

Generado por `scripts/generate_data.py` con semilla fija. Todos los datos son inventados.
Cuando la app diga cuántas fusiones hace, se compara con esta lista y con `ground_truth.csv`.

| Defecto | Cantidad |
|---|---|
| Filas rutas / tienda / ferias (con duplicados) | 441 / 248 / 129 |
| Personas reales inventadas (verdad de referencia) | 440 |
| Personas que aparecen en más de un fichero | 90 |
|   · ruta + tienda (se unen por email) | 50 |
|   · ruta + feria (se unen por teléfono) | 20 |
|   · las tres fuentes | 10 |
|   · tienda + feria SIN clave común (solo nombre+ciudad) | 10 |
| Personas con dos emails y el mismo teléfono | 12 |
| Parejas de personas distintas que comparten email (familia) | 4 |
| Parejas de homónimos (mismo nombre y ciudad, personas distintas) | 6 |
| Filas con email vacío | 25 |
| Filas con un teléfono escrito en el campo nombre | 8 |
| Filas duplicadas exactas | 15 |
| Fechas imposibles (31/02, mes 13...) | 3 |
| Teléfonos inválidos | 6 |
| Emails con mayúsculas o espacios | 235 |
| Nombres TODO EN MAYÚSCULAS | 98 |
| Personas que dieron consentimiento y luego lo retiraron | 14 |
| Personas que rechazaron y luego aceptaron | 8 |
| Filas sin declaración de consentimiento (vacío) | 52 |

Parejas con email compartido (IDs de persona real): P0011+P0015, P0012+P0016, P0013+P0017, P0014+P0018

Homónimos (tienda, feria): P0191/P0281, P0192/P0282, P0193/P0283, P0194/P0284, P0195/P0285, P0196/P0286
