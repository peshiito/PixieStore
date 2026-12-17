# Revendedores ("Pixie Revendedores") — concepto completo, sin implementar todavía

## Contexto
A Ezequiel le gustó la demo y pidió sumar **revendedores**: una parte de la misma tienda a la que se entra desde una opción. Las cuentas las crea **solo Ezequiel**, y ahí el revendedor compra diamantes a un precio propio para revenderlos, parecido a Kafy en StarPage.

Todavía no está decidido:
- **lo visual:** tiene que verse distinto de la tienda;
- **cómo recibe la plata Ezequiel:** Binance o Chytapay, en pesos o en USDT. Lo están hablando ahora.

Este documento junta **todo lo que implica tener revendedores**, para repasarlo, cerrar las decisiones y recién después dividir en etapas y armar planes.


---

## 1. La cuenta del revendedor
- Es una cuenta aparte: ni cliente de la tienda ni miembro del equipo. En la base es un modelo `Reseller` propio, igual que en Kafy.
- **Solo Ezequiel la crea**, desde el panel: usuario, nombre, WhatsApp y email.
  - La primera contraseña es temporal: lo primero que hace el revendedor es cambiarla.
  - Ezequiel puede **ponerle una contraseña nueva** cuando lo pida, y también pausar o reactivar la cuenta. Pausada, el revendedor no entra y se le cierran las sesiones.
- **"Olvidé mi contraseña" por email:**
  - el revendedor pide un link y le llega un correo de un solo uso, que vence en 30 minutos;
  - la respuesta es siempre la misma, exista o no el email, así nadie puede averiguar qué cuentas hay.
  - **Hoy Pixie no manda emails.** Hay que sumar un servicio de envío con plan gratis (SMTP del dominio o similar). Ver D10.
- **Seguridad, igual que Kafy y el panel:**
  - cookie propia HttpOnly + SameSite=Strict, con anti-CSRF propio;
  - en la base se guarda solo el hash del token;
  - argon2 y el mismo error para todo;
  - bloqueo por cuenta y por IP.

## 2. Entrada desde la tienda y lo visual
- Una opción **"Revendedores"** en la tienda lleva a `/revendedores`. Ahí está:
  - qué es y cómo pedir una cuenta (WhatsApp a Ezequiel con un mensaje armado);
  - las condiciones;
  - el login.
- **Ya adentro, "Pixie Revendedores" tiene que sentirse otro lugar.** La identidad (Merino, Rock Blue, Venice, Modak y el logo) es fija, así que el cambio pasa por **cómo se usan esos colores, la densidad y el tono**, no por una paleta nueva.

**Opciones para proponerle a Ezequiel** (después se dibujan en Pencil o Stitch, una pantalla de muestra por opción):

| Opción | Idea | Cómo se ve | Para quién |
|---|---|---|---|
| **A. "Mar de noche"** | El mismo océano, pero de noche y en lo profundo. | Fondo Venice y azul abismo fijo, tarjetas oscuras con texto crema, medusas apenas visibles, números grandes en Modak para el saldo. | Se siente "la zona VIP" y es la más fácil de distinguir de la tienda. |
| **B. "Mostrador mayorista"** | Una herramienta rápida, como el panel. | Fondo claro gris azulado, sin animaciones de agua, lista densa de paquetes con precio de revendedor y botón "Cargar", logo chico y un sello "Revendedores". | Para quien carga 30 veces por día: prioriza la velocidad. |
| **C. "Muelle / carnet"** | Un punto medio con identidad propia. | Fondo Merino liso, cabecera Venice con un "carnet de revendedor" (nombre, saldo y nivel), tarjetas blancas y detalles en Rock Blue, animaciones mínimas. | Mantiene la calidez de la marca y es claramente otro espacio. |

- **Recomendación: A o C para la marca. B si los revendedores van a comprar muchísimo y desde el celular.**
- En las tres opciones hay una **cinta o sello "Revendedores"** siempre visible, y los precios del público no aparecen nunca.
- **D9:** qué opción elige Ezequiel.

## 3. Precios de revendedor
- **Lista propia por paquete**, distinta de la tienda. Ejemplo: 110 diamantes a $2000 en la tienda y a $1000 para el revendedor.
- Ezequiel la edita en el panel. Al lado de cada paquete ve:
  - el costo (JADH × dólar);
  - el **precio de revendedor;**
  - la **ganancia por unidad y el margen,** con un aviso si queda por debajo del costo o con poco margen.
