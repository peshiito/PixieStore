# Pixie Store — Prompts para Stitch (rediseño, feedback del cliente 29/11)

Feedback de Ezequiel: le gusta la idea general. Cambiar **el inicio (hero)**, sumar **las comisiones** del personaje cuando las tenga, y agregar **medusas animadas** o algo de ese estilo.

## Cómo usarlos
1. Creá un proyecto nuevo en Stitch en modo **App (mobile)**.
2. Pegá primero el **Prompt 0** (estilo base). Después cada pantalla, **una por prompt**, en orden.
3. Si una pantalla sale bien pero con detalles, usá los **prompts de ajuste** del final en lugar de regenerarla.
4. Para desktop, al final, usá el prompt D1 en un proyecto **Web**.
5. Adjuntá como imagen de referencia el logo (`assets/logo-shop-pixie.png`) y, si Stitch lo permite, una captura de `design/exports/m1-inicio-completo.png`.

Las medusas en Stitch salen como ilustración quieta; la animación real (flotar, latir, brillar) la hacemos en código en la Etapa 2.

---

## Prompt 0 — Estilo base (pegar primero)
```
Design a mobile-first online store called "Pixie Store" that sells Free Fire diamond top-ups. Customers buy without creating an account: they pick a diamond pack, paste their player ID, pay with Chytapay and the top-up arrives automatically.

Visual world: a playful, cute underwater world seen through clear illustrated water. Flat cartoon illustration style, NOT realistic, NOT 3D renders. Background is stylized pool/ocean water seen from above: light blue cells with organic white light lines (water caustics) and soft blue offset shadows. Glowing translucent jellyfish float in the water as the signature motif.

Color palette (use ONLY these, plus white and tints of them):
- Merino #F5EEDD (cream, main light surface)
- Rock Blue #84B3CE (water, accents, secondary surfaces)
- Venice Blue #16587B (text, primary buttons)
- Deep ink #123F57 for small body text, abyss #0B3A55 for the deepest areas.
The brand logo is colorful (yellow, red, green jelly letters "shop PIXIE"); keep it as is, it is the only place with those colors.

Typography: chunky bubble display font for titles (similar to "Modak" or "Simple Bubble"), rounded friendly sans for body (Nunito). Big rounded corners (20–32px), pill buttons, soft colored shadows, sticker-like elements with thick white outlines. All UI text in Spanish (Argentina, "vos"). Text must have strong contrast (WCAG AA). Thumb-friendly: buttons at least 48px tall, primary actions in the lower half of the screen.
```

## Prompt 1A — Inicio / hero (opción "medusas")
```
Mobile home screen, hero section, for Pixie Store.

Top: a simple floating navbar pill with three tabs "Inicio" (active, filled Venice Blue), "Productos", "Pedidos", and a round cart button with a small badge "2" on the right.

Hero: we are just under the water surface. The background is illustrated clear water with white caustic light lines. Three or four cute translucent jellyfish float at different depths: domed bells in light Rock Blue with a soft inner glow, white highlight on top, long wavy ribbon tentacles in Merino and Rock Blue. One big jellyfish behind the title, two small ones near the edges, partially cropped by the screen.

In the center, a large rounded "sticker card" with a thick white border, slightly tilted (-4°), showing the brand character illustration (placeholder: a cute anime girl with golden horns and blonde hair; mark it "Comisión del personaje — próximamente"). Overlapping the bottom of the card, the logo lettering "shop PIXIE" in its original colorful jelly style.

Below: title in bubble font, Venice Blue, left aligned: "Los precios que buscás, con la mejor tienda". Short subtitle: "Pegá tu ID, pagá y la recarga entra sola. Sin crear cuenta."
Then a horizontal row of quick diamond pack chips (diamond icon + number + price): "110 · $ 1.200", "572 · $ 5.800" (highlighted, filled Venice Blue, tag "Más pedido"), "341 · $ 3.500", "1.166 · $ 11.500".
Primary button full width: "Comprar diamantes →" (Venice Blue, cream text) and a square outline button with a package-search icon for "Seguir mi pedido".
Small bubbles rising between elements. Keep it airy, magical and readable; text sits on solid or frosted cream panels, never directly on busy water.
```

