
import styles from "./home-v2.module.css";
import Pricing from "../components/Pricing";
const whatsapp =
  "https://wa.me/526144089979?text=Hola%2C%20quiero%20conocer%20CARDNOVAPRO%20y%20ver%20una%20demostraci%C3%B3n.";

const sectors = [
  { icon: "✦", title: "Belleza y uñas", text: "Agenda, servicios, diseños, recordatorios y clientes recurrentes.", metric: "Reservas 24/7" },
  { icon: "✂", title: "Barberías y salones", text: "Horarios por profesional, servicios, seguimiento y campañas.", metric: "Menos huecos" },
  { icon: "＋", title: "Consultorios", text: "Citas, recordatorios, reputación, seguimiento y operación organizada.", metric: "Más confianza" },
  { icon: "↗", title: "Servicios profesionales", text: "Cotizaciones, leads, CRM, documentos y seguimiento comercial.", metric: "Más cierres" },
];

const capabilities = [
  ["01", "Presencia que convierte", "Tarjeta digital, sitio, QR, reseñas, ubicación y llamados a la acción."],
  ["02", "Agenda inteligente", "Disponibilidad, reservas, confirmaciones, lista de espera y recordatorios."],
  ["03", "CRM sencillo", "Prospectos, clientes, historial, notas, oportunidades y seguimiento."],
  ["04", "NovaQuote AI", "Convierte solicitudes, catálogos y Excel en cotizaciones listas para revisar y enviar."],
  ["05", "WhatsApp inteligente", "Automatiza confirmaciones, seguimiento, reactivación y atención con reglas claras."],
  ["06", "Indicadores accionables", "No solo métricas: CARDNOVAPRO te dice qué necesita atención hoy."],
];

const steps = [
  ["01", "Diagnóstico", "Entendemos cómo trabaja tu negocio, qué vendes y dónde pierdes tiempo."],
  ["02", "Configuración", "Adaptamos CARDNOVAPRO a tus servicios, horarios, marca y reglas."],
  ["03", "Activación", "Publicamos tu experiencia digital y conectamos tus canales."],
  ["04", "Optimización", "Medimos resultados y automatizamos lo que realmente aporta valor."],
];

function LogoMark() {
  return (
    <span className={styles.logoMark} aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <defs>
          <linearGradient id="logoGradient" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stopColor="#30d5ff" />
            <stop offset="52%" stopColor="#6e7cff" />
            <stop offset="100%" stopColor="#b263ff" />
          </linearGradient>
        </defs>
        <rect x="3" y="3" width="42" height="42" rx="13" fill="url(#logoGradient)" />
        <path d="M31.8 16.8c-2.2-2-4.9-3-7.8-3-6.1 0-10.8 4.5-10.8 10.2S17.9 34.2 24 34.2c3.3 0 6.4-1.2 8.5-3.5l-4-3.5c-1.1 1.1-2.6 1.7-4.4 1.7-3.1 0-5.4-2.1-5.4-4.9s2.3-4.9 5.4-4.9c1.6 0 3 .5 4.1 1.5l3.6-3.8Z" fill="white" />
      </svg>
    </span>
  );
}

