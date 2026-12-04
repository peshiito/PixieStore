# Pixie Store — Tienda de diamantes

## Contexto
Cliente: **Ezequiel**. Tienda web donde la gente compra diamantes (recarga por **ID de jugador**) sin crear cuenta.
Proyecto hermano de `../StarPage` (mismo modelo de negocio: Chytapay, proveedor con API, entrega automática).
Antes de resolver algo de pagos o proveedor, leer `../StarPage/CLAUDE.md` y `../StarPage/docs/` (`chytapay.md`, `recargasamerica-api.md`) para reutilizar.

## Forma de trabajo
- Por **etapas**. Cada etapa: plan mode → preguntas → plan aprobado → implementación.
- Al cerrar cada etapa: commit + push a `github.com/peshiito/PixieStore` (público) **sin pedir confirmación**.
- En tareas de diseño/UI cargar las skills de diseño (`impeccable`, `frontend-design`, `emil-design-eng`, `apple-design`, `ui-ux-pro-max`, `web-interface-guidelines`, etc.).
- Diseño: primero **Pencil** (`pixie-store.pen`, solo vía MCP `pencil`; exports en `design/exports/`); si no convence, **Stitch**.

## Proveedor de recargas: JADH Store
- Referencia completa en `docs/jadhstore.md`. API `https://jadh.co/api/v1`, header `X-API-Key`. Clave en `.env` (`JADH_API_KEY`, ignorado por Git; **nunca** subirla, el repo es público; tampoco precios de costo ni el nombre del titular). **NUNCA gastar saldo: no llamar a `POST /recharge` real ni poner `JADH_MODE=live`; todo se prueba con el simulador (lo pidió el usuario, 3/12). La primera recarga real la hace el usuario**; solo lectura (`/balance`, `/products`). Siempre `external_order_id` = nuestro código de pedido y `/verify-name` antes de recargar (10 IDs inválidos pausan la cuenta).

## Etapas
1. Diseño de pantallas (Pencil) ✔
2. Frontend de la tienda ← siguiente
3. Backend, base de datos y pedidos
4. Pagos (Chytapay + otros métodos)
5. Integración API del proveedor (entrega automática)
6. Reseñas y moderación
7. Panel de administración (multiusuario con permisos)
8. Deploy

## Stack
- Frontend: React + Vite (JSX).
- Backend: Node + Express + Docker.

## Flujo del comprador (boceto: `assets/ref/boceto-flujo.pdf`)
1. Hero con logo + bienvenida + 2 botones. Al scrollear, el logo se desliza fluido hasta el header (no "teletransporte").
2. Las secciones aparecen al entrar en pantalla (lazy, solo se carga lo visible).
3. Reseñas → Productos → carrito.
4. Detalle de compra: nombre, teléfono, ID de jugador y "Recordarme" (sin cuenta de usuario).
5. Pago (Chytapay; después otros métodos).
6. Estado: Pago en verificación → Pedido pendiente → Pedido entregado. Si el pago falla, revisión manual.
7. Pedido entregado: mensaje de agradecimiento a la izquierda + ilustración del personaje a la derecha + invitación a dejar reseña.
- **Seguimiento:** por número de pedido (formato `AB790-803`) o por ID de jugador (historial).
- **Reseñas:** las dejan los clientes después de comprar, con captura opcional. 1–3 estrellas → moderación en el panel; 4–5 → se publican solas.
- **Mobile-first**: la mayoría compra desde el teléfono.

## Identidad visual (FIJA — no proponer otra paleta)
| Token | Hex | Uso |
|---|---|---|
| Merino | `#F5EEDD` | Fondo |
| Rock Blue | `#84B3CE` | Superficies, acentos, texto grande |
| Venice Blue | `#16587B` | Texto, botones |

- Títulos: fuente burbuja (referencia: "Simple Bubble" de Sahira Studio, comercial). Por ahora una gratuita de Google Fonts parecida.
- **Logo nuevo (30/11): `assets/logo-pixie-eze.png`** — letras burbuja celestes "Pixie y Eze recargas" con diamante y bolsita (fondo transparente, 2048 px). Web: `public/logo-pixie-eze.webp` (900 px, hero/pie/entregado) y `public/logo-pixie-eze-sm.webp` (menú); favicon = el diamante del logo. Nombre en textos: **"Pixie y Eze Recargas"** (antes "Pixie Store"). El logo viejo `assets/logo-shop-pixie.png` queda solo como referencia.
- Referencias: mikasoff.store (logo en el header, estructura), gamefast.lat.