## Prompt 1B — Inicio / hero (alternativa "acuario")
```
Alternative mobile home hero for Pixie Store. Concept: looking into a round aquarium window.

A big circular porthole frame (thick cream ring with a soft Venice Blue inner shadow) takes the top half of the screen. Inside the porthole: illustrated deep-blue water with glowing jellyfish drifting upward and the brand character floating among them (placeholder illustration labeled "Comisión — próximamente"). Tiny white bubbles and light rays.

The logo lettering "shop PIXIE" (colorful jelly letters with white outline) sits on the bottom edge of the porthole like a sticker.

Below the porthole, on a cream panel: bubble-font title "Los precios que buscás, con la mejor tienda", one line of subtitle, a row of three quick diamond chips (110, 572 highlighted as "Más pedido", 1.166) and a full-width primary button "Comprar diamantes →" plus a secondary link "Seguir mi pedido".
Same palette and navbar as the design system. All text in Spanish.
```

## Prompt 2 — Inicio: reseñas + paquetes (lo que sigue al hero)
```
Continue the Pixie Store mobile home page below the hero. As the user scrolls we go deeper into the ocean: the water background becomes darker (Rock Blue to Venice Blue to deep #0B3A55), caustic lines fade, light rays and rising bubbles appear, and a few small glowing jellyfish drift in the dark water.

Section "Lo que dicen" (title in cream bubble font on dark water) with rating "4,9 ★ · 312 reseñas": a horizontal carousel of white review cards with gold stars, short Spanish text, customer first name and the pack they bought; one card includes a small screenshot thumbnail. Pagination dots.

Section "Elegí tu paquete" (cream title) with a vertical price list of white rounded rows: a small stack of diamond icons (more diamonds for bigger packs), the amount in bubble font (110, 341, 572, 1.166, 2.398, 6.160) with the word "diamantes", the price in pesos and a "+" add button. The 572 row is highlighted (Venice Blue fill, cream border, tag "Más pedido").
Footer note: "Se acredita en 1–3 minutos después del pago."
Sticky bottom cart bar: "2 paquetes · $ 7.000" and a cream pill button "Ver carrito →".
```

## Prompt 3 — Carrito y datos (bottom sheet)
```
Pixie Store mobile cart as a bottom sheet over the dimmed underwater home. Cream sheet with large rounded top corners and a grabber.
Title "Tu carrito" (bubble font) and a close button. Two item rows (diamond tile, "572 diamantes $ 5.800", quantity stepper; "110 diamantes $ 1.200").
Section "¿A quién se lo cargamos?" with subtitle "No hace falta crear cuenta." Inputs with labels and icons: "Nombre", "Teléfono (WhatsApp)", "ID de jugador" (with a small help link "¿Dónde lo veo?"). A checked checkbox "Recordar mis datos — La próxima compra es en un toque."
Total row "$ 7.000" in bubble font. Full-width primary button with lock icon "Pagar $ 7.000" and small text "Pago seguro con Chytapay".
```

## Prompt 4 — Pago
```
Pixie Store mobile payment waiting screen. Calm clear-water background with one jellyfish gently glowing behind the content.
A circular progress ring with a lock icon, bubble-font title "Te llevamos a Chytapay", text "Pagá $ 7.000 desde tu banco o billetera. Cuando se confirme, volvés acá solo.", an order chip "Pedido AB790-803", an outline button "Abrir Chytapay de nuevo" and small text "No cierres esta pestaña hasta terminar."
```