function CheckIcon() {
  return (
    <svg className={styles.inlineIcon} viewBox="0 0 20 20" aria-hidden="true">
      <path d="m4 10.2 3.4 3.4L16 5.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function Home() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a className={styles.brand} href="#inicio">
            <LogoMark />
            <span>
              <strong>CARDNOVAPRO</strong>
              <small>Soluciones digitales para negocios</small>
            </span>
          </a>
          <nav className={styles.nav} aria-label="Navegación principal">
            <a href="#plataforma">Plataforma</a>
            <a href="#soluciones">Soluciones</a>
            <a href="#caso-real">Caso real</a>
            <a href="#precios">Precios</a>
          </nav>
          <a className={styles.headerCta} href={whatsapp} target="_blank" rel="noreferrer">Solicitar demo</a>
        </div>
      </header>

      <section id="inicio" className={styles.hero}>
        <div className={styles.heroGlow} />
        <div className={styles.heroGrid}>
          <div className={styles.heroCopy}>
            <div className={styles.kicker}><span className={styles.statusDot} />TU NEGOCIO, CONECTADO DE VERDAD</div>
            <h1>Gestiona citas, clientes y seguimiento<span> desde un solo lugar.</span></h1>
            <p className={styles.heroLead}>
              CARDNOVAPRO convierte tu presencia digital en una herramienta de ventas:
              agenda 24/7, automatiza tareas, organiza clientes y te muestra qué necesita atención hoy.
            </p>
            <div className={styles.heroActions}>
              <a className={styles.primaryButton} href="#demo">Ver cómo funciona <span>→</span></a>
              <a className={styles.secondaryButton} href={whatsapp} target="_blank" rel="noreferrer">Hablar con un asesor</a>
            </div>
            <div className={styles.trustRow}>
              <span><CheckIcon /> Configuración personalizada</span>
              <span><CheckIcon /> Sin instalar apps</span>
              <span><CheckIcon /> Soporte en español</span>
            </div>
          </div>

          <div className={styles.productStage}>
            <div className={styles.dashboard}>
              <div className={styles.dashboardTop}>
                <div><span className={styles.miniLabel}>Hoy · Vista general</span><strong>Buenos días, Carlos</strong></div>
                <span className={styles.livePill}>● En línea</span>
              </div>
              <div className={styles.metrics}>
                <div><span>Citas</span><strong>8</strong><small>+18% esta semana</small></div>
                <div><span>Cotizaciones</span><strong>3</strong><small>2 requieren seguimiento</small></div>
                <div><span>Conversaciones</span><strong>12</strong><small>4 nuevas</small></div>
                <div><span>Ingreso estimado</span><strong>$8,450</strong><small>+12% vs. semana pasada</small></div>
              </div>
              <div className={styles.dashboardBody}>
                <div className={styles.calendarPanel}>
                  <div className={styles.panelHead}><strong>Agenda de hoy</strong><span>Jueves 6</span></div>
                  <div className={styles.appointment}><b>10:00</b><span>María González<small>Uñas esculturales</small></span><em>Confirmada</em></div>
                  <div className={styles.appointment}><b>15:00</b><span>Laura Martínez<small>Diseño personalizado</small></span><em className={styles.pending}>Pendiente</em></div>
                  <div className={styles.appointment}><b>18:00</b><span>Ana Rodríguez<small>Retoque</small></span><em>Confirmada</em></div>
                </div>
                <div className={styles.aiPanel}>
                  <div className={styles.aiTitle}><span className={styles.aiOrb}>✦</span><div><strong>Nova AI</strong><small>Resumen de hoy</small></div></div>
                  <p>Hay <b>5 clientes sin seguimiento</b> y <b>2 espacios disponibles mañana</b>.</p>
                  <button type="button">Ver oportunidades</button>
                </div>
              </div>
            </div>

            <div className={styles.mobileCard}>
              <div className={styles.mobileTop}>
                <img src="/logo-una-manita-de-gato.png" alt="Una Manita de Gato" />
                <div><strong>Una Manita de Gato</strong><span>Nails Art · Chihuahua</span></div>
              </div>
              <div className={styles.mobileRating}>★★★★★ <span>5.0</span></div>
              <div className={styles.mobileButtons}><button type="button">WhatsApp</button><button type="button">Agendar</button></div>
              <div className={styles.mobileNext}><span>Próxima disponibilidad</span><strong>Hoy · 18:00</strong></div>
            </div>
          </div>
        </div>
      </section>

      <section id="soluciones" className={styles.lightSection}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionIntro}>
            <span className={styles.lightEyebrow}>SOLUCIONES POR SECTOR</span>
            <h2>Una plataforma que se adapta a cómo trabajas.</h2>
            <p>No vendemos una plantilla genérica. Configuramos la experiencia según tu operación, servicios y clientes.</p>
          </div>
          <div className={styles.sectorGrid}>
            {sectors.map((sector) => (
              <article className={styles.sectorCard} key={sector.title}>
                <span className={styles.sectorIcon}>{sector.icon}</span>
                <div><h3>{sector.title}</h3><p>{sector.text}</p></div>
                <small>{sector.metric} <b>→</b></small>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="plataforma" className={styles.platformSection}>
        <div className={styles.sectionInner}>
          <div className={styles.platformIntro}>
            <span className={styles.darkEyebrow}>UN ECOSISTEMA, NO OTRA APP</span>
            <h2>Todo lo que antes estaba separado, ahora trabaja junto.</h2>
            <p>Cada módulo comparte datos, contexto y automatizaciones. Cuando llega un cliente, CARDNOVAPRO puede acompañarlo desde el primer contacto hasta la renovación.</p>
          </div>
          <div className={styles.capabilityGrid}>
            {capabilities.map(([number, title, text]) => (
              <article className={styles.capability} key={number}>
                <span>{number}</span><h3>{title}</h3><p>{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="demo" className={styles.demoSection}>
        <div className={styles.sectionInner}>
          <div className={styles.demoHeader}>
            <span className={styles.lightEyebrow}>INTELIGENCIA QUE SÍ AYUDA</span>
            <h2>No necesitas más datos. Necesitas saber qué hacer con ellos.</h2>
          </div>
          <div className={styles.demoGrid}>
            <article className={styles.insightCard}>
              <div className={styles.insightHeader}><span className={styles.aiOrbLarge}>✦</span><div><small>Nova Insights</small><strong>Prioridades de hoy</strong></div></div>
              <div className={styles.insightList}>
                <p><b>5</b><span>Clientes cotizaron y aún no reciben seguimiento.</span><button type="button">Contactar</button></p>
                <p><b>2</b><span>Espacios disponibles mañana con alta demanda histórica.</span><button type="button">Promocionar</button></p>
                <p><b>3</b><span>Cotizaciones tienen alta intención de compra.</span><button type="button">Revisar</button></p>
              </div>
            </article>
            <article className={styles.quoteCard}>
              <div className={styles.quoteBadge}>NOVAQUOTE AI</div>
              <h3>De un mensaje a una cotización en minutos.</h3>
              <p>Extrae productos, cantidades y necesidades del cliente. Cruza la solicitud con tu catálogo y prepara una propuesta lista para revisión.</p>
              <div className={styles.quoteFlow}><span>WhatsApp</span><i>→</i><span>Catálogo</span><i>→</i><span>IA</span><i>→</i><span>PDF</span></div>
              <small>Los precios y cálculos se validan con reglas del negocio antes de enviar.</small>
            </article>
          </div>
        </div>
      </section>

      <section className={styles.processSection}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionIntro}><span className={styles.lightEyebrow}>DE TU IDEA A UNA PLATAFORMA</span><h2>Un proceso claro. Sin improvisaciones.</h2></div>
          <div className={styles.stepsGrid}>
            {steps.map(([number, title, text]) => (
              <article key={number} className={styles.stepCard}><span>{number}</span><h3>{title}</h3><p>{text}</p></article>
            ))}
          </div>
        </div>
      </section>

      <section id="caso-real" className={styles.caseSection}>
        <div className={styles.sectionInner}>
          <div className={styles.caseGrid}>
            <div className={styles.caseCopy}>
              <span className={styles.caseEyebrow}>CASO REAL · CHIHUAHUA</span>
              <h2>Una Manita de Gato</h2>
              <p>El primer caso demostrativo de CARDNOVAPRO integra presencia digital, servicios, agenda por horarios, WhatsApp y una experiencia diseñada para convertir visitas en citas.</p>
              <div className={styles.caseBullets}>
                <span><CheckIcon /> Portada y marca propia</span>
                <span><CheckIcon /> Horarios configurados</span>
                <span><CheckIcon /> Servicios y precios</span>
                <span><CheckIcon /> Contacto y reservas</span>
              </div>
              <a href={whatsapp} target="_blank" rel="noreferrer" className={styles.caseButton}>Quiero una experiencia así</a>
            </div>
            <div className={styles.caseVisual}>
              <div className={styles.casePhone}>
                <img className={styles.caseLogo} src="/logo-una-manita-de-gato.png" alt="Logo Una Manita de Gato" />
                <span className={styles.caseMini}>NAILS ART</span>
                <h3>Una Manita de Gato</h3>
                <div className={styles.caseStars}>★★★★★</div>
                <p>Diseños personalizados creados especialmente para ti.</p>
                <div className={styles.caseActions}><button type="button">WhatsApp</button><button type="button">Ubicación</button><button type="button">Instagram</button></div>
                <button className={styles.caseBook} type="button">Agendar mi cita</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Pricing />

      <section className={styles.finalCta}>
        <div className={styles.finalCtaInner}>
          <span>EL SIGUIENTE PASO DE TU NEGOCIO</span>
          <h2>Deja de administrar todo por separado.</h2>
          <p>Descubre cómo CARDNOVAPRO puede organizar tu presencia digital, citas, clientes y seguimiento.</p>
          <div><a href={whatsapp} target="_blank" rel="noreferrer">Solicitar demostración</a><a href="#precios">Ver planes</a></div>
        </div>
      </section>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <a className={styles.brand} href="#inicio"><LogoMark /><span><strong>CARDNOVAPRO</strong><small>Soluciones digitales para negocios</small></span></a>
          <p>© 2026 CARDNOVAPRO. Chihuahua, México.</p>
        </div>
      </footer>
    </main>
  );
}
