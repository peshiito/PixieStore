import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import OceanCanvas from "./components/OceanCanvas";
import { CartBar, CartSheet } from "./components/Cart";
import { Notifications, useNetworkNotice } from "./lib/notify";
import MotionRoot from "./motion/MotionRoot";
import PageTransition from "./motion/PageTransition";
import { installRipple } from "./motion/ripple";
import Home from "./pages/Home";
import { Delivered, Pay, Review, Status, Track } from "./pages/Flow";
import { Help, Privacy, Refunds, Terms, Withdrawal } from "./pages/Info";
import { useStoreStatus } from "./lib/storeStatus";
import DemoBadge from "./components/DemoBadge";
import PixieIntro from "./intro/PixieIntro";
import { shouldPlayIntro } from "./intro/shouldPlay";
import { Crash, ErrorBoundary, ErrorGallery, Maintenance, NotFound, PayProblem, ServerError } from "./pages/Errors";

// Pixie Revendedores: otro lugar, con su propio fondo y su barra (se baja solo al entrar).
const ResellerApp = lazy(() => import("./resellers/ResellerApp"));
// Laboratorio de la intro (solo desarrollo y demo)
const IntroLab = lazy(() => import("./intro/IntroLab"));

/** Enlaces con # a otra página. Sin #, la vuelta arriba la hace la transición al terminar de salir. */
function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    // enlaces con # a otra página (p. ej. /ayuda#id): esperar a que se dibuje y bajar a esa sección
    const id = setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ block: "start" }), 60);
    return () => clearTimeout(id);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  const location = useLocation();
  const { pathname } = location;
  const toTop = useCallback(() => !window.location.hash && window.scrollTo(0, 0), []);
  const maintenance = useStoreStatus();
  const testTools = import.meta.env.DEV || maintenance.demo;
  // intro con el logo chibi: una vez por carga de la página (ver intro/shouldPlay.js)
  const [intro, setIntro] = useState(shouldPlayIntro);
  useNetworkNotice();
  useEffect(installRipple, []);
  if (pathname === "/revendedores" || pathname.startsWith("/revendedores/")) {
    return (
      <MotionRoot>
        <Suspense fallback={<div className="rs-fallback" />}>
          <Routes>
            <Route path="/revendedores/*" element={<ResellerApp maintenance={maintenance} />} />
          </Routes>
        </Suspense>
        <Notifications />
      </MotionRoot>
    );
  }
  return (
    <MotionRoot>
      <OceanCanvas />
      <a className="sr-only" href="#paquetes">
        Ir a los paquetes
      </a>
      <Navbar />
      <DemoBadge show={maintenance.demo} />
      <ScrollTop />
      <PageTransition pageKey={pathname} lift={pathname === "/" ? 0 : 8} onExitComplete={toTop}>
      <ErrorBoundary key={pathname}>
      <Routes location={location}>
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
        {/* muestra de las pantallas de error: solo en desarrollo y en la demo, nunca en la tienda real */}
        {testTools && <Route path="/errores" element={<ErrorGallery />} />}
        {testTools && <Route path="/errores/romper" element={<Crash />} />}
        {testTools && <Route path="/intro" element={<Suspense fallback={null}><IntroLab /></Suspense>} />}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </ErrorBoundary>
      </PageTransition>
      <CartBar />
      <CartSheet />
      <Notifications />
      {intro && <PixieIntro onDone={() => setIntro(false)} />}
    </MotionRoot>
  );
}
