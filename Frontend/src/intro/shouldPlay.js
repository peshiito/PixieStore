// La intro sale solo cuando la página se carga de verdad (abrirla, un link, recargar) y entrando
// por el inicio. Moverse dentro de la tienda no recarga la app, así que no vuelve a salir; volver
// con "atrás"/"adelante" tampoco. Un pedido, la vuelta del pago o /revendedores nunca la muestran.
export function shouldPlayIntro() {
  if (typeof window === "undefined" || window.location.pathname !== "/") return false;
  const nav = performance.getEntriesByType?.("navigation")[0];
  return nav?.type !== "back_forward";
}