- La lista es la misma para todos los revendedores. Más adelante, si hace falta, se pueden sumar niveles.
- Cada pedido guarda el precio, el costo y el dólar de ese momento (como hoy con `costUsd` y `usdRate`). Así la ganancia vieja no cambia si después cambian los precios.
- La tienda pública nunca ve estos precios, y el revendedor nunca ve el costo.

## 4. Saldo del revendedor (billetera)
Ezequiel no puede tener dos métodos de cobro, uno para cada lado. Por eso **los revendedores pagan con saldo dentro de Pixie Revendedores**, y ese saldo se carga con **el mismo método que use la tienda:**
- si Ezequiel elige **Chytapay**, la carga de saldo se cobra con Chytapay, igual que un pedido de la tienda;
- si elige **Binance**, el revendedor informa el número de operación y se acredita cuando aparece en la cuenta de Ezequiel, como en Kafy;
- **siempre existe la carga a mano:** Ezequiel suma saldo desde el panel por una transferencia que vio él, con motivo obligatorio y registro en la auditoría.

**Regla clave: el saldo se acredita SOLO cuando se certificó que el pago llegó.** Un pago parcial, vencido o de otro monto queda "en revisión" para Ezequiel, con el mismo criterio que hoy usan los pedidos de la tienda.

Cómo funciona por dentro (copiado de `StarPage/…/kafy/wallet/`):
- cada cambio deja un **movimiento** (carga, compra, devolución o ajuste) con referencia única. Nada se anota dos veces y nada se borra;
- la compra se hace en **una sola transacción:** verifica el saldo, crea el pedido pagado y descuenta. Si algo falla, no queda nada a medias;
- si la recarga falla, se le **devuelve el saldo automáticamente**, con un barrido cada 5 minutos por si el servidor se cortó justo en ese momento;
- **control diario:** el saldo de cada cuenta tiene que ser igual a la suma de sus movimientos. Si no cuadra, aviso urgente.

Decisiones:
- **D3:** el método de cobro (Chytapay o Binance). **D4:** la moneda (pesos o USDT). Las dos salen de la charla de hoy.
- **D5:** si hay carga mínima y quién paga la comisión de las cargas.
- **D11:** qué pasa con el saldo si se pausa una cuenta, y si se puede retirar. Va en las condiciones.

## 5. Saldo de revendedores vs. saldo de JADH (stock)
**El problema:** un revendedor puede cargar $120 de saldo en Pixie cuando Pixie solo tiene $60 de saldo en JADH.

**Cómo lo resolvemos:**
1. **La carga de saldo se acepta igual,** porque es plata que ya entró. Es una deuda de Pixie con el revendedor, no stock.
2. **Para comprar manda el stock real,** como en la tienda:
   - cada paquete muestra **"Sin stock"** si el saldo libre de JADH no alcanza (`stock.calc.ts`, el mismo de hoy);
   - el saldo libre es el saldo de JADH menos las recargas pagas que todavía no se mandaron. Se comparte con la tienda: un revendedor no puede comprar lo que ya compró un cliente;
   - la cantidad máxima de cada paquete es la que alcance. Ejemplo: si con el saldo libre alcanza para 60, puede comprar hasta 60;
   - **nunca se muestra el número de stock ni el saldo de JADH:** solo "Sin stock" o "Podés comprar hasta N" cuando lo pide. **D12:** si se muestra ese "hasta N" o solo "Sin stock", porque mostrar el número expone el stock.
3. **Aviso de cobertura a Ezequiel** (`kafy-coverage.ts`): si la suma de los saldos de los revendedores supera lo que alcanza el saldo de JADH, le avisa en el Inicio del panel ("Los revendedores tienen $X cargados y JADH alcanza para $Y: cargá saldo en JADH").
4. **Opcional (D13):** un interruptor "No aceptar cargas de saldo si no hay cobertura", para no recibir plata que no puede convertir en diamantes.
5. El saldo de JADH es UNO solo para la tienda y los revendedores. **D8:** si los pedidos de revendedores van antes, igual o después en la cola de recargas.

