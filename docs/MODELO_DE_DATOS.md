# Modelo de datos · Pista Norte 4x4

**Qué es una persona aquí:** un ser humano, cliente o prospecto, en la misma tabla. Se distingue por la etapa del ciclo de vida (prospecto · cliente · recurrente · inactivo), que **se calcula** a partir de las compras, no se escribe a mano.
No hay entidad "empresa": el club vende a particulares. Un hogar puede compartir email, y eso está tratado (ver regla).

```mermaid
erDiagram
  contact {
    bigint contact_id PK "lo mintea el CRM"
    text display_name
    text email_norm "no unique"
    text phone_norm
    text city
    bigint merged_into FK "id muerto -> superviviente"
  }
  contact_source_link {
    bigint contact_id FK
    text source_name
    bigint source_row_id
    text match_method
    numeric match_score
    int pass
    bool is_duplicate
  }
  interaction { bigint contact_id FK
    date occurred_at
    text type "ruta | compra_online | lead_feria"
    numeric amount_eur
    text category }
  consent_event { bigint contact_id FK
    text channel "email | whatsapp"
    bool granted
    date declared_at }
  merge_log { bigint loser_id FK
    bigint survivor_id FK
    int pass }
  review_queue { bigint contact_a FK
    bigint contact_b FK
    text status }
  segment { bigint segment_id PK
    text channel
    jsonb criteria }
  source_rutas { bigint row_id PK }
  source_tienda { bigint row_id PK }
  source_ferias { bigint row_id PK }
  contact ||--o{ interaction : tiene
  contact ||--o{ contact_source_link : "se formó de"
  contact ||--o{ consent_event : declara
  contact ||--o{ merge_log : "superviviente"
  contact ||--o{ review_queue : "posible duplicado"
  contact ||--o| contact : merged_into
  contact_source_link }o--|| source_rutas : "fila (source_name=rutas)"
  contact_source_link }o--|| source_tienda : "fila (source_name=tienda)"
  contact_source_link }o--|| source_ferias : "fila (source_name=ferias)"
```

## Relaciones, dichas en voz alta
- Una persona tiene **muchas** interacciones; una interacción pertenece a **exactamente una** persona.
- Una persona tiene **muchos** enlaces de origen; una fila de origen resuelve a **como mucho una** persona (`unique (source_name, source_row_id)`).
- Las tres tablas `source_*` **nunca apuntan a la persona**: se unen solo a través de `contact_source_link`, porque unir es una decisión y las decisiones se registran.
- Una persona tiene **muchas** declaraciones de consentimiento; vale la última por canal.
- Un identificador fusionado **no se borra**: queda con `merged_into` apuntando al superviviente, y `merge_log` guarda por qué.

## Identificadores
| Qué | Identificador | Quién lo mintea |
|---|---|---|
| Persona | `contact_id` | el CRM, al formarse el grupo; no pertenece a ninguna fuente |
| Inscripción a ruta | `inscripcion_id` (R-0001) | sistema de reservas |
| Pedido online | `pedido_id` (T-0001) | tienda online |
| Lead de feria | `lead_id` (F-0001) | app de escaneo QR |
| Fila de origen en el CRM | `row_id` (nº de línea del CSV) | el cargador |

Email, móvil y nombre son **claves de búsqueda**, nunca claves primarias.

## Atributos derivados (vista `contact_metrics`, nada escrito a mano)
Nº de compras, gasto total, primera y última compra, días desde cada una, última actividad, fuentes, tipos y categorías compradas, etapa del ciclo de vida, consentimiento vigente por canal y alcanzabilidad.
Etapa: 0 compras → *prospecto* · última compra hace más de 365 días → *inactivo* · 2 o más compras → *recurrente* · 1 compra → *cliente*.

## Regla de identidad (cinco pasadas, de la más fuerte a la más débil)
| Pasada | Regla | Acción | Confianza | Filas / casos |
|---|---|---|---|---|
| Previo | Duplicado exacto (mismo id y contenido) | Se pega a su original | Alta | 15 |
| 1 | Mismo email normalizado | Fusiona (salvo primeros nombres incompatibles) | Alta | 446 filas |
| 2 | Sin email + mismo móvil normalizado | Fusiona | Alta | 82 filas |
| 3 | Mismo móvil, emails distintos | Fusiona y marca | Media | 12 fusiones (20 filas) |
| 4 | Mismo nombre + ciudad, nada más en común | **No fusiona**: cola de revisión | Baja | 21 parejas |
| 5 | Nada coincide | Persona propia | — | 255 filas |

Total: 818 filas de origen → 458 personas. Una fila resuelta en una pasada no se reconsidera. Cada resolución escribe su fila en `contact_source_link`.
