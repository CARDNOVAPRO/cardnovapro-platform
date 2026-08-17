import { getSupabaseAdmin } from "../../lib/supabase-admin";
const BUSINESS_ID = "dff8a7a9-c581-408d-b6e4-1127274e2799";

type Service = {
  id: string;
  name: string;
  description: string | null;
  duration_minutes: number | null;
  price: number | null;
  currency: string | null;
  category: string | null;
  sort_order: number | null;
  is_active: boolean | null;
};

type BusinessHour = {
  id: string;
  weekday: number;
  start_time: string;
  end_time: string;
  slot_minutes: number | null;
  is_active: boolean | null;
};

function formatTime(time: string) {
  const [hour, minute] = time.split(":");
  const h = Number(hour);

  if (h === 0) return `12:${minute} a. m.`;
  if (h < 12) return `${h}:${minute} a. m.`;
  if (h === 12) return `12:${minute} p. m.`;

  return `${h - 12}:${minute} p. m.`;
}

function weekdayName(day: number) {
  const days: Record<number, string> = {
    1: "Lunes",
    2: "Martes",
    3: "Miércoles",
    4: "Jueves",
    5: "Viernes",
    6: "Sábado",
    7: "Domingo",
  };

  return days[day] ?? `Día ${day}`;
}

export default async function UnaManitaDeGatoPage() {
const adminDb = getSupabaseAdmin();

if (!adminDb) {
  throw new Error("No se pudo conectar con Supabase Admin. Revisa las variables de entorno.");
}

    const { data: servicesData } = await adminDb
    .from("services")
    .select(
      "id,name,description,duration_minutes,price,currency,category,sort_order,is_active"
    )
    .eq("business_id", BUSINESS_ID)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  const { data: hoursData } = await adminDb
    .from("business_hours")
    .select(
      "id,weekday,start_time,end_time,slot_minutes,is_active"
    )
    .eq("business_id", BUSINESS_ID)
    .eq("is_active", true)
    .order("weekday", { ascending: true })
    .order("start_time", { ascending: true });

  const services = (servicesData ?? []) as Service[];
  const hours = (hoursData ?? []) as BusinessHour[];

  const gallery = Array.from(
    { length: 31 },
    (_, index) =>
      `/una-manita-de-gato/galeria-${String(index + 1).padStart(2, "0")}.jpg`
  );

  const whatsapp =
    "https://wa.me/526144750894?text=Hola%20Yenetzy%2C%20vi%20tu%20tarjeta%20digital%20de%20Una%20Manita%20de%20Gato%20y%20quiero%20agendar%20una%20cita.";

  const instagram =
    "https://www.instagram.com/una_manita_dgato?igsh=MWg0ZDBqY3hvcjkybw%3D%3D&utm_source=qr";

  const googleMaps =
    "https://maps.app.goo.gl/MKkeUjdLjMGiR44Y8?g_st=ic";

  const appleMaps =
    "https://maps.apple/p/UFP~j_1gJhL~QP";

  return (
    <>
      <main className="page">
        {/* HERO */}
        <section className="hero">
          <div className="heroGlow glowOne" />
          <div className="heroGlow glowTwo" />

          <div className="heroContent">
            <div className="logoWrap">
              <img
                src="/una-manita-de-gato/logo.png"
                alt="Logo Una Manita de Gato"
                className="logo"
              />
            </div>

            <p className="eyebrow">NAILS ART · CHIHUAHUA</p>

            <h1>Una Manita de Gato</h1>

            <p className="owner">Yenetzy Arellanes</p>

            <div className="stars">
              ★★★★★ <span>5.0</span>
            </div>

            <p className="heroDescription">
              Diseños personalizados creados especialmente para ti.
            </p>

            <div className="heroActions">
              <a href="#agenda" className="primaryButton">
                Agendar mi cita
              </a>

              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="secondaryButton"
              >
                WhatsApp
              </a>
            </div>

            <div className="quickLinks">
              <a href={instagram} target="_blank" rel="noreferrer">
                Instagram
              </a>

              <span>•</span>

              <a href={googleMaps} target="_blank" rel="noreferrer">
                Ubicación
              </a>

              <span>•</span>

              <a href="mailto:yenetzya@gmail.com">Correo</a>
            </div>
          </div>

          <div className="heroPhotoWrap">
            <div className="photoCard">
              <img
                src="/una-manita-de-gato/yenetzy.jpg"
                alt="Yenetzy Arellanes"
                className="heroPhoto"
              />

              <div className="photoBadge">
                <strong>Yenetzy Arellanes</strong>
                <span>Nail Artist</span>
              </div>
            </div>
          </div>
        </section>

        {/* BIENVENIDA */}
        <section className="intro container">
          <p className="sectionEyebrow">TU ESTILO, TUS UÑAS</p>

          <h2>Un diseño para cada personalidad</h2>

          <p>
            Elige tu largo, encuentra inspiración entre nuestros trabajos y
            reserva el horario que mejor se adapte a ti.
          </p>
        </section>

        {/* SERVICIOS */}
        <section id="servicios" className="section container">
          <div className="sectionHeader">
            <div>
              <p className="sectionEyebrow">SERVICIOS</p>
              <h2>Elige tu largo</h2>
            </div>

            <p className="sectionLead">
              Todos nuestros servicios se realizan con atención personalizada.
            </p>
          </div>

          <div className="servicesGrid">
            {services.map((service) => (
              <article className="serviceCard" key={service.id}>
                <div className="serviceTop">
                  <span className="serviceCategory">
                    {service.category || "Uñas Acrílicas"}
                  </span>

                  <span className="serviceDuration">
                    {service.duration_minutes || 120} min
                  </span>
                </div>

                <h3>{service.name}</h3>

                <p>
                  {service.description ||
                    "Diseño personalizado creado especialmente para ti."}
                </p>

                <div className="serviceBottom">
                  <strong>
                    ${Number(service.price ?? 0).toLocaleString("es-MX")}{" "}
                    {service.currency || "MXN"}
                  </strong>

                  <a href="#agenda">Elegir</a>
                </div>
              </article>
            ))}
          </div>

          <div className="extraDesign">
            <span>✨</span>
            <div>
              <strong>Diseños elaborados</strong>
              <p>
                Algunos diseños especiales, aplicaciones o detalles elaborados
                pueden generar un costo adicional.
              </p>
            </div>
          </div>
        </section>

        {/* GUÍA DE LARGOS */}
        <section className="section priceGuideSection">
          <div className="container priceGuide">
            <div className="priceGuideText">
              <p className="sectionEyebrow">GUÍA DE TAMAÑOS</p>

              <h2>¿Qué largo quieres?</h2>

              <p>
                Utiliza esta guía para darte una idea del largo y precio antes
                de reservar tu cita.
              </p>

              <div className="miniPrices">
                <span>#1 · $300</span>
                <span>#2 · $350</span>
                <span>#3 · $400</span>
                <span>#4 · $450</span>
                <span>#5 · $500</span>
                <span>#6 · $550</span>
                <span>#7 · $600</span>
                <span>#8 · $650</span>
              </div>

              <a href="#agenda" className="primaryButton">
                Quiero reservar
              </a>
            </div>

            <div className="priceImageCard">
              <img
                src="/una-manita-de-gato/precios-largos.jpg"
                alt="Guía de largos y precios de uñas"
              />
            </div>
          </div>
        </section>

        {/* GALERÍA */}
        <section id="galeria" className="section container">
          <div className="centerHeader">
            <p className="sectionEyebrow">TRABAJOS REALES</p>
            <h2>Inspírate para tu próxima cita</h2>
            <p>
              Una selección de diseños realizados por Una Manita de Gato.
            </p>
          </div>

          <div className="gallery">
            {gallery.map((src, index) => (
              <figure
                className={`galleryItem ${
                  index % 7 === 0 ? "galleryLarge" : ""
                }`}
                key={src}
              >
                <img
                  src={src}
                  alt={`Diseño de uñas ${index + 1} - Una Manita de Gato`}
                  loading="lazy"
                />
              </figure>
            ))}
          </div>
        </section>

        {/* DOMICILIO */}
        <section className="section container">
          <div className="homeService">
            <div className="homeIcon">🏠</div>

            <div className="homeText">
              <p className="sectionEyebrow">SERVICIO A DOMICILIO</p>

              <h2>Nosotras vamos hasta ti</h2>

              <p>
                El servicio a domicilio tiene un costo adicional que varía
                dependiendo de tu ubicación.
              </p>

              <div className="homePromo">
                <strong>🎁 Beneficio especial</strong>
                <span>
                  Si atendemos a 3 personas en el mismo domicilio, el servicio
                  a domicilio es GRATIS.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* HORARIOS */}
        <section id="agenda" className="section agendaSection">
          <div className="container">
            <div className="centerHeader">
              <p className="sectionEyebrow">AGENDA</p>
              <h2>Horarios disponibles</h2>
              <p>
                Selecciona el horario que prefieras y confirma tu cita
                directamente con Yenetzy.
              </p>
            </div>

            <div className="scheduleGrid">
              {hours.map((hour) => (
                <div className="scheduleCard" key={hour.id}>
                  <span className="day">
                    {weekdayName(hour.weekday)}
                  </span>

                  <strong>
                    {formatTime(hour.start_time)}
                  </strong>

                  <small>
                    hasta {formatTime(hour.end_time)}
                  </small>
                </div>
              ))}
            </div>

            <div className="bookingBox">
              <div>
                <p className="sectionEyebrow">RESERVA TU ESPACIO</p>

                <h2>¿Lista para tus nuevas uñas?</h2>

                <p>
                  Escríbenos por WhatsApp para confirmar servicio, fecha y
                  horario.
                </p>
              </div>

              <a
                href={whatsapp}
                target="_blank"
                rel="noreferrer"
                className="whatsappButton"
              >
                Agendar por WhatsApp
              </a>
            </div>
          </div>
        </section>

        {/* CONTACTO */}
        <section className="section container">
          <div className="centerHeader">
            <p className="sectionEyebrow">CONTACTO</p>
            <h2>Estamos a un mensaje de distancia</h2>
          </div>

          <div className="contactGrid">
            <a
              href={whatsapp}
              target="_blank"
              rel="noreferrer"
              className="contactCard"
            >
              <span className="contactIcon">💬</span>
              <strong>WhatsApp</strong>
              <small>614 475 0894</small>
            </a>

            <a
              href={instagram}
              target="_blank"
              rel="noreferrer"
              className="contactCard"
            >
              <span className="contactIcon">📸</span>
              <strong>Instagram</strong>
              <small>@una_manita_dgato</small>
            </a>

            <a
              href={googleMaps}
              target="_blank"
              rel="noreferrer"
              className="contactCard"
            >
              <span className="contactIcon">📍</span>
              <strong>Google Maps</strong>
              <small>Ver ubicación</small>
            </a>

            <a
              href={appleMaps}
              target="_blank"
              rel="noreferrer"
              className="contactCard"
            >
              <span className="contactIcon">🗺️</span>
              <strong>Apple Maps</strong>
              <small>Abrir ubicación</small>
            </a>

            <a
              href="mailto:yenetzya@gmail.com"
              className="contactCard"
            >
              <span className="contactIcon">✉️</span>
              <strong>Correo</strong>
              <small>yenetzya@gmail.com</small>
            </a>
          </div>
        </section>

        {/* FOOTER */}
        <footer>
          <img
            src="/una-manita-de-gato/logo.png"
            alt="Una Manita de Gato"
          />

          <strong>Una Manita de Gato</strong>

          <span>Nails Art · Chihuahua</span>

          <p>
            Diseños personalizados creados especialmente para ti.
          </p>

          <div className="footerLinks">
            <a href="#servicios">Servicios</a>
            <a href="#galeria">Galería</a>
            <a href="#agenda">Agenda</a>
            <a href={instagram} target="_blank" rel="noreferrer">
              Instagram
            </a>
          </div>

          <small>
            Tarjeta digital desarrollada con CARDNOVAPRO
          </small>
        </footer>
      </main>

      <a
        href={whatsapp}
        target="_blank"
        rel="noreferrer"
        className="floatingWhatsapp"
        aria-label="Contactar por WhatsApp"
      >
        💬
      </a>

      <style>{`
        * {
          box-sizing: border-box;
        }

        html {
          scroll-behavior: smooth;
        }

        body {
          margin: 0;
          background:
            radial-gradient(circle at 10% 5%, rgba(255, 196, 216, .36), transparent 30%),
            radial-gradient(circle at 90% 15%, rgba(216, 190, 255, .28), transparent 34%),
            #fff9fb;
          color: #30262d;
          font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        }

        a {
          color: inherit;
          text-decoration: none;
        }

        .page {
          min-height: 100vh;
          overflow: hidden;
        }

        .container {
          width: min(1160px, calc(100% - 36px));
          margin: 0 auto;
        }

        .hero {
          position: relative;
          min-height: 92vh;
          display: grid;
          grid-template-columns: 1.05fr .95fr;
          align-items: center;
          gap: 65px;
          width: min(1240px, calc(100% - 40px));
          margin: 0 auto;
          padding: 80px 30px;
        }

        .heroGlow {
          position: absolute;
          border-radius: 999px;
          filter: blur(80px);
          opacity: .48;
          pointer-events: none;
        }

        .glowOne {
          width: 350px;
          height: 350px;
          background: #ffb8d1;
          left: -180px;
          top: 50px;
        }

        .glowTwo {
          width: 420px;
          height: 420px;
          background: #cbbcff;
          right: -180px;
          bottom: 20px;
        }

        .heroContent,
        .heroPhotoWrap {
          position: relative;
          z-index: 2;
        }

        .logoWrap {
          width: 124px;
          height: 124px;
          padding: 8px;
          background: rgba(255,255,255,.82);
          border: 1px solid rgba(181,119,143,.18);
          border-radius: 50%;
          box-shadow: 0 20px 60px rgba(118,74,94,.15);
          margin-bottom: 28px;
        }

        .logo {
          width: 100%;
          height: 100%;
          object-fit: cover;
          border-radius: 50%;
        }

        .eyebrow,
        .sectionEyebrow {
          margin: 0 0 12px;
          color: #b15f7d;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: .22em;
          text-transform: uppercase;
        }

        h1 {
          margin: 0;
          max-width: 700px;
          font-family: Georgia, "Times New Roman", serif;
          font-size: clamp(58px, 7vw, 104px);
          line-height: .94;
          letter-spacing: -.055em;
          font-weight: 500;
          color: #2f242b;
        }

        .owner {
          margin: 24px 0 8px;
          font-family: Georgia, "Times New Roman", serif;
          font-style: italic;
          font-size: 25px;
          color: #8d526b;
        }

        .stars {
          color: #c89552;
          letter-spacing: 4px;
          font-size: 18px;
          margin-top: 15px;
        }

        .stars span {
          color: #6e5962;
          letter-spacing: 0;
          font-size: 14px;
          margin-left: 8px;
        }

        .heroDescription {
          max-width: 550px;
          margin: 23px 0 32px;
          font-size: 19px;
          line-height: 1.7;
          color: #705e66;
        }

        .heroActions {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        .primaryButton,
        .secondaryButton,
        .whatsappButton {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 54px;
          padding: 0 27px;
          border-radius: 999px;
          font-weight: 800;
          transition: .25s ease;
        }

        .primaryButton {
          color: white;
          background: linear-gradient(135deg, #d94f88, #7959ea);
          box-shadow: 0 15px 35px rgba(196,76,139,.24);
        }

        .secondaryButton {
          color: #6e4054;
          background: rgba(255,255,255,.82);
          border: 1px solid #ecdce3;
        }

        .primaryButton:hover,
        .secondaryButton:hover,
        .whatsappButton:hover {
          transform: translateY(-2px);
        }

        .quickLinks {
          margin-top: 25px;
          display: flex;
          flex-wrap: wrap;
          gap: 11px;
          color: #8b707b;
          font-size: 14px;
        }

        .photoCard {
          position: relative;
          width: min(100%, 480px);
          margin-left: auto;
          padding: 12px;
          border-radius: 42px;
          background: rgba(255,255,255,.65);
          box-shadow: 0 40px 100px rgba(109,63,87,.2);
          transform: rotate(2deg);
        }

        .heroPhoto {
          width: 100%;
          aspect-ratio: 4 / 5;
          object-fit: cover;
          object-position: center;
          display: block;
          border-radius: 33px;
        }

        .photoBadge {
          position: absolute;
          left: -45px;
          bottom: 42px;
          padding: 18px 22px;
          border-radius: 20px;
          background: rgba(255,255,255,.93);
          box-shadow: 0 20px 45px rgba(90,54,70,.18);
          display: flex;
          flex-direction: column;
          gap: 4px;
          transform: rotate(-2deg);
        }

        .photoBadge strong {
          font-family: Georgia, serif;
          font-size: 18px;
        }

        .photoBadge span {
          font-size: 13px;
          color: #a2607c;
        }

        .section {
          padding-top: 90px;
          padding-bottom: 90px;
        }

        .intro {
          text-align: center;
          padding-top: 60px;
          padding-bottom: 40px;
        }

        .intro h2,
        .sectionHeader h2,
        .centerHeader h2,
        .priceGuideText h2,
        .homeText h2,
        .bookingBox h2 {
          margin: 0;
          font-family: Georgia, "Times New Roman", serif;
          font-weight: 500;
          letter-spacing: -.035em;
          color: #34262e;
        }

        .intro h2 {
          font-size: clamp(38px, 5vw, 64px);
        }

        .intro > p:last-child {
          max-width: 700px;
          margin: 20px auto 0;
          color: #806c75;
          font-size: 18px;
          line-height: 1.7;
        }

        .sectionHeader {
          display: flex;
          justify-content: space-between;
          gap: 40px;
          align-items: flex-end;
          margin-bottom: 38px;
        }

        .sectionHeader h2,
        .centerHeader h2,
        .priceGuideText h2,
        .homeText h2 {
          font-size: clamp(38px, 4.5vw, 58px);
        }

        .sectionLead {
          max-width: 410px;
          color: #826d76;
          line-height: 1.6;
        }

        .servicesGrid {
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 18px;
        }

        .serviceCard {
          min-height: 285px;
          display: flex;
          flex-direction: column;
          padding: 24px;
          border-radius: 26px;
          background: rgba(255,255,255,.8);
          border: 1px solid rgba(209,164,182,.25);
          box-shadow: 0 18px 55px rgba(108,70,87,.08);
          transition: .25s ease;
        }

        .serviceCard:hover {
          transform: translateY(-5px);
          box-shadow: 0 28px 65px rgba(108,70,87,.14);
        }

        .serviceTop {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          align-items: center;
        }

        .serviceCategory {
          font-size: 11px;
          font-weight: 800;
          letter-spacing: .12em;
          text-transform: uppercase;
          color: #b15f7d;
        }

        .serviceDuration {
          font-size: 12px;
          color: #947c86;
        }

        .serviceCard h3 {
          font-family: Georgia, "Times New Roman", serif;
          margin: 26px 0 13px;
          font-size: 25px;
          font-weight: 500;
        }

        .serviceCard p {
          color: #816c75;
          line-height: 1.55;
          font-size: 14px;
          margin: 0 0 25px;
        }

        .serviceBottom {
          margin-top: auto;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 12px;
        }

        .serviceBottom strong {
          font-size: 22px;
          color: #b94f79;
        }

        .serviceBottom a {
          font-size: 13px;
          font-weight: 800;
          color: #6d55ca;
        }

        .extraDesign {
          margin-top: 25px;
          display: flex;
          gap: 18px;
          align-items: center;
          padding: 22px 25px;
          border-radius: 22px;
          background: linear-gradient(135deg, #fff0f5, #f5f0ff);
        }

        .extraDesign > span {
          font-size: 30px;
        }

        .extraDesign p {
          margin: 5px 0 0;
          color: #7f6873;
          line-height: 1.5;
        }

        .priceGuideSection {
          background:
            radial-gradient(circle at 20% 30%, rgba(255,197,217,.46), transparent 30%),
            linear-gradient(135deg, #fff7fa, #f6f1ff);
        }

        .priceGuide {
          display: grid;
          grid-template-columns: 1fr .8fr;
          gap: 75px;
          align-items: center;
        }

        .priceGuideText > p:not(.sectionEyebrow) {
          max-width: 520px;
          color: #806c75;
          line-height: 1.7;
          font-size: 17px;
        }

        .miniPrices {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
          margin: 27px 0 30px;
        }

        .miniPrices span {
          padding: 11px 15px;
          border-radius: 12px;
          background: rgba(255,255,255,.72);
          color: #7f5869;
          font-weight: 700;
          font-size: 14px;
        }

        .priceImageCard {
          width: min(100%, 420px);
          margin: 0 auto;
          padding: 12px;
          border-radius: 35px;
          background: white;
          box-shadow: 0 30px 80px rgba(102,62,82,.17);
        }

        .priceImageCard img {
          width: 100%;
          display: block;
          border-radius: 26px;
        }

        .centerHeader {
          max-width: 760px;
          margin: 0 auto 42px;
          text-align: center;
        }

        .centerHeader > p:last-child {
          color: #806c75;
          line-height: 1.65;
          font-size: 17px;
        }

        .gallery {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          grid-auto-rows: 260px;
          gap: 13px;
        }

        .galleryItem {
          margin: 0;
          overflow: hidden;
          border-radius: 21px;
          background: #eee;
          box-shadow: 0 10px 30px rgba(85,55,68,.08);
        }

        .galleryLarge {
          grid-row: span 2;
        }

        .galleryItem img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: cover;
          transition: transform .5s ease;
        }

        .galleryItem:hover img {
          transform: scale(1.04);
        }

        .homeService {
          display: grid;
          grid-template-columns: 120px 1fr;
          gap: 40px;
          padding: 55px;
          border-radius: 38px;
          background: linear-gradient(135deg, #2e2230, #5f4258);
          color: white;
          box-shadow: 0 30px 80px rgba(60,39,52,.2);
        }

        .homeIcon {
          width: 100px;
          height: 100px;
          display: grid;
          place-items: center;
          border-radius: 30px;
          font-size: 44px;
          background: rgba(255,255,255,.1);
        }

        .homeText .sectionEyebrow {
          color: #ffbbd4;
        }

        .homeText h2 {
          color: white;
        }

        .homeText > p:not(.sectionEyebrow) {
          max-width: 700px;
          color: #eadde5;
          line-height: 1.7;
          font-size: 17px;
        }

        .homePromo {
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin-top: 25px;
          padding: 20px 22px;
          border-radius: 18px;
          background: rgba(255,255,255,.1);
          border: 1px solid rgba(255,255,255,.12);
        }

        .homePromo strong {
          color: #ffd4e3;
        }

        .agendaSection {
          background: #fff;
        }

        .scheduleGrid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0,1fr));
          gap: 15px;
          max-width: 900px;
          margin: 0 auto;
        }

        .scheduleCard {
          text-align: center;
          padding: 25px 15px;
          border-radius: 22px;
          background: #fff8fb;
          border: 1px solid #f0dfe7;
        }

        .scheduleCard .day {
          display: block;
          margin-bottom: 11px;
          color: #ae5b7a;
          font-size: 13px;
          font-weight: 800;
          text-transform: uppercase;
          letter-spacing: .08em;
        }

        .scheduleCard strong {
          display: block;
          font-family: Georgia, serif;
          font-size: 24px;
        }

        .scheduleCard small {
          color: #8e7882;
        }

        .bookingBox {
          max-width: 960px;
          margin: 45px auto 0;
          padding: 38px;
          border-radius: 30px;
          background: linear-gradient(135deg, #fcecf3, #f1edff);
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 40px;
        }

        .bookingBox h2 {
          font-size: 38px;
        }

        .bookingBox p:not(.sectionEyebrow) {
          margin-bottom: 0;
          color: #806a74;
        }

        .whatsappButton {
          flex-shrink: 0;
          color: white;
          background: #25D366;
        }

        .contactGrid {
          display: grid;
          grid-template-columns: repeat(5, minmax(0,1fr));
          gap: 14px;
        }

        .contactCard {
          min-height: 160px;
          padding: 22px 15px;
          border-radius: 23px;
          background: white;
          border: 1px solid #efdee6;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 7px;
          text-align: center;
          box-shadow: 0 12px 35px rgba(91,54,71,.07);
          transition: .2s ease;
        }

        .contactCard:hover {
          transform: translateY(-4px);
        }

        .contactIcon {
          font-size: 29px;
          margin-bottom: 5px;
        }

        .contactCard small {
          color: #8d7780;
          word-break: break-word;
        }

        footer {
          padding: 75px 20px 45px;
          text-align: center;
          background: #2d232b;
          color: white;
        }

        footer img {
          width: 86px;
          height: 86px;
          object-fit: cover;
          border-radius: 50%;
          display: block;
          margin: 0 auto 18px;
        }

        footer > strong {
          display: block;
          font-family: Georgia, serif;
          font-size: 27px;
        }

        footer > span {
          display: block;
          margin-top: 6px;
          color: #e1c9d3;
          font-size: 13px;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        footer > p {
          color: #cdbbc3;
        }

        .footerLinks {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          gap: 20px;
          margin: 27px 0 35px;
          font-size: 14px;
        }

        footer > small {
          color: #907e86;
        }

        .floatingWhatsapp {
          position: fixed;
          z-index: 100;
          right: 22px;
          bottom: 22px;
          width: 62px;
          height: 62px;
          display: grid;
          place-items: center;
          border-radius: 50%;
          background: #25D366;
          color: white;
          font-size: 27px;
          box-shadow: 0 15px 40px rgba(37,211,102,.32);
        }

        @media (max-width: 1050px) {
          .servicesGrid {
            grid-template-columns: repeat(2, 1fr);
          }

          .gallery {
            grid-template-columns: repeat(3, 1fr);
          }

          .contactGrid {
            grid-template-columns: repeat(3, 1fr);
          }
        }

        @media (max-width: 820px) {
          .hero {
            min-height: auto;
            grid-template-columns: 1fr;
            gap: 50px;
            padding: 55px 10px 80px;
            text-align: center;
          }

          .logoWrap {
            margin-left: auto;
            margin-right: auto;
          }

          .heroDescription {
            margin-left: auto;
            margin-right: auto;
          }

          .heroActions,
          .quickLinks {
            justify-content: center;
          }

          .photoCard {
            margin: 0 auto;
            transform: none;
          }

          .photoBadge {
            left: 15px;
            bottom: 15px;
            transform: none;
          }

          .sectionHeader {
            display: block;
          }

          .sectionLead {
            margin-top: 15px;
          }

          .priceGuide {
            grid-template-columns: 1fr;
          }

          .priceGuideText {
            text-align: center;
          }

          .priceGuideText > p:not(.sectionEyebrow) {
            margin-left: auto;
            margin-right: auto;
          }

          .homeService {
            grid-template-columns: 1fr;
            padding: 35px 28px;
          }

          .scheduleGrid {
            grid-template-columns: repeat(2, 1fr);
          }

          .bookingBox {
            flex-direction: column;
            text-align: center;
          }
        }

        @media (max-width: 620px) {
          .container {
            width: min(100% - 24px, 1160px);
          }

          .hero {
            width: min(100% - 24px, 1240px);
          }

          h1 {
            font-size: 55px;
          }

          .section {
            padding-top: 65px;
            padding-bottom: 65px;
          }

          .servicesGrid {
            grid-template-columns: 1fr;
          }

          .serviceCard {
            min-height: 245px;
          }

          .gallery {
            grid-template-columns: repeat(2, 1fr);
            grid-auto-rows: 205px;
            gap: 8px;
          }

          .galleryItem {
            border-radius: 15px;
          }

          .scheduleGrid {
            grid-template-columns: 1fr;
          }

          .contactGrid {
            grid-template-columns: repeat(2, 1fr);
          }

          .contactCard {
            min-height: 140px;
          }

          .miniPrices {
            grid-template-columns: repeat(2, 1fr);
          }

          .bookingBox {
            padding: 30px 20px;
          }

          .bookingBox h2 {
            font-size: 32px;
          }
        }
      `}</style>
    </>
  );
}