## 6. Compra del revendedor
- Elige el paquete y la cantidad y pone el ID del jugador. Se verifica antes de pagar (`players/verify`, con un tope más alto que el público).
  - **Si el ID es inválido, no deja pagar.**
  - **Ojo, una limitación real:** JADH hoy tiene **apagada** la verificación de Free Fire (`verificacion_no_disponible`). Entonces el sistema no siempre puede saber si un ID está mal escrito. Por eso:
    - el revendedor tiene que tildar "Revisé el ID: …" (como en la tienda);
    - siguen activos los frenos de `failure-guard.ts` (JADH pausa la cuenta con 10 IDs inválidos);
    - si JADH lo rechaza, el pedido se marca FALLIDO y **se devuelve el saldo automáticamente**.
- Usa el **mismo motor de recarga JADH** de hoy (`fulfillment/`), con un canal nuevo en el pedido: TIENDA o REVENDEDOR. Así el panel separa todo.
- **D7:** si hay compras en lote (pegar varios IDs). Si sí, con un tope, por el riesgo de IDs inválidos.

**Pantallas del revendedor:**
- bienvenida y login (cambiar contraseña la primera vez, "olvidé mi contraseña");
- **Inicio** con el saldo;
- **Comprar;**
- **Mis pedidos** (estado en vivo y motivo si falló);
- **Movimientos;**
- **Cargar saldo;**
- **Mi cuenta;**
- **Mantenimiento,** que respeta el de la tienda.

## 7. Panel de Ezequiel: control de revendedores
**Revendedores:**
- lista con saldo, compras del mes, última compra y estado;
- crear, editar, pausar, poner contraseña nueva, nota interna y ajustar saldo a mano.

**Ranking:**
- **qué revendedor vende más**, por período: unidades, monto y ganancia que le dejó a Ezequiel;
- **lo más vendido por revendedores** y la **ganancia por producto** en el canal revendedor.

**Detalle de cada compra:**
- revendedor, paquete, cantidad, precio pagado, costo, ganancia y fecha;
- **el ID del jugador y el nick, siempre visibles.**

**Pedidos con problemas (sin resolver):** cada uno muestra el **motivo exacto** y qué hacer. Es una extensión de `why-pending.ts`:

| Motivo | Qué pasó | Qué puede hacer Ezequiel |
|---|---|---|
| Pago no certificado | La carga de saldo no apareció, llegó otro monto o llegó tarde. | Acreditar a mano o descartar. |
| ID inválido | JADH rechazó el ID. | El saldo ya se devolvió solo; queda informado. |
| ID no verificable cargado | JADH no podía verificar y la recarga se intentó igual. | Ver el resultado y contactar al revendedor. |
| JADH sin saldo | No había saldo en JADH al mandarla. | Cargar saldo en JADH; la recarga sigue sola. |
| JADH caído o lento | Error de red o del proveedor. | Reintenta sola con la misma referencia; si no, "Reintentar". |
| En revisión de JADH (demorado) | JADH la tiene en revisión más de 15 minutos. | Esperar o consultar a JADH. |
| Freno de seguridad | Pausada por muchas fallidas seguidas. | Revisar los IDs y liberar. |
| Carga manual pendiente | Las entregas están en modo manual. | "Ya lo cargué". |
| Devolución pendiente | Falló y todavía no se devolvió el saldo. | El barrido lo arregla; si no, "Devolver saldo". |

Cada pedido tiene una línea de tiempo: pagado con saldo → enviado a JADH → respuesta → entregado, fallido o devuelto.

**Avisos de abuso** (`kafy-abuse.ts`). No prohíben nada, solo dejan a la vista:
- **un revendedor que manda casi todo a un mismo ID** (por ejemplo: "82% de sus recargas van al ID 123…789"). Puede ser alguien que se hizo revendedor para cargarse barato a su propia cuenta;
- **IDs que también compran en la tienda pública** a precio normal;
- muchos IDs inválidos seguidos.

**Finanzas:**
- ventas y ganancia separadas por canal (tienda o revendedores);
- **saldo total cargado por revendedores** (plata que ya entró y todavía no se gastó);
- cobertura contra el saldo de JADH;
- el Excel con el canal.

**Permisos nuevos** (ningún ayudante los tiene por defecto): `resellers.view`, `resellers.manage` y `resellers.balance`.

## 8. Temas de negocio para charlar con Ezequiel
- **D3 / D4:** cómo recibe la plata (Chytapay o Binance) y en qué moneda. Es el mismo método para la tienda y para los revendedores.
- **D11:** las condiciones para revendedores. ¿El saldo vence? ¿Se puede retirar? ¿Qué pasa al pausar? ¿Hay devoluciones? Van en `/revendedores` de la tienda.
- Requisitos para ser revendedor: compra mínima o volumen.
- Facturación de las ventas a revendedores.
- Soporte: un WhatsApp aparte o el mismo.
- **D10:** el email desde el que salen los "olvidé mi contraseña" (`no-responder@…` del dominio).

