import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import OceanCanvas from "./components/OceanCanvas";
import { CartBar, CartSheet } from "./components/Cart";
import Home from "./pages/Home";
import { Delivered, Pay, Review, Status, Track } from "./pages/Flow";
import { Help, NotFound, Privacy, Refunds, Terms, Withdrawal } from "./pages/Info";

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
  return (
    <>
      <OceanCanvas />
      <a className="sr-only" href="#paquetes">
        Ir a los paquetes
      </a>
      <Navbar />
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Home />} />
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
        <Route path="*" element={<NotFound />} />
      </Routes>
      <CartBar />
      <CartSheet />
    </>
  );
}
