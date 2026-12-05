# Panel de Pixie y Eze — Prompts para Stitch

Para rediseñar el panel de administración (el proyecto `Panel/`, que se ve en http://localhost:5181/). El panel va a vivir en **su propio dominio** (el que regala DonWeb con el VPS), separado de la tienda (dominio de NIC.ar).

## Cómo usarlos
1. Proyecto nuevo en Stitch en modo **Web** (desktop). Pegá primero el **Prompt 0**, después una pantalla por prompt, en orden.
2. Para celular: proyecto aparte en modo **App**, pegá el **Prompt 0** + el **Prompt M0** y después los M1–M4.
3. Si una pantalla sale bien con detalles, usá los **prompts de ajuste** del final en vez de regenerarla.
4. Adjuntá como referencia el logo `Frontend/public/logo-pixie-eze.webp`.
5. Todos los números, nombres y códigos son **de ejemplo**: no pongas precios de costo reales ni datos de clientes.

Lo marcado **(nuevo)** todavía no existe en el panel: son propuestas para que Stitch lo diseñe y después decidimos si lo construimos.

---

## Prompt 0 — Estilo base (pegar primero)
```
Design the admin dashboard of "Pixie y Eze Recargas", an Argentine online store that sells Free Fire diamond top-ups. Customers buy without an account: they choose a diamond pack, paste their player ID, pay with Chytapay and the top-up is delivered automatically through a provider called JADH. The owner (Ezequiel) and a few helpers use this panel every day, mostly from the phone, sometimes from a laptop, to: see what needs attention, fix orders that were not delivered, check sales and profit, change prices and turn the store on/off.

Mode: a calm, precise operations tool (think Linear / Stripe dashboard), NOT a marketing page. No illustrations, no ocean, no jellyfish, no gradients, no glassmorphism. Brand appears only in the small logo and the accent color.

Colors (use only these):
- Background #F3F6F8 (cool blue-gray), surfaces/cards #FFFFFF with a 1px border #DCE4EA, no heavy shadows.
- Text #10283A, secondary text #5B7382, faint #8EA1AD.
- ONE accent: Venice Blue #16587B (primary buttons, active tab, links, chart data). Soft accent background #E6EFF5. Rock Blue #84B3CE only as secondary chart series.
- Color only means status: green = delivered / going up, amber = waiting / in review / delayed, red = failed / going down / store closed. Status always has icon + text, never color alone.

Typography: Nunito for UI (headings 700, body 400–600, base 14–15px). Monospace with tabular numbers for money, order codes (format "AB790-803"), player IDs and dates. Money in Argentine pesos: "$ 12.500" (dot for thousands). Small radius (8px cards, 6px inputs, pill only for status badges).

Layout desktop: left sidebar 232px with the logo on top and sections: Inicio, Sin entregar (with red counter badge), Pedidos, Finanzas, Tienda, Paquetes, Reseñas, Arrepentimientos, Equipo; at the bottom the logged user ("Ezequiel · Dueño") with "Tu cuenta" and "Salir". Content max width 1200px, 24px gutters, 4px spacing grid.

All UI text in Spanish from Argentina using "vos" (e.g. "Revisá", "Cargalo a mano"). Short labels, buttons that say exactly what they do. Accessible: WCAG AA contrast, visible focus rings, touch targets 44px+.
```

## Prompt 1 — Entrar (login)
```
Login screen for the admin panel. Background #F3F6F8. Centered white card 380px wide: small logo of "Pixie y Eze Recargas" on top, title "Panel", fields "Email" and "Contraseña" (with show/hide eye icon), primary full-width button "Entrar". Below, one muted line: "¿Olvidaste la contraseña? Pedísela al dueño."
Also show the error state under the button in red with icon: "Email o contraseña incorrectos." and a locked state: "Demasiados intentos. Probá de nuevo en 15 minutos."
Nothing else on the page: no sign-up, no marketing.
```

## Prompt 2 — Inicio (resumen del día)
```
"Inicio" screen, desktop, inside the sidebar layout (Inicio active). Header: "Hola, Ezequiel" and today's date "sábado 5 de diciembre".

1. Alerts stack at the top (only what needs action, each a full-width banner with icon, one sentence and one button):
   - red: "Tienda en mantenimiento automático: JADH no responde hace 4 min" · button "Ver Tienda"
   - amber: "3 pedidos sin entregar" · button "Atender"
   - amber: "El saldo de JADH alcanza para unas 8 recargas del paquete más vendido" · button "Ver saldo"
2. Row of 4 stat cards (number big in monospace, label small, comparison below with arrow):
   "Vendido hoy $ 84.300 ▲ 12 % que ayer" (green), "Pedidos hoy 27 ▼ 3 % que ayer" (red), "Ganancia hoy $ 9.840", "Sin entregar 3".
3. Two columns:
   - Left "Para atender": list of the latest orders that need a person, each row: order code (mono), status badge ("Pago en revisión" amber, "Demorado" amber, "Fallido" red), player ID "82•••123", amount, time "hace 6 min", chevron.
   - Right "Proveedor (JADH)": card with balance "US$ 142,50", status dot "Responde" (green) or "Caído" (red), last check "hace 1 min", and a small line "Cargas automáticas: Activas" with toggle state shown.
4. "Últimos pedidos" table (8 rows): código, hora, diamantes, total, estado (badges: Entregado green, Pagando, En proceso, Demorado, Fallido), link "Ver todos".
```

## Prompt 3 — Sin entregar
```
"Sin entregar" screen: orders that were paid but are not delivered yet, with WHY and the ONE action that fixes it. Header with counter "3 pedidos" and a small note "Se actualiza sola cada 15 segundos".

Each order is a card (not a table row), sorted oldest first:
- Top line: code "AB805-331" (mono), status badge, waiting time "hace 23 min" in amber when > 15 min.
- Reason in plain Spanish with icon, examples:
  · "Pagó de menos: llegaron $ 4.000 de $ 5.800" → buttons "Aprobar igual" / "Marcar reembolsado"
  · "JADH la tiene en revisión desde hace 18 min" → "Ver en detalle"
  · "La recarga falló en JADH" → "Reintentar recarga" / "Ya lo cargué" / "Marcar reembolsado"
  · "Cargas automáticas apagadas" → "Ya lo cargué"
- Info row: player ID "820000123" with copy button, nick "Pixi★Gamer" if known, "2 × 572 diamantes", total "$ 11.600".
- "Ya lo cargué" opens an inline mini-form: "¿Lo cargaste por tu cuenta?" with optional field "Lo que te costó (opcional) $" and a confirm button. Destructive/irreversible buttons ask a second tap: the button turns into "Tocá de nuevo para confirmar".

Empty state: big check icon, "Todo al día", "No hay pedidos esperando."
```

## Prompt 4 — Pedidos (historial)
```
"Pedidos" screen: full order history. Top bar: search field "Buscar por código, ID de jugador o nombre", status filter segmented control (Todos · Entregados · En curso · Revisión · Demorados · Fallidos · Vencidos), date range picker "Desde / Hasta", and a quiet button "Descargar Excel" (only owner) (nuevo).
Table with sticky header: Código (mono) · Fecha y hora · Cliente (name + phone small) · ID de jugador · Diamantes · Total · Estado (badge) · chevron. 20 rows, pagination "Mostrando 1–20 de 342" with prev/next.
Rows of demo orders show a small gray tag "Muestra".
Empty state for a search: "No encontramos pedidos con «AB999». Revisá el código o buscá por ID de jugador."
```

## Prompt 5 — Detalle del pedido
```
Order detail screen for "AB790-803". Breadcrumb "Pedidos / AB790-803". Header: code big in mono with copy button, status badge "Demorado" (amber), total "$ 11.600", created "5/12 21:14".

Two columns:
Left (main):
- "Qué pasó" card: one sentence + the action buttons that apply (Aprobar pago, Reintentar recarga, Ya lo cargué, Marcar reembolsado), each with two-tap confirmation.
- "Línea de tiempo": vertical timeline with time on the left: Pedido creado 21:14 → Pago recibido (Chytapay, $ 11.600) 21:16 → Recarga 1 de 2 entregada 21:16 → Recarga 2 de 2 en revisión de JADH 21:17 → (now) "Esperando a JADH hace 18 min". Each recharge shows its reference "AB790-803-2" in mono.
- "Recargas en JADH": small table per unit: referencia, paquete, estado, intentos.
Right (side):
- "Comprador": name, phone with WhatsApp button, player ID with copy, nick, "Ver otros pedidos de este ID".
- "Pago": method Chytapay, amount, "CUIL …1234", paid at.
- "Ganancia del pedido" (only visible for owner): venta, costo JADH, comisión, ganancia, margen %.
- "Reseña y arrepentimiento": stars if the customer left a review, or "Sin reseña".
- (nuevo) "Notas internas": textarea + list of notes with author and time.
```

## Prompt 6 — Finanzas: métricas
```
"Finanzas" screen, top part: sales metrics with charts. Period selector on top (segmented: Hoy · 7 días · 30 días · Este mes · Personalizado) and under it a muted line "Comparado con: 5 nov – 4 dic".

1. Four KPI cards, each: label, big number (mono), delta vs previous period with arrow and text (▲ +18 % green / ▼ −12 % red / "Nuevo" gray), and a tiny sparkline of the period in Venice Blue: Ganancia $ 312.400 · Vendido $ 2.480.000 · Pedidos 812 · Ticket promedio $ 3.054.
2. Big area chart "Cómo vienen las ventas": current period as Venice Blue area + line, previous period as a dashed gray line; small toggle Ganancia / Vendido / Pedidos; hover crosshair with tooltip "Mar 3/12 · $ 98.200 · ▲ 14 % vs mismo día anterior". Link under it: "Ver los números por día".
3. Two columns:
   - "Más vendidos": horizontal bars per pack (round diamond-chest photo, "572 diamantes", units "214", share "26 %", small arrow vs before).
   - "¿Cuándo compran?": 24 vertical bars by hour (Argentina time), the best hour highlighted with label "Tu mejor hora: 21 a 22 h".
4. Two columns:
   - "Clientes": split bar Nuevos 62 % / Volvieron a comprar 38 %, then "Mejores clientes" list (masked ID "82•••789", orders, total).
   - "Cómo terminaron los pedidos": split bar Entregados / En curso o demorados / Fallidos / Devueltos with "96 % entregados".
Green and red are used ONLY for up/down deltas. Every chart has a "Ver como tabla" link.
```

## Prompt 7 — Finanzas: precios, costos y stock
```
Lower part of "Finanzas" (owner only): "Precios, costos y stock".
Table per pack: Paquete (photo + "572 diamantes") · Precio de venta · Costo en JADH (US$ and ARS) · Comisión Chytapay · Ganancia · Margen % · Stock ("Alcanza para 34" or red badge "Sin stock") · warning icon when margin is under 10 % with tooltip "Margen bajo".
Above the table, a compact info line: "Dólar: $ 1.245 (USDT Binance P2P, automático) · actualizado hace 6 min".
Side card "Calculadora de margen": input "Margen que querés: 18 %", shows suggested price per pack with button "Usar" on each row.
Bottom: button "Descargar Excel del período".
All numbers are example values.
```

## Prompt 8 — Tienda (ajustes)
```
"Tienda" settings screen, single column of setting cards (each card: title, one-line explanation, control, "Guardar" only when changed):
1. "Mantenimiento": big toggle "Tienda en mantenimiento", textarea "Mensaje para los clientes" with preview, and status line "Abierta desde las 9:02".
2. "Cargas automáticas": toggle "Cargar los pedidos solos con JADH"; when off, amber note "Los pedidos pagos van a quedar en Sin entregar para que los cargues a mano".
3. "Si JADH o Chytapay no responden": number field "esperar 3 minutos y poner mantenimiento solo".
4. "Dólar": segmented Automático / Manual; automático shows current value and source; manual shows "A cuánto compraste $".
5. "Comisión de Chytapay": Porcentaje % + Monto fijo por cobro $.
6. "Aviso de stock bajo": "Avisarme cuando el saldo cubra menos de 10 recargas del más vendido".
7. (nuevo) "Avisos": toggles to get alerts by WhatsApp/email for: pedido sin entregar > 15 min, JADH caído, saldo bajo.
```

## Prompt 9 — Paquetes
```
"Paquetes" screen: list of the diamond packs the store sells, drag handle to reorder (nuevo).
Each row: diamond-chest photo, "572 diamantes", editable price field "$ 5.800", toggle "Más pedido" (star), status (Activo / Pausado / "Sin stock en JADH" gray), button "Pausar"/"Reactivar".
Top note: "Los cambios de precio se ven en la tienda al instante. Los pedidos ya creados mantienen su precio."
No cost prices on this screen.
```

## Prompt 10 — Reseñas
```
"Reseñas" screen with tabs: Para moderar (badge 2) · Publicadas · Ocultas.
Each review card: stars (1–5), text, customer nick and "compró 572 diamantes", order code, date, optional screenshot thumbnail (click to enlarge), and the reason it is held: "3 estrellas" or "Tenía un link". Buttons "Publicar" and "Ocultar".
Header shows "Promedio 4,8 · 57 reseñas publicadas".
Empty state: "No hay reseñas para moderar."
```

## Prompt 11 — Arrepentimientos
```
"Arrepentimientos" screen (legal "botón de arrepentimiento" requests). Tabs: Nuevos · Resueltos.
Each request: code "ARR-7K2Q9M" (mono), date, order code the customer typed (with link if it exists, or gray "No existe ese pedido"), name, contact, message. Deadline chip "Responder antes del 15/12" (amber when close). Button "Marcar resuelto" with optional note.
```

## Prompt 12 — Equipo y permisos
```
"Equipo" screen (only the owner sees it). List of people: name, email, role badge (Dueño / Ayudante), last login "hace 2 h", status Activo/Desactivado, buttons "Editar permisos" / "Desactivar".
Card "Sumar un ayudante": Nombre, Email, Contraseña inicial (min. 12 characters, with strength hint), and a permissions checklist, each with a one-line explanation:
- Ver pedidos
- Aprobar pagos en revisión, marcar reembolsos y reintentar recargas
- Moderar reseñas
- Atender pedidos de arrepentimiento
- Cambiar precios y pausar paquetes
- Ver el saldo del proveedor (JADH)
- Ver métricas de ventas (sin costos ni ganancias)
- Ver costos, ganancias, métricas y el Excel
- Mantenimiento, cargas automáticas, dólar y comisión
Button "Crear ayudante".
(nuevo) Tab "Actividad": audit log table — fecha, quién, qué hizo ("Aprobó el pago de AB805-331", "Cambió el precio de 572 diamantes de $ 5.600 a $ 5.800"), filter by person.
```

## Prompt 13 — Tu cuenta y estados generales
```
Screen "Tu cuenta": name, email, role, card "Cambiar contraseña" (actual, nueva min. 12, repetir), card (nuevo) "Sesiones abiertas" with device + last activity and "Cerrar las otras sesiones".

Plus a board with the panel's shared states, as small frames:
- Loading skeletons for a stat card and a table.
- "No tenés permiso para ver esta sección. Pedíselo al dueño." with lock icon.
- "Tu sesión venció. Entrá de nuevo." with button.
- Error: "No pudimos cargar los datos. Reintentar."
- Toast success "Guardado" and toast error.
- Two-tap confirmation button in both states.
```

---

## Celular

## Prompt M0 — Reglas mobile (pegar después del Prompt 0)
```
Now the same admin panel for a phone (390 × 844). No sidebar: a fixed bottom tab bar with 4 tabs and labels — Inicio, Sin entregar (red counter badge), Pedidos, Finanzas — plus a 5th "Más" that opens a bottom sheet with Tienda, Paquetes, Reseñas, Arrepentimientos, Equipo, Tu cuenta, Salir. Top bar: small logo left, page title, and a status dot for the store (green "Abierta" / red "Mantenimiento").
One column, cards full width, tables become stacked cards, primary actions within thumb reach, inputs 48px tall. Respect safe areas.
```

## Prompt M1 — Inicio (celular)
```
Mobile "Inicio": alerts stacked on top, then a 2×2 grid of stat cards (Vendido hoy with ▲ delta, Pedidos hoy, Ganancia hoy, Sin entregar), then "Para atender" list, then the JADH balance card. Bottom tab bar with Inicio active.
```

## Prompt M2 — Sin entregar (celular)
```
Mobile "Sin entregar": order cards with reason and action buttons full width ("Ya lo cargué", "Reintentar recarga"), player ID with a big copy button (Ezequiel copies it to load it manually in the game store). Counter in the tab badge.
```

## Prompt M3 — Detalle del pedido (celular)
```
Mobile order detail: header with code and status, sticky bottom action bar with the main action, then sections stacked: Qué pasó, Línea de tiempo, Comprador (WhatsApp button), Pago, Ganancia del pedido.
```

## Prompt M4 — Finanzas (celular)
```
Mobile "Finanzas": period chips scrolling horizontally, KPI cards 2×2 with deltas and sparklines, the area chart full width (tap to see the day), then Más vendidos, ¿Cuándo compran?, Clientes and Cómo terminaron, each one card. "Precios, costos y stock" as one card per pack.
```

---

## Prompts de ajuste
- `Use fewer colors: everything gray and Venice Blue; green/amber/red only on status badges and deltas.`
- `Make the numbers monospace with tabular figures and align money to the right in tables.`
- `Reduce visual noise: remove shadows, use 1px borders, more white space between sections, keep 4px grid.`
- `This is an operations tool, not a landing page: remove illustrations and decorative gradients.`
- `Make every status badge include an icon and a text label, not only color.`
- `Translate any English text to Spanish from Argentina using "vos".`