## 9. Qué se reutiliza
**De Pixie:**
- `admins/` (auth, permisos y auditoría);
- `fulfillment/` (motor JADH, frenos y `why-pending`);
- `players/verify`;
- `finance/` (dólar, costo, ganancia y Excel);
- `stock.calc.ts` y `stock-state.ts`;
- `settings` (mantenimiento);
- `payments/` (Chytapay para las cargas de saldo).

**De StarPage:**
- `kafy/accounts/` (sesión, login y bloqueo);
- `kafy/wallet/` (movimientos, ajuste y control diario);
- `kafy/orders/` (compra en una transacción, devolución y barrido);
- `kafy/insights/` (abuso, cobertura y ganancias);
- `kafy/topups/`, solo si es Binance.

## 10. Borrador de etapas (se ajusta con las decisiones)
- **R0:** este concepto repasado con Ezequiel, con las decisiones cerradas.
- **R1:** diseño de las opciones A, B y C (una pantalla de muestra cada una), elige Ezequiel, y diseño completo de la elegida más las pantallas del panel.
- **R2:** backend de cuentas: sesión, login, cambio de contraseña, olvidé mi contraseña por email y administración desde el panel.
- **R3:** billetera: movimientos, ajuste a mano y control diario.
- **R4:** precios de revendedor y compra con saldo: stock compartido, verificación, motor JADH simulado y devolución automática.
- **R5:** carga de saldo (Chytapay simulado o Binance), acreditada solo con el pago certificado, más el aviso de cobertura.
- **R6:** el frontend de Pixie Revendedores.
- **R7:** el panel: Revendedores, ranking, pedidos con problemas y motivo, abuso y Finanzas por canal.
- **R8:** la demo con revendedores inventados y la guía actualizada.

Todo se hace con JADH simulado y Chytapay en mock: **nunca se gasta saldo real.**

## Decisiones (repaso del 8/12)

**Ya decididas:**
- **Entrada:** dentro de la tienda, con la opción "Revendedores". Las cuentas las crea solo Ezequiel.
- **Precios:** lista propia por paquete, la misma para todos los revendedores.
- **Saldo:** dentro de la página, acreditado solo cuando se confirma el pago. El ID del jugador siempre visible en el panel.
- **D4, moneda:** pesos. Saldo y precios en ARS, mostrando al lado cuánto es en USDT al dólar del día (`finance/usd-rate.ts`).
- **D5, mínimo y comisión:**
  - carga mínima fija, que Ezequiel cambia desde el panel (por ejemplo $10.000);
  - **la comisión de cada carga la paga Ezequiel:** el revendedor carga $10.000 y recibe $10.000 de saldo, y la comisión se descuenta de la ganancia en Finanzas.
- **D7, compras en lote:** no. De a un ID por compra, con cantidad.
- **D8, cola de recargas:** todos por orden de pago, sea tienda o revendedor.
- **D9, estilo visual:** **A. "Mar de noche".** Océano oscuro y profundo, tarjetas oscuras con texto crema, el saldo grande en Modak y las medusas apenas visibles.
- **D11, saldo al pausar o dar de baja una cuenta:** lo decide Ezequiel caso por caso desde el panel. Puede **devolverlo** (queda un movimiento de retiro, `WITHDRAWAL`, con motivo) o **dejarlo congelado** hasta que la cuenta se reactive.
- **D12, sin stock:** se muestra solo "Sin stock", sin revelar cantidades. Si pide de más, le dice que esa cantidad no está disponible.
- **D13, cargas sin cobertura:** se aceptan igual y a Ezequiel le llega un aviso para cargar saldo en JADH.

**Todavía abiertas:**
- **D3, método de cobro (DECIDIDO 17/12):** los revendedores cargan por Binance (USDT, al dólar del panel congelado al informar; lo raro lo revisa Ezequiel); la tienda sigue con Chytapay. Antes: Chytapay, Binance o los dos. Mientras tanto se puede avanzar con todo lo demás, más la carga a mano de Ezequiel.
- **D10:** el email desde el que salen los avisos de "olvidé mi contraseña".
- **Del negocio:** requisitos para ser revendedor, facturación y soporte (si hay un WhatsApp aparte).
