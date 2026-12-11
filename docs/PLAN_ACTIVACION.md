# Plan de activación

Dos segmentos funcionando en la app (más uno que alimenta el recorrido) y un recorrido especificado. Los recuentos son los de la carga actual (fecha de referencia 1-dic-2026).

## Segmento 1 · Onboarding: la segunda compra (email) — 15 personas
- **Condición en los datos:** cliente con una sola compra (ruta o pedido) hecha hace entre 30 y 180 días, con consentimiento de email.
- **Para qué:** la segunda compra es donde empieza la relación. Secuencia de bienvenida con la ruta de iniciación o el kit de recuperación.
- **JSON guardado:** `{"stages":["cliente"],"max_purchases":1,"min_days_since_first_purchase":30,"max_days_since_first_purchase":180}`

## Segmento 2 · Cross-sell: hacen rutas pero nunca compran en la tienda (email) — 105 personas
- **Condición:** ha hecho al menos una ruta, ninguna compra online, con consentimiento de email.
- **Para qué:** el kit de recuperación (eslingas, grilletes, tablas) es la compra natural de quien sale al campo. Audiencia construida con la base propia, no con una intuición.
- **JSON guardado:** `{"has_types":["ruta"],"not_types":["compra_online"]}`

## Segmento 3 · Leads de feria sin compra (WhatsApp) — 49 personas
- **Condición:** prospecto captado en feria, WhatsApp aceptado, sin actividad en los últimos 14 días o más.
- **JSON guardado:** `{"stages":["prospecto"],"has_types":["lead_feria"],"min_days_since_last_interaction":14}`

## Recorrido (journey) especificado: "Del lead de feria a la primera ruta"
| Elemento | Definición |
|---|---|
| **Evento que lo inicia** | Se registra un lead de feria con aceptación de WhatsApp y, 14 días después, la persona sigue en etapa *prospecto* (ninguna ruta ni compra). |
| **Quién entra** | Personas del segmento 3: prospecto, con móvil válido y consentimiento de WhatsApp vigente. |
| **Quién queda excluido** | Quien ya compró o se inscribió a una ruta (deja de ser prospecto); quien retiró el consentimiento (la última declaración manda); contactos con móvil nulo; contactos en la cola de revisión pendiente de duplicado (para no escribir dos veces a la misma persona); cualquiera que haya recibido otro mensaje del club en los últimos 7 días. |
| **Contenido** | Mensaje 1 (día 14): invitación a la ruta de iniciación con plazas limitadas. Mensaje 2 (día 21, solo si no ha respondido): el descuento de primera ruta. **Es el único público donde un descuento se justifica**; a los mejores clientes se les ofrece acceso anticipado, no rebaja. |
| **Parada definida** | Máximo dos mensajes. Quien no responde al segundo pasa a una supresión de 90 días. |
| **Grupo de control** | 10 % de la audiencia, elegido de forma estable por `contact_id` (por ejemplo, los acabados en 0), que **no recibe nada**. |
| **Cómo sabremos que funcionó** | Tasa de primera ruta o primera compra a 45 días en el grupo que recibe frente al grupo de control. Si la diferencia no supera el margen de error con ~49 personas, se amplía la ventana de captación antes de concluir. Métrica secundaria: tasa de baja de WhatsApp (si sube, el mensaje es demasiado insistente). |

## Qué no se exporta y por qué
El CSV lleva solo `contact_id`, nombre de pila y el email o teléfono del canal. Apellidos, ciudad, gasto e historial se quedan en el CRM: una campaña no los necesita, y exportar de más es el error de gobierno de datos más fácil de cometer y de evitar.