## Decisiones de diseño (Etapa 1)
- Fuentes actuales: **Modak** (títulos, placeholder de Simple Bubble) + **Nunito** (cuerpo). Ambas de Google Fonts.
- Imagen de producto: tile con gradiente radial Rock Blue → Venice Blue + gemas en Merino (más gemas = paquete más grande). No usar arte de Garena/Free Fire.
- Estados del pedido (textos del PDF): Pago en verificación → Pedido pendiente → Pedido entregado. Formato de pedido `AB790-803`.
- Mobile: carrito como bottom sheet + barra de carrito fija abajo. Desktop: drawer a la derecha.
- Especificación de motion (logo hero→header, aparición progresiva, reduced-motion) en el frame `00 · Sistema de diseño + motion` del .pen.
- Los datos de reseñas, precios y conteos de las pantallas son de ejemplo, no reales.
- **Inicio definitivo: frame `M1 · Inicio completo` (ex M1.1) y `D1.1` en desktop** (hero tarjeta póster con personaje recortado del logo + "PIXIE" en Modak, sobre burbujas animadas; base de la tarjeta también con burbujas; una sola navbar; ola que pasa a Reseñas en #D8DFD9 = Rock Blue 26% sobre Merino; luego Productos en lista). M1 y M1b quedan como exploraciones.
- Hero mobile: fondo animado con shader WebGL `assets/shaders/pixie-bubbles.glsl` (metaballs Rock Blue que se funden + 2 olas, la de abajo Venice Blue). En la Etapa 2 portarlo a un `<canvas>` WebGL detrás del hero (pausar fuera de pantalla y con `prefers-reduced-motion`). Título elegido por el usuario: "Los precios que buscás, con la mejor tienda". No poner "Pixie" gigante ni el logo redondo centrado con título abajo: el hero es un collage estilo sticker/scrapbook (título a la izquierda con subrayado a mano, logo como sticker cuadrado inclinado, stickers y destellos). Burbujas tipo jabón (brillo + borde tornasolado).
- Animaciones en el .pen con shaders: `float.glsl` (flotación del personaje y botones redondos), `shimmer.glsl` (brillo en botón principal), `pixie-bubbles.glsl` (fondo; `u_scale` 0.55 en pantallas de formularios). Specs para código en el tablero `00 · Sistema de diseño + motion`.
- Lienzo: fila 1 mobile (y=0), fila 2 desktop (y=2300), fila 3 exploraciones descartadas (y=4800).
- **Fondo actual: océano** (`assets/shaders/pixie-ocean.glsl`, reemplaza a las burbujas). Referencia del usuario: agua estilo ilustración vista desde arriba (cáusticas blancas + sombras azules). La profundidad baja con el scroll: superficie clara en el hero → burbujas y rayos en Reseñas → abismo con partículas en Productos/footer. Textos sobre agua clara llevan halo Merino; en agua profunda pasan a Merino. `pixie-bubbles.glsl` queda solo en las exploraciones.
- Contraste (WCAG): texto chico sobre agua clara en `#123F57` con halo Merino; placeholders/inactivos `#46728C` (5.2:1 sobre blanco); texto Merino solo sobre agua profunda (la transición del shader termina antes del título de Reseñas: padding superior extra en esa sección). Agradecimiento: logo normal completo (no el personaje recortado).
- Tarjeta póster: "PIXIE" y "shop" son RECORTES REALES del logo (`assets/hero/pixie-logo-v2.png`, `assets/hero/shop-logo-v2.png` y personaje `assets/hero/personaje-v2.png` (bordes suavizados + contorno blanco tipo sticker, script `design/presentacion/pptx-fuente/refine_cutout.py`)) con su brillo, relieve, diamante, bolsas y $; no recrearlos con tipografía.

## Feedback del cliente (29/11)
- Le gusta la propuesta. Cambiar **el inicio (hero)**, sumar **comisiones** del personaje cuando lleguen y agregar **medusas animadas**.
- Rediseño en **Stitch**: el usuario pega los prompts de `docs/stitch-prompts.md` (base + una pantalla por prompt). Medusas: ilustración en Stitch, animación real en código (Etapa 2).
- **Rediseño v2 (29/11): hero con "la Hechicera de Pixie"** — personaje original tipo villana marina (pedido del cliente: "medusa" estilo Disney), ilustración generada en Stitch y guardada en `assets/hero/hechicera.png`; sticker de cara `assets/hero/hechicera-sticker.png`. Hero = ventana en arco tipo gruta con la hechicera + logo real ("shop"/"PIXIE") encima + panel crema con título, chips y CTA. Frames `M1 v2 · Inicio completo (hechicera)` y `D1 v2 · Inicio completo (hechicera)`. La hechicera acompaña el flujo como sticker con globo de diálogo (pago, estado, entregado). Stitch genera pantallas buggeadas: usarlo solo para ilustraciones; las pantallas se arman en Pencil. Nunca poner sellos tipo "Oficial Garena".
- **Inicio v3 "cine" (elegido por el usuario):** la hechicera a pantalla completa como póster de película, velos degradados al azul abismo #0B3A55, logo completo chico en la navbar con pastilla translúcida, título Modak crema + bajada + botón crema "Comprar diamantes" + botón fantasma de pedido. Sin perlas, sin cáusticas, sin recortes del logo (se veía recargado/amateur). Resto de la página en agua profunda continua (shader depth 0.97–1). Frames `M1 v3 · Inicio cine (hechicera)` y `D1 v3 · Inicio cine (hechicera)`.

## Backend (`Backend/`) — integración JADH por etapas (plan: A base y pedidos ✔ · B cliente JADH lectura ✔ · C verificar ID ✔ · D recarga automática ✔ (con JADH simulado) · E primera recarga real: la hace el usuario · F cobro Chytapay simulado ✔ · G reseñas y arrepentimiento · H panel)
- Mismo stack y patrones que `../StarPage/Backend`: Node 22 + TypeScript + Express 5 + Prisma 7 (MySQL, adapter mariadb) + Vitest + pino. Archivos cortos (lint: máx. 80 líneas).
- Correr: `cd Backend && cp .env.example .env` (completar), `docker compose --env-file .env up -d` (MySQL 127.0.0.1:3312, phpMyAdmin :8092), `npx prisma migrate dev`, `npx prisma db seed`, `npm run dev` (API en :4100). El frontend (`npm run dev` o `vite preview`) manda `/api` al 4100 por proxy.
- Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npx prettier --check .`.
- Modelos (`prisma/schema/store.prisma`): `Package` (precio ARS + mapeo `jadhProductId/jadhPackageId`, provisorio 63: 314–319), `Order` (código `AB790-803`, estados PAGO/PENDIENTE/ENTREGADO/REVISION/DEMORADO/FALLIDO), `OrderLine`, `ProviderOrder` (una recarga por unidad, `externalOrderId` único = `AB790-803-1`; se guarda ANTES de llamar a JADH).
- API: `GET /api/packages`, `POST /api/orders` (precio lo calcula el servidor), `GET /api/orders/:code`, `GET /api/orders?playerId=`, `GET /api/health`. Vista pública del pedido SIN nombre ni teléfono (el código es corto). Pago de prueba `POST /api/dev/orders/:code/pay` (solo `PAYMENTS_MODE=mock` y fuera de producción). `FULFILLMENT_MODE=fake` entrega sola a los 5 s hasta la Etapa D. Seed con pedidos de muestra AB771-244, AB702-118, AB805-331 (revisión), AB806-412 (demorado).
- `JADH_MODE=mock` por defecto; `live` exige clave y `JADH_LIVE_CONFIRM=si`.
- **Cobro con Chytapay (Etapa F, solo simulado):** `CHYTAPAY_MODE=mock` (env.ts no deja arrancar con sandbox/live: falta conectar la cuenta de Ezequiel; reutilizar OAuth y cliente HTTP de StarPage cuando estén las credenciales). Al crear el pedido se crea su cobro (`payments/checkout.service.ts`, referenceId = código, `ORDER_PAY_MINUTES`=15, `expiresAt`). Avisos en `POST /api/webhooks/chytapay` (cuerpo crudo, firma HMAC `chy.signature.ts` copiada de StarPage, registro único por id y firma ANTES de procesar → un reenvío no paga dos veces; `livemode` tiene que coincidir). Pago total por el monto exacto → `markPaid` → recarga; parcial, otro monto o tarde → `REVISION`; `expired` → `VENCIDO`. Job `order-expiry` vence los impagos (+`ORDER_GRACE_MINUTES`). Simulador `POST /api/dev/chytapay/simulate {code, kind: total|partial|expired}` (cerrado por defecto fuera de mock/producción): firma un aviso real. Tablas `Payment` (solo "CUIL …1234") y `ChytapayWebhook`.
- Migraciones: `prisma migrate dev` no corre si pide confirmación (entorno no interactivo) y puede REINICIAR la base local; después correr `npx prisma generate` y `npx prisma db seed`.
- Cliente JADH en `src/integrations/jadh/` (patrón de StarPage): `jadh.http.ts` (X-API-Key, timeout, errores por código), `jadh.client.ts` (real), `jadh.mock.ts` + `jadh.mock-data.ts` (simulado con precios inventados; el final del ID elige el escenario: …000 inválido, …111 sin saldo, …202 lento, …777 revisión, …666 falla, resto al toque), `jadh.factory.ts`. `/verify-name` y la consulta de una orden lanzan `NOT_DOCUMENTED` en el cliente real hasta tener su documentación. Jobs: `jadh-catalog` (15 min, marca paquetes sin stock) y `jadh-balance` (1 min, alerta sin saldo). `npm run jadh:check` = chequeo real SOLO lectura (saldo + equivalencias; `--precios` muestra costos, no copiarlos al repo).
- Verificación del ID (`src/modules/players/`): `POST /api/players/verify` → `valid` (con nick) | `invalid` | `unavailable`. Caché (válidos 24 h, inválidos 1 h) y tope propio de 12 consultas/min hacia JADH (su límite es 15). `POST /api/orders` rechaza con `PLAYER_NOT_FOUND` si el ID es inválido y guarda el nick si es válido; `unavailable` (p. ej. `/verify-name` sin documentar en live) NO bloquea la compra: la recarga (Etapa D) vuelve a verificar. El carrito consulta sola al dejar de escribir y muestra "✓ Cuenta: Nick".
- Recarga automática (`src/modules/fulfillment/`, `FULFILLMENT_MODE=jadh`): al pagarse un pedido, `ensureUnits` crea una `ProviderOrder` por unidad del carrito (ANTES de llamar a JADH). `jadh-fulfillment.ts` (job cada 5 s + al pagar, sin superponerse): manda las QUEUED de a una (`unit-sender.ts`: verifica el ID antes, reclama la fila, `POST /recharge` con `external_order_id`), consulta las PROCESSING/REVIEW (`unit-poll.ts`, nunca reenvía) y recalcula el pedido (`order-sync.ts`). Reglas puras y testeadas en `unit-outcome.ts` (error al enviar: `invalid`→FAILED; red/servidor/respuesta rara→vuelve a la cola y se reenvía con la MISMA referencia; 402→espera 1 min; 429→Retry-After) y `order-sync-rules.ts` (todas COMPLETED→ENTREGADO; alguna REVIEW o >15 min→DEMORADO; terminó con alguna FAILED→FALLIDO + log para devolver). `jadh-budget.ts` mantiene 50 llamadas/min y 18 recargas/min. Si la verificación del ID no está disponible, la recarga ESPERA (nunca se recarga un ID sin verificar). **Pedidos de muestra (`isDemo`) nunca se recargan**, y el seed no los crea en producción.

## Etapa 2 · Frontend (`Frontend/`, React + Vite)
- Correr: `cd Frontend && npm install && npm run dev` (con el backend levantado). Paquetes, pedidos y seguimiento vienen de la API (`src/lib/api.js`); `catalog.js` solo es respaldo de paquetes y reseñas de ejemplo. El estado del pedido se consulta cada 3 s mientras está en curso.
- **"La medusa" = el ANIMAL (medusa/aguaviva), confirmado por Ezequiel el 30/11.** Nada de hechicera ni pulpo (todo eso se descartó y se borró). Medusas dibujadas en canvas (`src/components/jelly.js` → `drawJelly`): campana translúcida que late, borde ondulado, brazos con volados y tentáculos finos, en la paleta (crema/Rock Blue/Venice). `Jelly.jsx` = una medusa en su canvas (stickers del pago, estado, entregado y carrito vacío; el hero ahora lleva la comisión). `JellyField.jsx` = medusas que flotan detrás del contenido por toda la página (canvas fijo, ubicadas por `data-band`, las lejanas más chicas, borrosas y lentas).
- **Comisión del personaje (1/12):** original `assets/hero/comision.png` (con fondo), recorte sin fondo `assets/hero/comision-recorte.png` (rembg isnet-anime). Web: `public/personaje.webp` (sin fondo) en el hero y en Pedido entregado. En el agradecimiento va SIN marco ni fondo (al cliente no le gustó el recuadro con el fondo lila): flotando en el agua con brillo detrás y fundido arriba/abajo. Detrás lleva el "reflejo" del arte original recreado (`.art-echo`: copia grande del mismo recorte, corrida a la derecha, transparente y con trama de puntitos); el usuario pidió conservarlo. El mismo reflejo va también en el hero (`.hero-echo`). No tapar ni borrar la firma del artista.
- Inicio: todo centrado (referencia de estructura `assets/ref/referencia-ia-inicio.png`): el personaje arriba con rayos de luz, fundido abajo y el logo apoyado sobre el corte; título/bajada/botón debajo; medusas flotando alrededor; reseñas en una tarjeta de vidrio oscuro que rota; paquetes en pastillas crema (2 columnas en desktop).
- Scroll: `src/components/ScrollDissolve.jsx` — los elementos con `data-fx` se desvanecen (opacidad + blur + desplazamiento) al irse por arriba o por abajo y se deshacen en burbujas (canvas fijo); solo queda nítido lo que se está viendo. Desactivado con reduced-motion. No poner `data-fx` en el pie ni en el fondo marino (quedarían siempre borrosos al final).
- Debajo de los paquetes: "Cómo funciona" (3 pasos), ventajas, preguntas frecuentes (`<details>`), fondo marino y pie completo (columnas Tienda/Ayuda/Legal, aviso de no afiliación a Garena). Zona profunda con siluetas (`src/components/Wrecks.jsx`: barco hundido, ancla, cofre con diamantes, peces) con parallax suave; en mobile el barco va en el fondo marino para no quedar tapado.
- **Páginas de información (1/12, `src/pages/Info.jsx` + `Info.css`):** `/terminos`, `/privacidad` (Ley 25.326, con el texto obligatorio de la AAIP), `/devoluciones`, `/arrepentimiento` (botón de arrepentimiento, Res. 424/2020: formulario sin cuenta que devuelve un código de solicitud; hoy es demo sin backend) y `/ayuda` (cómo encontrar el ID, seguir pedido, preguntas frecuentes, contacto); 404 propia (ver Pantallas de error). Molde `InfoPage`: encabezado con medusa, índice "En esta página" (fijo al costado en desktop, plegado en mobile) y hoja crema de lectura. Datos del negocio en `src/data/business.js`: los que empiezan con `[` son PENDIENTES y se ven resaltados en amarillo (razón social, CUIT, domicilio, email, WhatsApp, horario y plazos); además hay un aviso de borrador "revisar con un abogado". Preguntas frecuentes compartidas en `src/data/faq.js` (el inicio muestra las 5 primeras). El enlace al botón de arrepentimiento va destacado en el pie.
- **Pantallas de error (1/12, `src/pages/Errors.jsx` + molde `components/ErrorScreen.jsx`):** medusa con un ícono que dice qué pasó, etiqueta, título, qué hacer, acciones y ayuda por WhatsApp. 404, pedido no encontrado, pago rechazado/cancelado/vencido (`/pago/:code/rechazado|cancelado|vencido`), pago en revisión manual y entrega demorada (estados `revision`/`demorado` del pedido, se ven en `/pedido/:code`), mantenimiento (`/mantenimiento`) y error del servidor (`/error`) para que los use el backend, error inesperado (`ErrorBoundary` en `App.jsx`, se reinicia al cambiar de página) y aviso de "Sin conexión" arriba (`NetworkToast`). Muestra de todas en `/errores` (y `/errores/romper` para probar la rota): **sacar antes de publicar**, igual que los accesos "Simular otro resultado" del pago. Pedidos de ejemplo `AB805-331` (en revisión) y `AB806-412` (demorado).
- **Rendimiento (PC):** nada de `shadowBlur` ni `ctx.filter` en los canvas (el brillo de las medusas es un degradado radial); las medusas lejanas van en un canvas aparte a media resolución con `filter: blur` por CSS; el agua WebGL tiene tope de ~700k píxeles y 30 fps en pantallas ≥900px; sin `backdrop-filter` en tarjetas que están sobre fondos animados. Todos los canvas recalculan tamaño y densidad al cambiar la ventana (pasar de PC a modo celular). El desvanecido de scroll mide desde el borde del elemento, no desde el centro.
- No grabar más videos/demos ni generar capturas para el repo salvo que el usuario lo pida (las capturas viejas, Stitch y la presentación se borraron el 30/11).
