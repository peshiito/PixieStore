import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import OceanCanvas from "./components/OceanCanvas";
import { CartBar, CartSheet } from "./components/Cart";
import Home from "./pages/Home";
import { Delivered, Pay, Review, Status, Track } from "./pages/Flow";

function ScrollTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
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
        <Route path="*" element={<Home />} />
      </Routes>
      <CartBar />
      <CartSheet />
    </>
  );
}
