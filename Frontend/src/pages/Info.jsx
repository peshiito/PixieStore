import { useState } from "react";
import { Link } from "react-router-dom";
import Jelly from "../components/Jelly";
import Icon from "../components/Icon";
import { BUSINESS as B, isPending } from "../data/business";
import { FAQ } from "../data/faq";
import { api } from "../lib/api";
import { notify } from "../lib/notify";
import "./Info.css";

// Dato del negocio: si todavía falta completarlo, se ve resaltado.
function F({ v }) {
  return isPending(v) ? <mark className="fill" title="Dato pendiente de completar">{v}</mark> : <>{v}</>;
}

// Molde de las páginas de información: encabezado, índice y hoja de lectura.
function InfoPage({ eyebrow, title, lead, sections, draft = true, children }) {
  const [wideToc] = useState(() => window.innerWidth >= 900);
  return (
    <main className="info container">
      <header className="info-head">
        <Jelly width={64} height={92} tentLen={1.8} phase={2} />
        <div>
          <p className="info-eyebrow">{eyebrow}</p>
          <h1 className="info-title">{title}</h1>
          {lead && <p className="info-lead">{lead}</p>}
        </div>
      </header>
      <div className="info-grid">
        {sections && (
          <nav className="info-toc" aria-label="En esta página">
            <details open={wideToc}>
              <summary>En esta página</summary>
              <ol>
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`}>{s.title}</a>
                  </li>
                ))}
              </ol>
            </details>
          </nav>
        )}
        <article className="info-doc">
          {draft && (
            <p className="info-draft">
              <Icon name="help" size={16} /> Borrador: completar los datos marcados en amarillo y revisarlo con un abogado antes de publicar.
            </p>
          )}
          {sections &&
            sections.map((s, i) => (
              <section key={s.id} id={s.id} className="info-sec">
                <h2>
                  <span className="info-num">{i + 1}.</span> {s.title}
                </h2>
                {s.body}
              </section>
            ))}
          {children}
          {sections && <p className="info-updated">Última actualización: {B.actualizado}</p>}
        </article>
      </div>
    </main>
  );
}

/* ───────── Términos y condiciones ───────── */
export function Terms() {
  const sections = [
    {
      id: "quienes",
      title: "Quiénes somos",
      body: (
        <>
          <p>
            {B.name} es una tienda online de recargas de diamantes para Free Fire. El titular es <F v={B.razonSocial} />, CUIT <F v={B.cuit} />, con
            domicilio en <F v={B.domicilio} />. Contacto: <F v={B.email} /> o WhatsApp <F v={B.whatsapp} />.
          </p>
          <p>No estamos afiliados a Garena ni a Free Fire. Las marcas mencionadas son de sus dueños.</p>
        </>
      ),
    },
    {
      id: "producto",
      title: "Qué vendemos",
      body: (
        <p>
          Vendemos paquetes de diamantes que se acreditan en la cuenta de Free Fire correspondiente al ID de jugador que nos indiques. Los diamantes son
          moneda virtual del juego: su uso dentro de Free Fire se rige por las reglas de Garena.
        </p>
      ),
    },
    {
      id: "compra",
      title: "Cómo se hace una compra",
      body: (
        <ul>
          <li>Elegís uno o más paquetes y completás tu nombre, un teléfono y tu ID de jugador. No hace falta crear una cuenta.</li>
          <li>Los precios están en pesos argentinos y son finales. El precio que ves al pagar es el que se cobra.</li>
          <li>El pedido queda confirmado cuando el pago se aprueba. Te damos un número de pedido para seguirlo.</li>
          <li>Antes de pagar, revisá bien el ID de jugador: la recarga se envía al ID que escribiste.</li>
        </ul>
      ),
    },
    {
      id: "pagos",
      title: "Pagos",
      body: (
        <p>
          Los pagos se procesan con Chytapay. Nosotros no vemos ni guardamos los datos de tu tarjeta o cuenta bancaria. Si un pago queda en revisión o falla,
          lo verificamos a mano y te avisamos por WhatsApp.
        </p>
      ),
    },
    {
      id: "entrega",
      title: "Entrega",
      body: (
        <p>
          La recarga es automática y normalmente llega entre 1 y 3 minutos después de aprobado el pago. Puede demorarse por problemas del juego o del
          proveedor; si pasan más de <F v={B.plazoEntregaMax} /> sin que se acredite, te mandamos la recarga o te devolvemos el dinero.
        </p>
      ),
    },
    {
      id: "id",
      title: "ID de jugador incorrecto",
      body: (
        <p>
          Si te equivocaste de ID, avisanos cuanto antes con tu número de pedido. Si la recarga todavía no se acreditó, la corregimos. Si ya se acreditó en
          otro ID, no se puede revertir, porque los diamantes quedan en esa cuenta.
        </p>
      ),
    },
    {
      id: "devoluciones",
      title: "Devoluciones y arrepentimiento",
      body: (
        <p>
          Las condiciones para pedir la devolución del dinero están en la <Link to="/devoluciones">política de devoluciones</Link>. Para revocar una compra
          podés usar el <Link to="/arrepentimiento">botón de arrepentimiento</Link>.
        </p>
      ),
    },
    {
      id: "uso",
      title: "Uso de la tienda",
      body: (
        <p>
          No se puede usar la tienda con medios de pago de otras personas sin su autorización ni para actividades fraudulentas. Si detectamos un pedido
          sospechoso podemos pausarlo, pedir información para verificarlo o cancelarlo y devolver el dinero.
        </p>
      ),
    },
    {
      id: "resenas",
      title: "Reseñas",
      body: (
        <p>
          Después de comprar podés dejar una reseña con una captura opcional. Las de 4 y 5 estrellas se publican solas; las de 1 a 3 las revisamos para
          ayudarte. Publicamos tu nombre abreviado y no mostramos tus datos de contacto. Podemos quitar reseñas con insultos o datos personales.
        </p>
      ),
    },
    {
      id: "responsabilidad",
      title: "Responsabilidad",
      body: (
        <p>
          Respondemos por la entrega de los diamantes que compraste. No respondemos por decisiones que Garena tome sobre tu cuenta por motivos ajenos a
          nuestra recarga, ni por caídas del juego. Nada de estos términos limita los derechos que te da la Ley de Defensa del Consumidor (Ley 24.240).
        </p>
      ),
    },
    {
      id: "cambios",
      title: "Cambios en estos términos",
      body: <p>Podemos actualizar estos términos. Los cambios rigen para las compras hechas después de publicarlos; la fecha de la última versión está al pie.</p>,
    },
    {
      id: "ley",
      title: "Ley aplicable",
      body: (
        <p>
          Se aplican las leyes de la República Argentina. Ante un reclamo podés dirigirte a la autoridad de defensa del consumidor de tu domicilio o a la
          Ventanilla Única Federal de Defensa del Consumidor.
        </p>
      ),
    },
  ];
  return <InfoPage eyebrow="Legal" title="Términos y condiciones" lead="Las reglas de la tienda, explicadas simple." sections={sections} />;
}

/* ───────── Privacidad ───────── */
export function Privacy() {
  const sections = [
    {
      id: "datos",
      title: "Qué datos usamos",
      body: (
        <ul>
          <li>Tu nombre y un teléfono, para avisarte cómo va tu pedido.</li>
          <li>Tu ID de jugador, para mandar la recarga.</li>
          <li>El número, el monto y el estado de cada pedido. Del pago solo recibimos si se aprobó; no vemos los datos de tu tarjeta.</li>
          <li>Las reseñas y capturas que decidas subir.</li>
        </ul>
      ),
    },
    {
      id: "para",
      title: "Para qué los usamos",
      body: (
        <ul>
          <li>Procesar y entregar tus pedidos.</li>
          <li>Avisarte por WhatsApp el estado de tu compra y darte soporte.</li>
          <li>Prevenir fraudes.</li>
          <li>Publicar tu reseña con tu nombre abreviado, si dejaste una.</li>
        </ul>
      ),
    },
    {
      id: "recordarme",
      title: "«Recordarme» y datos en tu teléfono",
      body: (
        <p>
          Si tocás «Recordarme», tu nombre, teléfono e ID se guardan en tu propio navegador para la próxima compra. No usamos cookies de publicidad. Podés
          borrar esos datos desde el formulario de compra o borrando los datos del sitio en tu navegador.
        </p>
      ),
    },
    {
      id: "compartir",
      title: "Con quién los compartimos",
      body: (
        <p>
          Solo con quien hace falta para tu compra: Chytapay para cobrar y nuestro proveedor de recargas, que recibe tu ID de jugador y el paquete. No
          vendemos ni prestamos tus datos.
        </p>
      ),
    },
    {
      id: "tiempo",
      title: "Cuánto tiempo los guardamos",
      body: (
        <p>
          Guardamos los pedidos durante <F v={B.plazoDatos} /> para poder ayudarte con reclamos y cumplir obligaciones contables. Después los borramos o los
          dejamos anónimos.
        </p>
      ),
    },
    {
      id: "derechos",
      title: "Tus derechos",
      body: (
        <>
          <p>
            Podés pedirnos ver, corregir o borrar tus datos escribiendo a <F v={B.email} />. Te respondemos en un plazo máximo de 10 días corridos.
          </p>
          <p className="info-small">
            El titular de los datos personales tiene la facultad de ejercer el derecho de acceso a los mismos en forma gratuita a intervalos no inferiores a
            seis meses, salvo que se acredite un interés legítimo al efecto conforme lo establecido en el artículo 14, inciso 3 de la Ley Nº 25.326. La
            AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley N° 25.326, tiene la atribución de atender las denuncias
            y reclamos que interpongan quienes resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de protección de
            datos personales.
          </p>
        </>
      ),
    },
    {
      id: "menores",
      title: "Menores de edad",
      body: <p>Si sos menor de 18 años, comprá con permiso de tu madre, padre o tutor, que es quien debe hacer el pago.</p>,
    },
    {
      id: "responsable",
      title: "Responsable de los datos",
      body: (
        <p>
          <F v={B.razonSocial} />, CUIT <F v={B.cuit} />, <F v={B.domicilio} />. Contacto: <F v={B.email} />.
        </p>
      ),
    },
  ];
  return <InfoPage eyebrow="Legal" title="Política de privacidad" lead="Qué datos usamos, para qué y cómo los cuidamos." sections={sections} />;
}

/* ───────── Devoluciones ───────── */
export function Refunds() {
  const sections = [
    {
      id: "cuando",
      title: "Cuándo te devolvemos el dinero",
      body: (
        <ul>
          <li>Pagaste y la recarga no se pudo entregar.</li>
          <li>Te cobramos dos veces el mismo pedido o un monto distinto al que viste.</li>
          <li>Cancelaste la compra antes de que la recarga se acreditara.</li>
          <li>Hubo un error de nuestra parte.</li>
        </ul>
      ),
    },
    {
      id: "no",
      title: "Cuándo no se puede devolver",
      body: (
        <p>
          Los diamantes son un contenido digital que se entrega al instante. Una vez acreditados en el ID de jugador ya están en esa cuenta y no se
          pueden devolver, aunque el ID haya sido escrito mal. Por eso te pedimos revisarlo antes de pagar.
        </p>
      ),
    },
    {
      id: "como",
      title: "Cómo pedirlo",
      body: (
        <ol>
          <li>
            Escribinos por WhatsApp a <F v={B.whatsapp} /> o a <F v={B.email} />.
          </li>
          <li>Mandanos tu número de pedido (por ejemplo, AB790-803) y el comprobante de pago.</li>
          <li>Contanos qué pasó. Si es por un cobro doble, una captura del resumen nos ayuda.</li>
        </ol>
      ),
    },
    {
      id: "plazos",
      title: "Plazos",
      body: (
        <p>
          Te respondemos en <F v={B.plazoRespuesta} />. Si corresponde la devolución, el dinero vuelve por el mismo medio de pago dentro de{" "}
          <F v={B.plazoReintegro} />. El tiempo en que se ve reflejado depende de tu banco o billetera.
        </p>
      ),
    },
    {
      id: "arrepentimiento",
      title: "Arrepentimiento",
      body: (
        <p>
          Podés revocar tu compra dentro de los 10 días corridos desde que la hiciste, siempre que la recarga no se haya acreditado. Usá el{" "}
          <Link to="/arrepentimiento">botón de arrepentimiento</Link>.
        </p>
      ),
    },
  ];
  return <InfoPage eyebrow="Ayuda" title="Devoluciones y reembolsos" lead="Cuándo te devolvemos la plata y cómo pedirlo." sections={sections} />;
}

/* ───────── Botón de arrepentimiento ───────── */
export function Withdrawal() {
  const [sent, setSent] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [f, setF] = useState({ code: "", name: "", contact: "", reason: "" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const ok = f.code.trim() && f.name.trim() && f.contact.trim().length >= 5;
  const submit = async (e) => {
    e.preventDefault();
    if (!ok || sending) return;
    setSending(true);
    setError("");
    try {
      const r = await api("/revocations", {
        method: "POST",
        body: { orderCode: f.code.trim(), name: f.name.trim(), contact: f.contact.trim(), reason: f.reason.trim() || undefined },
      });
      notify.ok("Recibimos tu solicitud");
      setSent(r.code);
    } catch (err) {
      setError(
        err.code === "RATE_LIMITED"
          ? "Mandaste varias solicitudes seguidas. Esperá un minuto y probá de nuevo."
          : err.code === "NETWORK"
            ? "No pudimos conectarnos. Revisá tu internet y probá de nuevo."
            : "No pudimos registrar la solicitud. Revisá los datos o escribinos por WhatsApp.",
      );
    } finally {
      setSending(false);
    }
  };
  return (
    <InfoPage
      eyebrow="Legal"
      title="Botón de arrepentimiento"
      lead="Si te arrepentiste de una compra, pedí la cancelación acá. No necesitás cuenta."
      draft={false}
    >
      {sent ? (
        <div className="info-done" role="status">
          <Icon name="check" size={28} stroke={3} />
          <h2>Recibimos tu solicitud</h2>
          <p>
            Tu código de solicitud es <strong>{sent}</strong>. Guardalo: te contactamos dentro de las 24 horas para confirmar la cancelación.
          </p>
          <Link className="btn btn-dark" to="/">
            Volver a la tienda
          </Link>
        </div>
      ) : (
        <>
          <p>
            Tenés 10 días corridos desde la compra para revocarla, siempre que la recarga no se haya acreditado en tu ID. Si ya se acreditó, mirá la{" "}
            <Link to="/devoluciones">política de devoluciones</Link>.
          </p>
          <form className="info-form" onSubmit={submit} noValidate>
            <label>
              <span>Número de pedido</span>
              <input value={f.code} onChange={set("code")} placeholder="AB790-803" autoComplete="off" required />
            </label>
            <label>
              <span>Tu nombre</span>
              <input value={f.name} onChange={set("name")} autoComplete="name" required />
            </label>
            <label>
              <span>Teléfono o email</span>
              <input value={f.contact} onChange={set("contact")} autoComplete="tel" required />
            </label>
            <label>
              <span>
                Motivo <small>(opcional)</small>
              </span>
              <textarea value={f.reason} onChange={set("reason")} rows={3} />
            </label>
            {error && (
              <p className="sheet-error" role="alert">
                {error}
              </p>
            )}
            <button className="btn btn-dark" type="submit" disabled={!ok || sending} aria-busy={sending}>
              {sending ? "Enviando…" : "Pedir la cancelación"}
            </button>
            <p className="info-small">Con tu código, te escribimos dentro de las 24 horas para confirmar la cancelación.</p>
          </form>
        </>
      )}
    </InfoPage>
  );
}

/* ───────── Centro de ayuda ───────── */
export function Help() {
  return (
    <InfoPage eyebrow="Ayuda" title="Centro de ayuda" lead="Todo lo que necesitás para comprar tranquilo." draft={false}>
      <section id="id" className="info-sec">
        <h2>Cómo encontrar tu ID de jugador</h2>
        <ol className="help-steps">
          <li>
            <span className="help-ic">
              <Icon name="gamepad" size={22} />
            </span>
            Abrí Free Fire.
          </li>
          <li>
            <span className="help-ic">
              <Icon name="user" size={22} />
            </span>
            Tocá tu avatar, arriba a la izquierda.
          </li>
          <li>
            <span className="help-ic">
              <Icon name="copy" size={22} />
            </span>
            Copiá el número que aparece debajo de tu nombre: ese es tu ID.
          </li>
        </ol>
      </section>
      <section id="pedido" className="info-sec">
        <h2>Seguir un pedido</h2>
        <p>Con tu número de pedido o tu ID de jugador podés ver en qué estado está tu compra.</p>
        <Link className="btn btn-dark" to="/seguir">
          <Icon name="package" size={18} /> Seguir mi pedido
        </Link>
      </section>
      <section id="preguntas" className="info-sec">
        <h2>Preguntas frecuentes</h2>
        <div className="help-faq">
          {FAQ.map((q) => (
            <details key={q.q}>
              <summary>
                <span>{q.q}</span>
                <Icon name="plus" size={18} stroke={2.6} />
              </summary>
              <p>{q.a}</p>
            </details>
          ))}
        </div>
      </section>
      <section id="contacto" className="info-sec">
        <h2>Contacto</h2>
        <p>
          WhatsApp <F v={B.whatsapp} /> · Email <F v={B.email} />
          <br />
          Atención: <F v={B.horario} />
        </p>
        <a className="btn btn-dark" href={B.whatsappUrl} target="_blank" rel="noreferrer">
          <Icon name="chat" size={18} /> Escribinos por WhatsApp
        </a>
      </section>
      <section id="legal" className="info-sec">
        <h2>Más información</h2>
        <ul className="help-links">
          <li>
            <Link to="/terminos">Términos y condiciones</Link>
          </li>
          <li>
            <Link to="/privacidad">Política de privacidad</Link>
          </li>
          <li>
            <Link to="/devoluciones">Devoluciones y reembolsos</Link>
          </li>
          <li>
            <Link to="/arrepentimiento">Botón de arrepentimiento</Link>
          </li>
        </ul>
      </section>
    </InfoPage>
  );
}
