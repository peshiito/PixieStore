# Demo de Pixie y Eze Recargas — guía para probar

Esta es una **demo**: todo es de prueba. **No se cobra nada y no se cargan diamantes de verdad.** Los pedidos, clientes, reseñas y números del panel son inventados.

Te pasamos dos links (la tienda y el panel) y el usuario del panel por separado.

## 1. La tienda (como un cliente)
1. Entrá al link de la **tienda** (mejor desde el celular, que es como compra la mayoría).
2. Elegí un paquete con el **+** y tocá **Ver carrito**.
3. Completá nombre, teléfono y un **ID de jugador inventado** (10 números). El final del ID cambia lo que pasa:
   | El ID termina en… | Qué pasa |
   |---|---|
   | cualquier otro número | se carga al toque ✅ |
   | `000` | ID que no existe: no deja comprar |
   | `202` | la carga tarda un poco |
   | `777` | la carga queda "demorada" y aparece en el panel |
   | `666` | la carga falla y aparece en el panel para reintentar |
4. Tocá **Pagar**. En la pantalla de pago, **"Ya pagué"** hace como si Chytapay aprobara el pago. Abajo podés probar también *pago parcial*, *vencido*, *rechazado* y *cancelado*.
5. Mirá cómo el pedido pasa de **Pago en verificación → Pendiente → Entregado**.
6. Dejá una **reseña**: con 4 o 5 estrellas se publica sola; con 1 a 3 va al panel para que la revises.
7. Probá **Seguir mi pedido** (con el código, ej. `AB123-456`, o con el ID de jugador) y el **botón de arrepentimiento** al pie de la página.

## 2. El panel (como dueño)
Entrá al link del **panel** con el usuario y la contraseña que te pasamos.
- **Inicio:** lo de hoy, lo que hay que atender y las ventas de la semana.
- **Sin entregar:** pedidos con problemas. Probá **Aprobar** el pago parcial, **Reintentar** la carga fallida o **Ya lo cargué**.
- **Pedidos:** buscar y filtrar; tocá uno para ver todo su recorrido.
- **Finanzas:** ganancia, ventas por día, más vendidos, a qué hora compran y el **Excel**. Arriba elegís **Todo · Tienda · Revendedores**.
- **Tienda:** poné la tienda en **mantenimiento** (mirá cómo cambia la tienda), el dólar y la comisión.
- **Paquetes:** cambiá un precio, pausá un paquete o **arrastralo** (o usá las flechas) para cambiar el orden, y fijate en la tienda.
- **Pedidos:** en el detalle de cada pedido podés dejar **notas del equipo** (el cliente nunca las ve).
- **Reseñas / Arrepentimientos:** publicar, ocultar y marcar resuelto.
- **Equipo:** sumar ayudantes y elegir qué puede hacer cada uno. En **Actividad** ves quién hizo qué.
- **Revendedores** (se despliega en el menú):
  - **Resumen y control:** cuánto saldo tienen cargado, si el saldo de JADH alcanza, quién vende más y avisos "para mirar".
  - **Cargas por Binance:** las cargas de saldo que no se acreditaron solas. Hay una de Lucho que pagó desde otra cuenta: acreditala (podés cambiar el monto) o rechazala con un motivo.
  - **Cuentas:** creá una cuenta (la contraseña temporal se ve una sola vez, con botón para mandarla por WhatsApp), cargale saldo, pausala o mirá sus movimientos.
  - **Productos y precios:** el precio de cada paquete para revendedores y la carga mínima.
  - **Pedidos:** solo las compras de revendedores, filtradas por cada uno.

Desde el celular el panel tiene la barra de abajo y el botón **Más**.

## 3. El portal de revendedores
En la tienda tocá **Soy revendedor** (arriba o en el pie). La demo trae tres revendedores inventados (`kevin.recargas`, `romi.store` y `lucho.gamer`) con la misma contraseña del panel.
1. Entrá y mirá el **saldo**, las **últimas compras** y los **movimientos**.
2. Tocá **Comprar**: poné un ID (sirven los mismos finales de arriba: `666` falla y te devuelve el saldo), elegí paquete y cantidad y confirmá.
3. Se abre el **agradecimiento** y sigue la carga en vivo hasta "Entregada". Desde ahí podés **repetir para otro ID**.
4. Tocá **Cargar saldo**: vas a ver el paso a paso de Binance (cuánto mandar en USDT, a qué Binance ID y dónde pegar el número). En la demo no hay Binance de verdad, así que una carga informada queda "buscando".
5. Volvé al panel y fijate cómo aparece la compra en **Revendedores → Pedidos** y en el saldo de la cuenta.

> Lo que cambies en la demo no afecta nada real. Cuando termines, la reiniciamos y queda como nueva.