## Prompt 5 — Estado del pedido
```
Pixie Store mobile order status screen. Title "Estado de tu compra", subtitle "Pedido AB790-803" with a small "Copiar" pill.
White card with a vertical timeline of three steps:
1. "Pago en verificación" — done (filled Venice Blue check), "Verificado por Chytapay · 14:32".
2. "Pedido pendiente" — in progress (Rock Blue glowing dot, like a small jellyfish pulse), "Estamos cargando tus diamantes en tu ID de jugador." and a live pill "En curso · suele tardar 1–3 min".
3. "Pedido entregado" — upcoming (outlined), "Te avisamos por WhatsApp."
Below, a soft panel with order details (Paquetes, ID de jugador, Total) and a link "¿Algún problema? Escribinos por WhatsApp".
```

## Prompt 6 — Seguir pedido
```
Pixie Store mobile "Seguí tu pedido" screen. Short explanation text. A segmented control "N° de pedido / ID de jugador" (second selected), a search input with gamepad icon showing "1234567890" and a square search button.
Label "3 pedidos para este ID" and a list of white rows: order code, pack and date, status pill ("Pendiente" filled Venice Blue, "Entregado" light) and a chevron.
```

## Prompt 7 — Pedido entregado (con comisión)
```
Pixie Store mobile "order delivered" celebration screen. Top: a large rounded artwork frame with thick white border showing the commissioned character illustration (placeholder labeled "Comisión del personaje — próximamente"), surrounded by a few happy glowing jellyfish and bubbles, with a small badge "Pedido entregado".
Bubble-font title "¡Gracias por confiar en Pixie!", text "Tus 682 diamantes ya están en la cuenta 1234567890…".
White card "¿Cómo fue tu compra?" with five big empty stars and a primary button "Dejar mi reseña". Link "Volver a la tienda".
```

## Prompt 8 — Dejar reseña
```
Pixie Store mobile review form. Title "Tu reseña", meta "Pedido AB790-803 · 682 diamantes". Five big stars (four selected, gold) with label "¡Muy bien!". A textarea with sample text, an upload area "Agregar captura (opcional) — Mostrá tus diamantes en el juego", a full-width button "Publicar reseña" and a small note "Las reseñas de 4 y 5 estrellas se publican al instante. Si algo salió mal, nos llega a nosotros primero para ayudarte."
```

## Prompt D1 — Inicio desktop (proyecto Web)
```
Desktop (1440px) version of the Pixie Store home page with the same design system. Hero: left column with bubble-font title "Los precios que buscás, con la mejor tienda", subtitle, primary button "Comprar diamantes", secondary "Seguir mi pedido" and quick diamond chips. Right column: the tilted sticker card with the commissioned character and the colorful "shop PIXIE" lettering. Illustrated water with caustics and several glowing jellyfish at different sizes and depths across the whole hero.
Scrolling down the water gets deeper (Venice Blue to abyss): "Lo que dicen" with 5 review cards in a staggered 3+2 layout, then "Elegí tu paquete" as a two-column price list, and a Venice Blue footer "Pixie Store · Pagos con Chytapay · Soporte por WhatsApp".
```

---

## Prompts de ajuste (usar sobre una pantalla ya generada)
- **Medusas más lindas:** `Make the jellyfish cuter and more magical: rounder translucent bells with a soft inner glow and a white shine, long flowing ribbon tentacles, slightly different sizes, no faces.`
- **Menos ruido de fondo:** `Reduce the water caustic pattern behind text; place all text on solid or frosted cream panels so it reads clearly.`
- **Más contraste:** `Increase text contrast: body text #123F57 on light backgrounds, cream #F5EEDD only on dark water. Keep WCAG AA.`
- **Volver a la paleta:** `Use only the Pixie palette (#F5EEDD, #84B3CE, #16587B, #123F57, #0B3A55) plus white; the only multicolor element is the logo.`
- **Más espacio para el pulgar:** `Make buttons at least 52px tall and move the primary action to the lower half of the screen.`

## Pendiente del cliente
- **Comisiones** del personaje (ilustraciones encargadas): reemplazan los placeholders del hero (1A/1B/D1) y del agradecimiento (7).
- Logo final (solo letras).
