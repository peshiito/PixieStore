import { Suspense, lazy, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import OceanCanvas from "./components/OceanCanvas";
import { CartBar, CartNotice, CartSheet } from "./components/Cart";
import Home from "./pages/Home";
import { Delivered, Pay, Review, Status, Track } from "./pages/Flow";
import { Help, Privacy, Refunds, Terms, Withdrawal } from "./pages/Info";
import { useStoreStatus } from "./lib/storeStatus";
import { Crash, ErrorBoundary, ErrorGallery, Maintenance, NetworkToast, NotFound, PayProblem, ServerError } from "./pages/Errors";

// El panel se carga aparte: no le suma peso a la tienda.
const AdminApp = lazy(() => import("./admin/AdminApp"));

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return;
    }
    // enlaces con # a otra página (p. ej. /ayuda#id): esperar a que se dibuje y bajar a esa sección
    const id = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }), 60);
    return () => clearTimeout(id);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const { pathname } = useLocation();
  const maintenance = useStoreStatus();
  if (pathname === "/panel" || pathname.startsWith("/panel/"))
    return (
      <Suspense fallback={null}>
        <Routes>
          <Route path="/panel/*" element={<AdminApp />} />
        </Routes>
      </Suspense>
    );
  return (
    <>
      <OceanCanvas />
      <a className="sr-only" href="#paquetes">
        Ir a los paquetes
      </a>
      <Navbar />
      <ScrollTop />
      <NetworkToast />
      <ErrorBoundary key={pathname}>
      <Routes>
        <Route path="/" element={maintenance.on ? <Maintenance message={maintenance.message} /> : <Home />} />
        <Route path="/pago/:code" element={<Pay />} />
        <Route path="/pedido/:code" element={<Status />} />
        <Route path="/entregado/:code" element={<Delivered />} />
        <Route path="/resena/:code" element={<Review />} />
        <Route path="/seguir" element={<Track />} />
        <Route path="/terminos" element={<Terms />} />
        <Route path="/privacidad" element={<Privacy />} />
        <Route path="/devoluciones" element={<Refunds />} />
        <Route path="/arrepentimiento" element={<Withdrawal />} />
        <Route path="/ayuda" element={<Help />} />
        <Route path="/pago/:code/rechazado" element={<PayProblem kind="rechazado" />} />
        <Route path="/pago/:code/cancelado" element={<PayProblem kind="cancelado" />} />
        <Route path="/pago/:code/vencido" element={<PayProblem kind="vencido" />} />
        <Route path="/mantenimiento" element={<Maintenance message={maintenance.message} />} />
        <Route path="/error" element={<ServerError />} />
        {/* muestra para revisar las pantallas de error (sacar antes de publicar) */}
        <Route path="/errores" element={<ErrorGallery />} />
        <Route path="/errores/romper" element={<Crash />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      </ErrorBoundary>
      <CartBar />
      <CartSheet />
      <CartNotice />
    </>
  );
}
