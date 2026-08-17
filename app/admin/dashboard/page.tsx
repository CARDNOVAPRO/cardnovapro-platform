import Link from "next/link";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

const BUSINESS_ID = "dff8a7a9-c581-408d-b6e4-1127274e2799";

type AppointmentRow = {
  id: string;
  customer_name: string | null;
  starts_at: string | null;
  ends_at: string | null;
  status: string | null;
  quoted_price: number | null;
  currency: string | null;
  home_service: boolean | null;
};

type BusinessModule = {
  module_key: string;
  enabled: boolean;
  source: string;
  config: Record<string, unknown> | null;
};

type BusinessData = {
  id: string;
  name: string | null;
  slug: string | null;
};

type ModuleVisual = {
  title: string;
  description: string;
  icon: string;
  href: string;
  accent: string;
};

function formatTime(value: string | null) {
  if (!value) return "--:--";

  try {
    return new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/Chihuahua",
    }).format(new Date(value));
  } catch {
    return "--:--";
  }
}

function formatDate(value: string | null) {
  if (!value) return "";

  try {
    return new Intl.DateTimeFormat("es-MX", {
      weekday: "short",
      day: "2-digit",
      month: "short",
      timeZone: "America/Chihuahua",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatMoney(
  value: number | null,
  currency = "MXN"
) {
  if (value === null || value === undefined) {
    return "Sin cotización";
  }

  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${value.toLocaleString("es-MX")}`;
  }
}

function formatStatus(value: string | null) {
  if (!value) {
    return {
      label: "Pendiente",
      background: "rgba(245, 158, 11, .14)",
      color: "#fbbf24",
    };
  }

  const normalized = value.toLowerCase();

  if (
    normalized === "confirmed" ||
    normalized === "confirmada"
  ) {
    return {
      label: "Confirmada",
      background: "rgba(16, 185, 129, .14)",
      color: "#6ee7b7",
    };
  }

  if (
    normalized === "cancelled" ||
    normalized === "canceled" ||
    normalized === "cancelada"
  ) {
    return {
      label: "Cancelada",
      background: "rgba(244, 63, 94, .14)",
      color: "#fda4af",
    };
  }

  if (
    normalized === "completed" ||
    normalized === "completada"
  ) {
    return {
      label: "Completada",
      background: "rgba(59, 130, 246, .14)",
      color: "#93c5fd",
    };
  }

  return {
    label: "Pendiente",
    background: "rgba(245, 158, 11, .14)",
    color: "#fbbf24",
  };
}

const moduleVisuals: Record<string, ModuleVisual> = {
  appointments: {
    title: "Agenda y citas",
    description:
      "Reservaciones, horarios, disponibilidad y seguimiento.",
    icon: "◷",
    href: "/admin/appointments",
    accent: "#38bdf8",
  },

  customers: {
    title: "Clientes",
    description:
      "Historial, datos de contacto, notas y seguimiento.",
    icon: "◎",
    href: "/admin/customers",
    accent: "#a78bfa",
  },

  services: {
    title: "Servicios y precios",
    description:
      "Administra servicios, duración y precios.",
    icon: "✦",
    href: "/admin/services",
    accent: "#f472b6",
  },

  digital_card: {
    title: "Tarjeta digital",
    description:
      "Diseño, información pública y personalización premium.",
    icon: "▣",
    href: "/una-manita-de-gato",
    accent: "#22d3ee",
  },

  gallery: {
    title: "Galería",
    description:
      "Trabajos, imágenes, portafolio y contenido visual.",
    icon: "◈",
    href: "/admin/gallery",
    accent: "#fb7185",
  },

  google_calendar: {
    title: "Google Calendar",
    description:
      "Sincronización automática de citas y disponibilidad.",
    icon: "▦",
    href: "/admin/integrations",
    accent: "#60a5fa",
  },

  whatsapp: {
    title: "WhatsApp",
    description:
      "Confirmaciones, recordatorios y comunicación directa.",
    icon: "◉",
    href: "/admin/whatsapp",
    accent: "#4ade80",
  },

  nova_ai: {
    title: "NOVA IA",
    description:
      "Asistente inteligente para negocio, ventas y clientes.",
    icon: "✧",
    href: "/admin/nova",
    accent: "#c084fc",
  },

  deposits: {
    title: "Anticipos",
    description:
      "Apartados, depósitos y control de pagos previos.",
    icon: "$",
    href: "/admin/payments",
    accent: "#facc15",
  },

  customer_payments: {
    title: "Cobros",
    description:
      "Pagos directos al negocio y movimientos.",
    icon: "◫",
    href: "/admin/payments",
    accent: "#34d399",
  },

  home_service: {
    title: "Servicio a domicilio",
    description:
      "Cobro variable según ubicación y beneficio para grupos.",
    icon: "⌂",
    href: "/admin/delivery",
    accent: "#fb923c",
  },

  delivery_distance: {
    title: "Rutas y distancia",
    description:
      "Kilómetros, sugerencia de cobro y navegación.",
    icon: "⌖",
    href: "/admin/delivery",
    accent: "#2dd4bf",
  },

  quotes: {
    title: "Cotizaciones",
    description:
      "Genera presupuestos y propuestas para clientes.",
    icon: "≡",
    href: "/admin/quotes",
    accent: "#818cf8",
  },

  loyalty: {
    title: "Fidelización",
    description:
      "Puntos, recompensas y beneficios para clientes frecuentes.",
    icon: "★",
    href: "/admin/loyalty",
    accent: "#fbbf24",
  },

  promotions: {
    title: "Promociones",
    description:
      "Cupones, campañas y promociones especiales.",
    icon: "%",
    href: "/admin/promotions",
    accent: "#f472b6",
  },

  analytics: {
    title: "Analítica",
    description:
      "Citas, ventas, clientes y desempeño de la tarjeta.",
    icon: "↗",
    href: "/admin/analytics",
    accent: "#38bdf8",
  },

  employees: {
    title: "Equipo y empleados",
    description:
      "Roles, permisos y administración del personal.",
    icon: "♙",
    href: "/admin/team",
    accent: "#a78bfa",
  },

  reviews: {
    title: "Reseñas",
    description:
      "Opiniones de clientes y reputación del negocio.",
    icon: "☆",
    href: "/admin/reviews",
    accent: "#f59e0b",
  },

  social_links: {
    title: "Contacto y redes",
    description:
      "Instagram, WhatsApp, correo, Maps y enlaces.",
    icon: "↗",
    href: "/admin/social",
    accent: "#22d3ee",
  },
};

export default async function DashboardPage() {
  const supabase = getSupabaseAdmin();

  let databaseConnected = false;
  let business: BusinessData | null = null;
  let modules: BusinessModule[] = [];
  let appointments: AppointmentRow[] = [];

  let customersCount = 0;
  let appointmentsCount = 0;
  let todayAppointmentsCount = 0;
  let enabledModulesCount = 0;

  if (supabase) {
    const now = new Date();

    const chihuahuaDate = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Chihuahua",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    const startOfDay = new Date(
      `${chihuahuaDate}T00:00:00-06:00`
    );

    const endOfDay = new Date(
      `${chihuahuaDate}T23:59:59-06:00`
    );

    const [
      businessResult,
      modulesResult,
      customersResult,
      appointmentsCountResult,
      todayAppointmentsResult,
      appointmentsResult,
    ] = await Promise.all([
      supabase
        .from("businesses")
        .select("id, name, slug")
        .eq("id", BUSINESS_ID)
        .maybeSingle(),

      supabase
        .from("business_modules")
        .select("module_key, enabled, source, config")
        .eq("business_id", BUSINESS_ID)
        .eq("enabled", true)
        .order("module_key"),

      supabase
        .from("customers")
        .select("*", {
          count: "exact",
          head: true,
        })
        .eq("business_id", BUSINESS_ID),

      supabase
        .from("appointments")
        .select("*", {
          count: "exact",
          head: true,
        })
        .eq("business_id", BUSINESS_ID),

      supabase
        .from("appointments")
        .select("*", {
          count: "exact",
          head: true,
        })
        .eq("business_id", BUSINESS_ID)
        .gte("starts_at", startOfDay.toISOString())
        .lte("starts_at", endOfDay.toISOString()),

      supabase
        .from("appointments")
        .select(
          `
          id,
          customer_name,
          starts_at,
          ends_at,
          status,
          quoted_price,
          currency,
          home_service
          `
        )
        .eq("business_id", BUSINESS_ID)
        .gte("starts_at", now.toISOString())
        .order("starts_at", {
          ascending: true,
        })
        .limit(6),
    ]);

    if (!businessResult.error) {
      business = businessResult.data as BusinessData | null;
    } else {
      console.error(
        "Error business:",
        businessResult.error
      );
    }

    if (!modulesResult.error) {
      modules =
        (modulesResult.data ?? []) as BusinessModule[];

      enabledModulesCount = modules.length;
    } else {
      console.error(
        "Error business modules:",
        modulesResult.error
      );
    }

    if (!customersResult.error) {
      customersCount = customersResult.count ?? 0;
    } else {
      console.error(
        "Error customers:",
        customersResult.error
      );
    }

    if (!appointmentsCountResult.error) {
      appointmentsCount =
        appointmentsCountResult.count ?? 0;
    } else {
      console.error(
        "Error appointments count:",
        appointmentsCountResult.error
      );
    }

    if (!todayAppointmentsResult.error) {
      todayAppointmentsCount =
        todayAppointmentsResult.count ?? 0;
    } else {
      console.error(
        "Error today appointments:",
        todayAppointmentsResult.error
      );
    }

    if (!appointmentsResult.error) {
      appointments =
        (appointmentsResult.data ??
          []) as AppointmentRow[];
    } else {
      console.error(
        "Error appointments:",
        appointmentsResult.error
      );
    }

    databaseConnected =
      !businessResult.error &&
      !modulesResult.error &&
      !customersResult.error &&
      !appointmentsCountResult.error &&
      !todayAppointmentsResult.error &&
      !appointmentsResult.error;
  }

  const businessName =
    business?.name || "Una Manita de Gato";

  const visibleModules = modules
    .filter((module) => module.enabled)
    .map((module) => ({
      ...module,
      visual:
        moduleVisuals[module.module_key] || {
          title: module.module_key
            .replaceAll("_", " ")
            .replace(/\b\w/g, (letter) =>
              letter.toUpperCase()
            ),
          description:
            "Módulo activo en tu paquete CARDNOVAPRO.",
          icon: "◇",
          href: "#",
          accent: "#94a3b8",
        },
    }));

  const stats = [
    {
      title: "Citas hoy",
      value: todayAppointmentsCount.toString(),
      detail: "Agenda del día",
      icon: "◷",
      accent: "#38bdf8",
    },
    {
      title: "Clientes",
      value: customersCount.toString(),
      detail: "Base del negocio",
      icon: "◎",
      accent: "#a78bfa",
    },
    {
      title: "Citas registradas",
      value: appointmentsCount.toString(),
      detail: "Historial total",
      icon: "▦",
      accent: "#f472b6",
    },
    {
      title: "Módulos activos",
      value: enabledModulesCount.toString(),
      detail: "Paquete Premium",
      icon: "✦",
      accent: "#34d399",
    },
  ];

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at 85% 0%, rgba(88, 28, 135, .34), transparent 28%), radial-gradient(circle at 0% 35%, rgba(14, 116, 144, .16), transparent 30%), linear-gradient(180deg, #060914 0%, #080d1c 52%, #060914 100%)",
        color: "#ffffff",
        fontFamily:
          "Inter, Arial, Helvetica, sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "1480px",
          margin: "0 auto",
          padding: "34px 24px 70px",
        }}
      >
        <header
          style={{
            border:
              "1px solid rgba(148,163,184,.14)",
            borderRadius: "28px",
            padding: "26px 28px",
            background:
              "linear-gradient(135deg,rgba(15,23,42,.94),rgba(30,19,54,.90))",
            boxShadow:
              "0 24px 80px rgba(0,0,0,.28)",
            marginBottom: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "flex-start",
              flexWrap: "wrap",
              gap: "22px",
            }}
          >
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  marginBottom: "15px",
                }}
              >
                <span
                  style={{
                    padding: "7px 11px",
                    borderRadius: "999px",
                    background:
                      "linear-gradient(135deg,#7c3aed,#2563eb)",
                    fontSize: "11px",
                    fontWeight: 900,
                    letterSpacing: "1.6px",
                  }}
                >
                  CARDNOVAPRO
                </span>

                <span
                  style={{
                    color: "#94a3b8",
                    fontSize: "12px",
                    fontWeight: 700,
                  }}
                >
                  PANEL DE PROPIETARIO
                </span>
              </div>

              <h1
                style={{
                  margin: 0,
                  maxWidth: "780px",
                  fontSize:
                    "clamp(32px,5vw,58px)",
                  lineHeight: 1.02,
                  letterSpacing: "-2px",
                }}
              >
                {businessName}
              </h1>

              <p
                style={{
                  color: "#a5b4cc",
                  fontSize: "15px",
                  lineHeight: 1.7,
                  maxWidth: "680px",
                  margin: "15px 0 0",
                }}
              >
                Tu centro de operación inteligente para
                administrar citas, clientes, tarjeta
                digital, pagos, promociones, equipo y
                automatizaciones desde un solo lugar.
              </p>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: "12px",
              }}
            >
              <div
                style={{
                  padding: "11px 15px",
                  borderRadius: "14px",
                  border: databaseConnected
                    ? "1px solid rgba(52,211,153,.25)"
                    : "1px solid rgba(251,191,36,.25)",
                  background: databaseConnected
                    ? "rgba(16,185,129,.08)"
                    : "rgba(245,158,11,.08)",
                  color: databaseConnected
                    ? "#6ee7b7"
                    : "#fbbf24",
                  fontSize: "13px",
                  fontWeight: 700,
                }}
              >
                {databaseConnected
                  ? "● Plataforma conectada"
                  : "● Revisar conexión"}
              </div>

              <div
                style={{
                  color: "#94a3b8",
                  fontSize: "12px",
                }}
              >
                Plan Premium · {enabledModulesCount} módulos
                activos
              </div>
            </div>
          </div>
        </header>

        <section
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit,minmax(210px,1fr))",
            gap: "16px",
            marginBottom: "24px",
          }}
        >
          {stats.map((stat) => (
            <article
              key={stat.title}
              style={{
                position: "relative",
                overflow: "hidden",
                minHeight: "145px",
                padding: "20px",
                borderRadius: "22px",
                border:
                  "1px solid rgba(148,163,184,.13)",
                background:
                  "linear-gradient(145deg,rgba(15,23,42,.94),rgba(17,24,39,.75))",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  right: "-25px",
                  top: "-25px",
                  width: "95px",
                  height: "95px",
                  borderRadius: "50%",
                  background: stat.accent,
                  opacity: 0.08,
                  filter: "blur(8px)",
                }}
              />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <span
                  style={{
                    color: "#9caac1",
                    fontSize: "13px",
                    fontWeight: 700,
                  }}
                >
                  {stat.title}
                </span>

                <span
                  style={{
                    width: "38px",
                    height: "38px",
                    borderRadius: "12px",
                    display: "grid",
                    placeItems: "center",
                    background: `${stat.accent}18`,
                    color: stat.accent,
                    fontSize: "18px",
                  }}
                >
                  {stat.icon}
                </span>
              </div>

              <div
                style={{
                  fontSize: "34px",
                  fontWeight: 900,
                  marginTop: "18px",
                  letterSpacing: "-1px",
                }}
              >
                {stat.value}
              </div>

              <div
                style={{
                  color: "#71809c",
                  fontSize: "12px",
                  marginTop: "7px",
                }}
              >
                {stat.detail}
              </div>
            </article>
          ))}
        </section>

        <section
          style={{
            display: "grid",
            gridTemplateColumns:
              "minmax(0,1.7fr) minmax(300px,.8fr)",
            gap: "20px",
            marginBottom: "28px",
          }}
        >
          <article
            style={{
              borderRadius: "26px",
              border:
                "1px solid rgba(148,163,184,.13)",
              background:
                "rgba(11,18,34,.82)",
              padding: "24px",
              minWidth: 0,
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                gap: "15px",
                alignItems: "center",
                marginBottom: "18px",
              }}
            >
              <div>
                <div
                  style={{
                    color: "#38bdf8",
                    fontSize: "11px",
                    letterSpacing: "2px",
                    fontWeight: 900,
                    marginBottom: "6px",
                  }}
                >
                  AGENDA
                </div>

                <h2
                  style={{
                    margin: 0,
                    fontSize: "25px",
                  }}
                >
                  Próximas citas
                </h2>
              </div>

              <Link
                href="/admin/appointments"
                style={{
                  color: "#bae6fd",
                  textDecoration: "none",
                  fontSize: "12px",
                  fontWeight: 800,
                  padding: "10px 13px",
                  borderRadius: "12px",
                  background:
                    "rgba(56,189,248,.08)",
                  border:
                    "1px solid rgba(56,189,248,.15)",
                }}
              >
                Ver agenda →
              </Link>
            </div>

            {appointments.length === 0 ? (
              <div
                style={{
                  minHeight: "210px",
                  display: "grid",
                  placeItems: "center",
                  textAlign: "center",
                  borderRadius: "18px",
                  border:
                    "1px dashed rgba(148,163,184,.16)",
                  color: "#7f8da5",
                }}
              >
                <div>
                  <div
                    style={{
                      fontSize: "32px",
                      marginBottom: "10px",
                    }}
                  >
                    ◷
                  </div>
                  Todavía no hay próximas citas
                  registradas.
                </div>
              </div>
            ) : (
              <div>
                {appointments.map((appointment) => {
                  const status = formatStatus(
                    appointment.status
                  );

                  return (
                    <div
                      key={appointment.id}
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "90px minmax(0,1fr) auto",
                        alignItems: "center",
                        gap: "15px",
                        padding: "16px 4px",
                        borderTop:
                          "1px solid rgba(148,163,184,.09)",
                      }}
                    >
                      <div>
                        <div
                          style={{
                            color: "#7dd3fc",
                            fontWeight: 900,
                            fontSize: "15px",
                          }}
                        >
                          {formatTime(
                            appointment.starts_at
                          )}
                        </div>

                        <div
                          style={{
                            color: "#64748b",
                            fontSize: "10px",
                            marginTop: "4px",
                            textTransform: "capitalize",
                          }}
                        >
                          {formatDate(
                            appointment.starts_at
                          )}
                        </div>
                      </div>

                      <div
                        style={{
                          minWidth: 0,
                        }}
                      >
                        <div
                          style={{
                            fontWeight: 800,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {appointment.customer_name ||
                            "Cliente"}
                        </div>

                        <div
                          style={{
                            display: "flex",
                            gap: "10px",
                            flexWrap: "wrap",
                            color: "#71809c",
                            fontSize: "12px",
                            marginTop: "5px",
                          }}
                        >
                          <span>
                            {formatMoney(
                              appointment.quoted_price,
                              appointment.currency || "MXN"
                            )}
                          </span>

                          {appointment.home_service && (
                            <span>⌂ Domicilio</span>
                          )}
                        </div>
                      </div>

                      <span
                        style={{
                          padding: "7px 10px",
                          borderRadius: "999px",
                          background: status.background,
                          color: status.color,
                          fontSize: "11px",
                          fontWeight: 800,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {status.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </article>

          <aside
            style={{
              position: "relative",
              overflow: "hidden",
              borderRadius: "26px",
              padding: "25px",
              border:
                "1px solid rgba(192,132,252,.25)",
              background:
                "linear-gradient(155deg,rgba(88,28,135,.55),rgba(15,23,42,.98) 68%)",
              boxShadow:
                "0 22px 80px rgba(88,28,135,.14)",
            }}
          >
            <div
              style={{
                position: "absolute",
                width: "180px",
                height: "180px",
                borderRadius: "50%",
                background: "#7c3aed",
                opacity: 0.14,
                filter: "blur(45px)",
                right: "-60px",
                top: "-60px",
              }}
            />

            <div
              style={{
                width: "54px",
                height: "54px",
                borderRadius: "17px",
                display: "grid",
                placeItems: "center",
                background:
                  "linear-gradient(135deg,#a855f7,#2563eb)",
                boxShadow:
                  "0 12px 30px rgba(124,58,237,.28)",
                fontSize: "24px",
              }}
            >
              ✧
            </div>

            <div
              style={{
                color: "#d8b4fe",
                fontSize: "11px",
                letterSpacing: "2px",
                fontWeight: 900,
                marginTop: "21px",
              }}
            >
              NOVA IA
            </div>

            <h2
              style={{
                margin: "8px 0 10px",
                fontSize: "28px",
              }}
            >
              Tu asistente de negocio
            </h2>

            <p
              style={{
                color: "#b5bfd1",
                lineHeight: 1.65,
                fontSize: "14px",
              }}
            >
              NOVA podrá ayudarte a crear tu tarjeta,
              responder clientes, analizar citas,
              recomendar promociones y detectar
              oportunidades para tu negocio.
            </p>

            <div
              style={{
                display: "grid",
                gap: "8px",
                marginTop: "18px",
              }}
            >
              {[
                "Asistente de ventas",
                "Constructor de tarjeta",
                "Asistente de citas",
                "Consejero del negocio",
              ].map((item) => (
                <div
                  key={item}
                  style={{
                    padding: "10px 12px",
                    borderRadius: "12px",
                    background:
                      "rgba(255,255,255,.045)",
                    color: "#d8ddea",
                    fontSize: "12px",
                  }}
                >
                  ✦ {item}
                </div>
              ))}
            </div>

            <Link
              href="/admin/nova"
              style={{
                marginTop: "20px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                boxSizing: "border-box",
                padding: "13px 16px",
                borderRadius: "14px",
                textDecoration: "none",
                color: "#ffffff",
                fontWeight: 900,
                fontSize: "13px",
                background:
                  "linear-gradient(135deg,#9333ea,#2563eb)",
              }}
            >
              Abrir NOVA IA ✧
            </Link>
          </aside>
        </section>

        <section>
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "20px",
              flexWrap: "wrap",
              marginBottom: "18px",
            }}
          >
            <div>
              <div
                style={{
                  color: "#a78bfa",
                  fontWeight: 900,
                  fontSize: "11px",
                  letterSpacing: "2px",
                  marginBottom: "7px",
                }}
              >
                CENTRO DE CONTROL
              </div>

              <h2
                style={{
                  margin: 0,
                  fontSize: "29px",
                }}
              >
                Tus herramientas
              </h2>

              <p
                style={{
                  color: "#74829a",
                  margin: "7px 0 0",
                  fontSize: "13px",
                }}
              >
                Solo aparecen los módulos activos en tu
                paquete.
              </p>
            </div>

            <span
              style={{
                color: "#64748b",
                fontSize: "12px",
              }}
            >
              {visibleModules.length} herramientas disponibles
            </span>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit,minmax(235px,1fr))",
              gap: "15px",
            }}
          >
            {visibleModules.map(
              ({ module_key, visual }) => (
                <Link
                  key={module_key}
                  href={visual.href}
                  style={{
                    textDecoration: "none",
                    color: "inherit",
                  }}
                >
                  <article
                    style={{
                      minHeight: "175px",
                      height: "100%",
                      boxSizing: "border-box",
                      padding: "19px",
                      borderRadius: "20px",
                      border:
                        "1px solid rgba(148,163,184,.12)",
                      background:
                        "linear-gradient(145deg,rgba(15,23,42,.96),rgba(11,17,31,.92))",
                      position: "relative",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        display: "grid",
                        placeItems: "center",
                        borderRadius: "13px",
                        background: `${visual.accent}15`,
                        color: visual.accent,
                        fontSize: "19px",
                      }}
                    >
                      {visual.icon}
                    </div>

                    <h3
                      style={{
                        margin: "15px 0 7px",
                        fontSize: "16px",
                      }}
                    >
                      {visual.title}
                    </h3>

                    <p
                      style={{
                        margin: 0,
                        color: "#7f8da5",
                        fontSize: "12px",
                        lineHeight: 1.55,
                      }}
                    >
                      {visual.description}
                    </p>

                    <div
                      style={{
                        marginTop: "14px",
                        color: visual.accent,
                        fontWeight: 900,
                        fontSize: "11px",
                      }}
                    >
                      Abrir módulo →
                    </div>
                  </article>
                </Link>
              )
            )}
          </div>
        </section>

        <footer
          style={{
            marginTop: "34px",
            paddingTop: "20px",
            borderTop:
              "1px solid rgba(148,163,184,.09)",
            display: "flex",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "10px",
            color: "#536078",
            fontSize: "11px",
          }}
        >
          <span>
            CARDNOVAPRO · Plataforma inteligente para negocios
          </span>

          <span>
            {business?.slug
              ? `cardnovapro.app/${business.slug}`
              : "Panel Premium"}
          </span>
        </footer>
      </div>
    </main>
  );
}