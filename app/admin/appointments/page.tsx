import Link from "next/link";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

const BUSINESS_ID =
  "dff8a7a9-c581-408d-b6e4-1127274e2799";

type AppointmentRow = {
  id: string;
  business_id: string;
  service_id: string | null;
  customer_id: string | null;

  customer_name: string;
  customer_email: string | null;
  customer_phone: string | null;

  starts_at: string;
  ends_at: string;

  status: string;
  source: string;

  notes: string | null;
  staff_notes: string | null;

  quoted_price: number | null;
  currency: string;

  home_service: boolean;
  home_service_address: string | null;
  home_service_fee: number | null;

  google_calendar_event_id: string | null;
  confirmation_token: string;

  cancelled_at: string | null;
  cancellation_reason: string | null;

  created_at: string;
  updated_at: string;
};

type ServiceRow = {
  id: string;
  name: string;
};

type GoogleConnectionRow = {
  google_email: string | null;
  google_account_id: string | null;
  calendar_name: string | null;
  calendar_id: string | null;
  connected_at: string | null;
};

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "America/Chihuahua",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatShortDate(value: string) {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      timeZone: "America/Chihuahua",
    }).format(new Date(value));
  } catch {
    return "";
  }
}

function formatTime(value: string) {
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

function formatMoney(
  value: number | null,
  currency = "MXN"
) {
  if (value === null || value === undefined) {
    return "Sin precio";
  }

  try {
    return new Intl.NumberFormat("es-MX", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(value);
  } catch {
    return `$${value}`;
  }
}

function getStatus(status: string | null) {
  const value = (status || "pending").toLowerCase();

  if (value === "confirmed") {
    return {
      label: "Confirmada",
      color: "#6ee7b7",
      background: "rgba(16,185,129,.12)",
      border: "rgba(16,185,129,.25)",
    };
  }

  if (value === "completed") {
    return {
      label: "Completada",
      color: "#93c5fd",
      background: "rgba(59,130,246,.12)",
      border: "rgba(59,130,246,.25)",
    };
  }

  if (value === "cancelled") {
    return {
      label: "Cancelada",
      color: "#fda4af",
      background: "rgba(244,63,94,.12)",
      border: "rgba(244,63,94,.25)",
    };
  }

  if (value === "no_show") {
    return {
      label: "No asistió",
      color: "#c4b5fd",
      background: "rgba(139,92,246,.12)",
      border: "rgba(139,92,246,.25)",
    };
  }

  return {
    label: "Pendiente",
    color: "#fcd34d",
    background: "rgba(245,158,11,.12)",
    border: "rgba(245,158,11,.25)",
  };
}

function cleanPhone(phone: string | null) {
  if (!phone) return "";

  return phone.replace(/\D/g, "");
}

export default async function AppointmentsPage() {
  const supabase = getSupabaseAdmin();

  let appointments: AppointmentRow[] = [];
  let services: ServiceRow[] = [];

  let googleConnected = false;

  let googleEmail: string | null = null;
  let googleAccountId: string | null = null;
  let calendarName: string | null = null;
  let calendarId: string | null = null;
  let connectedAt: string | null = null;

  let databaseConnected = false;

  if (supabase) {
    const [
      appointmentsResult,
      servicesResult,
      googleConnectionResult,
    ] = await Promise.all([
      supabase
        .from("appointments")
        .select(
          `
            id,
            business_id,
            service_id,
            customer_id,
            customer_name,
            customer_email,
            customer_phone,
            starts_at,
            ends_at,
            status,
            source,
            notes,
            staff_notes,
            quoted_price,
            currency,
            home_service,
            home_service_address,
            home_service_fee,
            google_calendar_event_id,
            confirmation_token,
            cancelled_at,
            cancellation_reason,
            created_at,
            updated_at
          `
        )
        .eq("business_id", BUSINESS_ID)
        .order("starts_at", {
          ascending: true,
        }),

      supabase
        .from("services")
        .select("id, name")
        .eq("business_id", BUSINESS_ID),

      supabase
        .from("google_calendar_connections")
        .select(
          `
            google_email,
            google_account_id,
            calendar_name,
            calendar_id,
            connected_at
          `
        )
        .eq("business_id", BUSINESS_ID)
        .maybeSingle(),
    ]);

    if (appointmentsResult.error) {
      console.error(
        "Error appointments:",
        appointmentsResult.error
      );
    } else {
      appointments =
        (appointmentsResult.data ??
          []) as AppointmentRow[];
    }

    if (servicesResult.error) {
      console.error(
        "Error services:",
        servicesResult.error
      );
    } else {
      services =
        (servicesResult.data ??
          []) as ServiceRow[];
    }

    databaseConnected =
      !appointmentsResult.error &&
      !servicesResult.error;

    if (googleConnectionResult.error) {
      console.error(
        "Error Google Calendar connection:",
        googleConnectionResult.error
      );
    }

    if (
      !googleConnectionResult.error &&
      googleConnectionResult.data
    ) {
      const connection =
        googleConnectionResult.data as GoogleConnectionRow;

      googleConnected = true;

      googleEmail =
        connection.google_email ?? null;

      googleAccountId =
        connection.google_account_id ?? null;

      calendarName =
        connection.calendar_name ?? null;

      calendarId =
        connection.calendar_id ?? null;

      connectedAt =
        connection.connected_at ?? null;
    }
  }

  const now = new Date();

  const upcoming = appointments.filter(
    (appointment) =>
      new Date(appointment.starts_at) >= now &&
      appointment.status !== "cancelled"
  );

  const pending = appointments.filter(
    (appointment) =>
      appointment.status === "pending"
  );

  const completed = appointments.filter(
    (appointment) =>
      appointment.status === "completed"
  );

  const homeServiceCount = appointments.filter(
    (appointment) =>
      appointment.home_service
  ).length;

  const syncedAppointments =
    appointments.filter(
      (appointment) =>
        Boolean(
          appointment.google_calendar_event_id
        )
    ).length;

  const serviceName = (
    serviceId: string | null
  ) => {
    if (!serviceId) {
      return "Servicio por definir";
    }

    return (
      services.find(
        (service) =>
          service.id === serviceId
      )?.name || "Servicio"
    );
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at 90% 0%,rgba(124,58,237,.28),transparent 28%),radial-gradient(circle at 0% 45%,rgba(14,165,233,.12),transparent 30%),linear-gradient(180deg,#060914,#080d1c 55%,#060914)",
        color: "#ffffff",
        fontFamily:
          "Inter,Arial,Helvetica,sans-serif",
      }}
    >
      <div
        style={{
          maxWidth: "1450px",
          margin: "0 auto",
          padding: "30px 24px 70px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent:
              "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "15px",
            marginBottom: "22px",
          }}
        >
          <Link
            href="/admin/dashboard"
            style={{
              textDecoration: "none",
              color: "#94a3b8",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            ← Volver al panel
          </Link>

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
              justifyContent: "flex-end",
            }}
          >
            <div
              style={{
                padding: "9px 14px",
                borderRadius: "999px",

                border: databaseConnected
                  ? "1px solid rgba(56,189,248,.25)"
                  : "1px solid rgba(244,63,94,.25)",

                background: databaseConnected
                  ? "rgba(56,189,248,.08)"
                  : "rgba(244,63,94,.08)",

                color: databaseConnected
                  ? "#7dd3fc"
                  : "#fda4af",

                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              {databaseConnected
                ? "● Base de datos conectada"
                : "● Revisar base de datos"}
            </div>

            <div
              style={{
                padding: "9px 14px",
                borderRadius: "999px",

                border: googleConnected
                  ? "1px solid rgba(52,211,153,.25)"
                  : "1px solid rgba(251,191,36,.25)",

                background: googleConnected
                  ? "rgba(16,185,129,.08)"
                  : "rgba(245,158,11,.08)",

                color: googleConnected
                  ? "#6ee7b7"
                  : "#fbbf24",

                fontSize: "12px",
                fontWeight: 800,
              }}
            >
              {googleConnected
                ? "● Google conectado"
                : "● Google sin conectar"}
            </div>
          </div>
        </div>

        <section
          style={{
            marginBottom: "20px",
            padding: "22px",
            borderRadius: "22px",

            background: googleConnected
              ? "linear-gradient(135deg,rgba(6,78,59,.20),rgba(15,23,42,.90))"
              : "linear-gradient(135deg,rgba(120,53,15,.18),rgba(15,23,42,.90))",

            border: googleConnected
              ? "1px solid rgba(16,185,129,.20)"
              : "1px solid rgba(245,158,11,.20)",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent:
                "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "18px",
            }}
          >
            <div
              style={{
                minWidth: 0,
              }}
            >
              <div
                style={{
                  color: googleConnected
                    ? "#6ee7b7"
                    : "#fbbf24",
                  fontSize: "11px",
                  fontWeight: 900,
                  letterSpacing: "1.7px",
                  marginBottom: "7px",
                }}
              >
                GOOGLE CALENDAR
              </div>

              <h2
                style={{
                  margin: 0,
                  fontSize: "22px",
                }}
              >
                {googleConnected
                  ? "Calendario conectado"
                  : "Calendario sin conectar"}
              </h2>

              <p
                style={{
                  color: "#8290a8",
                  fontSize: "12px",
                  lineHeight: 1.6,
                  margin:
                    "8px 0 0",
                }}
              >
                {googleConnected
                  ? "CARDNOVAPRO puede sincronizar las citas de este negocio con Google Calendar."
                  : "Conecta la cuenta de Google Calendar que utilizará este negocio para administrar sus citas."}
              </p>
            </div>

            <div>
              {googleConnected ? (
                <form
                  action="/api/google/calendar/disconnect"
                  method="post"
                >
                  <button
                    type="submit"
                    style={{
                      border:
                        "1px solid rgba(244,63,94,.30)",

                      background:
                        "rgba(244,63,94,.10)",

                      color: "#fda4af",

                      padding:
                        "12px 17px",

                      borderRadius:
                        "12px",

                      cursor: "pointer",

                      fontWeight: 900,

                      fontSize: "12px",
                    }}
                  >
                    Desconectar Google
                  </button>
                </form>
              ) : (
                <a
                  href="/api/google/calendar/connect"
                  style={{
                    display:
                      "inline-block",

                    textDecoration:
                      "none",

                    background:
                      "linear-gradient(135deg,#2563eb,#7c3aed)",

                    color: "#ffffff",

                    padding:
                      "13px 18px",

                    borderRadius:
                      "12px",

                    fontWeight: 900,

                    fontSize: "12px",

                    boxShadow:
                      "0 12px 35px rgba(37,99,235,.20)",
                  }}
                >
                  Conectar Google Calendar
                </a>
              )}
            </div>
          </div>

          {googleConnected && (
            <div
              style={{
                display: "grid",

                gridTemplateColumns:
                  "repeat(auto-fit,minmax(190px,1fr))",

                gap: "10px",

                marginTop: "18px",
              }}
            >
              <div
                style={{
                  padding: "13px",
                  borderRadius: "14px",
                  background:
                    "rgba(255,255,255,.025)",
                  border:
                    "1px solid rgba(148,163,184,.10)",
                }}
              >
                <div
                  style={{
                    color: "#64748b",
                    fontSize: "9px",
                    fontWeight: 900,
                    letterSpacing: "1px",
                    marginBottom: "5px",
                  }}
                >
                  CUENTA GOOGLE
                </div>

                <div
                  style={{
                    color: "#e2e8f0",
                    fontSize: "12px",
                    fontWeight: 700,
                    wordBreak:
                      "break-word",
                  }}
                >
                  {googleEmail ||
                    "Cuenta autorizada"}
                </div>
              </div>

              <div
                style={{
                  padding: "13px",
                  borderRadius: "14px",
                  background:
                    "rgba(255,255,255,.025)",
                  border:
                    "1px solid rgba(148,163,184,.10)",
                }}
              >
                <div
                  style={{
                    color: "#64748b",
                    fontSize: "9px",
                    fontWeight: 900,
                    letterSpacing: "1px",
                    marginBottom: "5px",
                  }}
                >
                  CALENDARIO
                </div>

                <div
                  style={{
                    color: "#e2e8f0",
                    fontSize: "12px",
                    fontWeight: 700,
                    wordBreak:
                      "break-word",
                  }}
                >
                  {calendarName ||
                    calendarId ||
                    "Principal"}
                </div>
              </div>

              <div
                style={{
                  padding: "13px",
                  borderRadius: "14px",
                  background:
                    "rgba(255,255,255,.025)",
                  border:
                    "1px solid rgba(148,163,184,.10)",
                }}
              >
                <div
                  style={{
                    color: "#64748b",
                    fontSize: "9px",
                    fontWeight: 900,
                    letterSpacing: "1px",
                    marginBottom: "5px",
                  }}
                >
                  CITAS SINCRONIZADAS
                </div>

                <div
                  style={{
                    color: "#6ee7b7",
                    fontSize: "12px",
                    fontWeight: 900,
                  }}
                >
                  {syncedAppointments}
                </div>
              </div>

              {googleAccountId && (
                <div
                  style={{
                    padding: "13px",
                    borderRadius: "14px",
                    background:
                      "rgba(255,255,255,.025)",
                    border:
                      "1px solid rgba(148,163,184,.10)",
                  }}
                >
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: "9px",
                      fontWeight: 900,
                      letterSpacing:
                        "1px",
                      marginBottom:
                        "5px",
                    }}
                  >
                    GOOGLE ACCOUNT
                  </div>

                  <div
                    style={{
                      color: "#94a3b8",
                      fontSize: "10px",
                      wordBreak:
                        "break-word",
                    }}
                  >
                    {googleAccountId}
                  </div>
                </div>
              )}

              {connectedAt && (
                <div
                  style={{
                    padding: "13px",
                    borderRadius: "14px",
                    background:
                      "rgba(255,255,255,.025)",
                    border:
                      "1px solid rgba(148,163,184,.10)",
                  }}
                >
                  <div
                    style={{
                      color: "#64748b",
                      fontSize: "9px",
                      fontWeight: 900,
                      letterSpacing:
                        "1px",
                      marginBottom:
                        "5px",
                    }}
                  >
                    ESTADO
                  </div>

                  <div
                    style={{
                      color: "#6ee7b7",
                      fontSize: "11px",
                      fontWeight: 900,
                    }}
                  >
                    ✓ Autorizado
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        <section
          style={{
            position: "relative",
            overflow: "hidden",
            padding: "32px",
            borderRadius: "28px",
            border:
              "1px solid rgba(148,163,184,.14)",
            background:
              "linear-gradient(135deg,rgba(15,23,42,.98),rgba(64,28,110,.55))",
            marginBottom: "20px",
          }}
        >
          <div
            style={{
              position: "absolute",
              right: "-80px",
              top: "-100px",
              width: "300px",
              height: "300px",
              borderRadius: "50%",
              background: "#7c3aed",
              filter: "blur(75px)",
              opacity: 0.25,
            }}
          />

          <div
            style={{
              position: "relative",
              zIndex: 2,
            }}
          >
            <div
              style={{
                color: "#a78bfa",
                fontSize: "11px",
                fontWeight: 900,
                letterSpacing: "2px",
                marginBottom: "10px",
              }}
            >
              UNA MANITA DE GATO · AGENDA
            </div>

            <h1
              style={{
                margin: 0,
                fontSize:
                  "clamp(34px,5vw,58px)",
                letterSpacing: "-2px",
              }}
            >
              Agenda inteligente
            </h1>

            <p
              style={{
                maxWidth: "760px",
                color: "#a5b4cc",
                lineHeight: 1.65,
                marginBottom: 0,
                fontSize: "14px",
              }}
            >
              Consulta citas, clientes, horarios,
              servicios, anticipos, domicilio y
              seguimiento desde un solo lugar.
            </p>
          </div>
        </section>

        <section
          style={{
            display: "grid",

            gridTemplateColumns:
              "repeat(auto-fit,minmax(190px,1fr))",

            gap: "14px",

            marginBottom: "24px",
          }}
        >
          {[
            {
              label: "Todas las citas",
              value: appointments.length,
              detail: "Historial",
              color: "#38bdf8",
            },

            {
              label: "Próximas",
              value: upcoming.length,
              detail: "Por atender",
              color: "#a78bfa",
            },

            {
              label: "Pendientes",
              value: pending.length,
              detail: "Por confirmar",
              color: "#fbbf24",
            },

            {
              label: "Completadas",
              value: completed.length,
              detail: "Finalizadas",
              color: "#34d399",
            },

            {
              label: "A domicilio",
              value: homeServiceCount,
              detail: "Servicios externos",
              color: "#fb923c",
            },
          ].map((stat) => (
            <article
              key={stat.label}
              style={{
                padding: "20px",

                borderRadius:
                  "20px",

                background:
                  "rgba(15,23,42,.86)",

                border:
                  "1px solid rgba(148,163,184,.12)",
              }}
            >
              <span
                style={{
                  color: "#8998b1",
                  fontSize: "12px",
                  fontWeight: 700,
                }}
              >
                {stat.label}
              </span>

              <div
                style={{
                  fontSize: "32px",
                  fontWeight: 900,
                  marginTop: "13px",
                  color: stat.color,
                }}
              >
                {stat.value}
              </div>

              <div
                style={{
                  color: "#596780",
                  fontSize: "11px",
                  marginTop: "5px",
                }}
              >
                {stat.detail}
              </div>
            </article>
          ))}
        </section>

        <section
          style={{
            borderRadius: "26px",

            border:
              "1px solid rgba(148,163,184,.12)",

            background:
              "rgba(9,15,29,.82)",

            padding: "22px",
          }}
        >
          <div
            style={{
              display: "flex",

              justifyContent:
                "space-between",

              alignItems:
                "flex-end",

              flexWrap: "wrap",

              gap: "15px",

              marginBottom:
                "18px",
            }}
          >
            <div>
              <div
                style={{
                  color: "#38bdf8",
                  fontSize: "11px",
                  fontWeight: 900,
                  letterSpacing:
                    "2px",
                  marginBottom:
                    "6px",
                }}
              >
                RESERVACIONES
              </div>

              <h2
                style={{
                  margin: 0,
                  fontSize: "27px",
                }}
              >
                Todas las citas
              </h2>
            </div>

            <div
              style={{
                fontSize: "12px",
                color: "#64748b",
              }}
            >
              {appointments.length}{" "}
              {appointments.length ===
              1
                ? "registro"
                : "registros"}
            </div>
          </div>

          {appointments.length ===
          0 ? (
            <div
              style={{
                minHeight: "300px",

                display: "grid",

                placeItems:
                  "center",

                textAlign:
                  "center",

                color:
                  "#74829a",

                border:
                  "1px dashed rgba(148,163,184,.15)",

                borderRadius:
                  "20px",
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: "44px",
                    marginBottom:
                      "12px",
                  }}
                >
                  ◷
                </div>

                <strong>
                  Todavía no hay citas registradas
                </strong>

                <div
                  style={{
                    fontSize:
                      "12px",

                    marginTop:
                      "7px",
                  }}
                >
                  Cuando un cliente reserve,
                  aparecerá aquí automáticamente.
                </div>
              </div>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gap: "14px",
              }}
            >
              {appointments.map(
                (
                  appointment
                ) => {
                  const status =
                    getStatus(
                      appointment.status
                    );

                  const phone =
                    cleanPhone(
                      appointment.customer_phone
                    );

                  const whatsappMessage =
                    encodeURIComponent(
                      `Hola ${appointment.customer_name}, te contactamos de Una Manita de Gato respecto a tu cita del ${formatDate(
                        appointment.starts_at
                      )} a las ${formatTime(
                        appointment.starts_at
                      )}.`
                    );

                  const whatsappUrl =
                    phone
                      ? `https://wa.me/52${phone}?text=${whatsappMessage}`
                      : "";

                  const googleMapsUrl =
                    appointment.home_service_address
                      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                          appointment.home_service_address
                        )}`
                      : "";

                  return (
                    <article
                      key={
                        appointment.id
                      }
                      style={{
                        display:
                          "grid",

                        gridTemplateColumns:
                          "100px minmax(0,1fr) auto",

                        gap: "18px",

                        alignItems:
                          "stretch",

                        padding:
                          "18px",

                        borderRadius:
                          "20px",

                        border:
                          "1px solid rgba(148,163,184,.11)",

                        background:
                          "linear-gradient(145deg,rgba(15,23,42,.92),rgba(11,17,31,.92))",
                      }}
                    >
                      <div
                        style={{
                          borderRadius:
                            "16px",

                          background:
                            "rgba(56,189,248,.07)",

                          border:
                            "1px solid rgba(56,189,248,.12)",

                          display:
                            "grid",

                          placeItems:
                            "center",

                          textAlign:
                            "center",

                          padding:
                            "12px 7px",
                        }}
                      >
                        <div
                          style={{
                            color:
                              "#7dd3fc",

                            fontSize:
                              "13px",

                            fontWeight:
                              900,

                            textTransform:
                              "capitalize",
                          }}
                        >
                          {formatShortDate(
                            appointment.starts_at
                          )}
                        </div>

                        <div
                          style={{
                            fontSize:
                              "18px",

                            fontWeight:
                              900,

                            marginTop:
                              "5px",
                          }}
                        >
                          {formatTime(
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
                            display:
                              "flex",

                            alignItems:
                              "center",

                            gap: "9px",

                            flexWrap:
                              "wrap",
                          }}
                        >
                          <h3
                            style={{
                              margin:
                                0,

                              fontSize:
                                "18px",
                            }}
                          >
                            {
                              appointment.customer_name
                            }
                          </h3>

                          <span
                            style={{
                              padding:
                                "5px 9px",

                              borderRadius:
                                "999px",

                              background:
                                status.background,

                              border: `1px solid ${status.border}`,

                              color:
                                status.color,

                              fontSize:
                                "10px",

                              fontWeight:
                                900,
                            }}
                          >
                            {
                              status.label
                            }
                          </span>

                          {appointment.home_service && (
                            <span
                              style={{
                                padding:
                                  "5px 9px",

                                borderRadius:
                                  "999px",

                                background:
                                  "rgba(251,146,60,.10)",

                                color:
                                  "#fdba74",

                                fontSize:
                                  "10px",

                                fontWeight:
                                  800,
                              }}
                            >
                              ⌂ Domicilio
                            </span>
                          )}

                          {appointment.google_calendar_event_id && (
                            <span
                              style={{
                                padding:
                                  "5px 9px",

                                borderRadius:
                                  "999px",

                                background:
                                  "rgba(16,185,129,.08)",

                                border:
                                  "1px solid rgba(16,185,129,.15)",

                                color:
                                  "#6ee7b7",

                                fontSize:
                                  "10px",

                                fontWeight:
                                  800,
                              }}
                            >
                              ✓ Calendar
                            </span>
                          )}
                        </div>

                        <div
                          style={{
                            color:
                              "#a78bfa",

                            fontSize:
                              "12px",

                            fontWeight:
                              800,

                            marginTop:
                              "7px",
                          }}
                        >
                          {serviceName(
                            appointment.service_id
                          )}
                        </div>

                        <div
                          style={{
                            display:
                              "flex",

                            flexWrap:
                              "wrap",

                            gap:
                              "8px 18px",

                            color:
                              "#75839b",

                            fontSize:
                              "11px",

                            marginTop:
                              "10px",
                          }}
                        >
                          {appointment.customer_phone && (
                            <span>
                              ☎{" "}
                              {
                                appointment.customer_phone
                              }
                            </span>
                          )}

                          {appointment.customer_email && (
                            <span>
                              ✉{" "}
                              {
                                appointment.customer_email
                              }
                            </span>
                          )}

                          <span>
                            ◷ Termina{" "}
                            {formatTime(
                              appointment.ends_at
                            )}
                          </span>

                          <span>
                            Origen:{" "}
                            {appointment.source ||
                              "card"}
                          </span>
                        </div>

                        {appointment.home_service &&
                          appointment.home_service_address && (
                            <div
                              style={{
                                marginTop:
                                  "12px",

                                padding:
                                  "10px 12px",

                                borderRadius:
                                  "12px",

                                background:
                                  "rgba(251,146,60,.06)",

                                color:
                                  "#c8a98e",

                                fontSize:
                                  "11px",
                              }}
                            >
                              ⌖{" "}
                              {
                                appointment.home_service_address
                              }
                            </div>
                          )}

                        {appointment.notes && (
                          <div
                            style={{
                              marginTop:
                                "10px",

                              color:
                                "#8a98ad",

                              fontSize:
                                "11px",

                              fontStyle:
                                "italic",
                            }}
                          >
                            Nota del cliente:{" "}
                            {
                              appointment.notes
                            }
                          </div>
                        )}
                      </div>

                      <div
                        style={{
                          minWidth:
                            "175px",

                          display:
                            "flex",

                          flexDirection:
                            "column",

                          justifyContent:
                            "space-between",

                          alignItems:
                            "flex-end",

                          gap: "15px",
                        }}
                      >
                        <div
                          style={{
                            textAlign:
                              "right",
                          }}
                        >
                          <div
                            style={{
                              fontSize:
                                "20px",

                              fontWeight:
                                900,

                              color:
                                "#ffffff",
                            }}
                          >
                            {formatMoney(
                              appointment.quoted_price,
                              appointment.currency
                            )}
                          </div>

                          {appointment.home_service_fee !==
                            null && (
                            <div
                              style={{
                                color:
                                  "#fb923c",

                                fontSize:
                                  "10px",

                                marginTop:
                                  "5px",
                              }}
                            >
                              Domicilio:{" "}
                              {formatMoney(
                                appointment.home_service_fee,
                                appointment.currency
                              )}
                            </div>
                          )}
                        </div>

                        <div
                          style={{
                            display:
                              "flex",

                            gap: "7px",

                            flexWrap:
                              "wrap",

                            justifyContent:
                              "flex-end",
                          }}
                        >
                          <Link
                            href={`/admin/appointments/${appointment.id}`}
                            style={{
                              textDecoration:
                                "none",

                              padding:
                                "8px 11px",

                              borderRadius:
                                "10px",

                              background:
                                "linear-gradient(135deg,rgba(124,58,237,.25),rgba(56,189,248,.16))",

                              border:
                                "1px solid rgba(167,139,250,.25)",

                              color:
                                "#ddd6fe",

                              fontSize:
                                "10px",

                              fontWeight:
                                900,
                            }}
                          >
                            Ver detalle →
                          </Link>

                          {phone && (
                            <a
                              href={
                                whatsappUrl
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{
                                textDecoration:
                                  "none",

                                padding:
                                  "8px 11px",

                                borderRadius:
                                  "10px",

                                background:
                                  "rgba(34,197,94,.11)",

                                border:
                                  "1px solid rgba(34,197,94,.18)",

                                color:
                                  "#86efac",

                                fontSize:
                                  "10px",

                                fontWeight:
                                  900,
                              }}
                            >
                              WhatsApp
                            </a>
                          )}

                          {appointment.home_service &&
                            appointment.home_service_address &&
                            googleMapsUrl && (
                              <a
                                href={
                                  googleMapsUrl
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                style={{
                                  textDecoration:
                                    "none",

                                  padding:
                                    "8px 11px",

                                  borderRadius:
                                    "10px",

                                  background:
                                    "rgba(56,189,248,.09)",

                                  border:
                                    "1px solid rgba(56,189,248,.16)",

                                  color:
                                    "#7dd3fc",

                                  fontSize:
                                    "10px",

                                  fontWeight:
                                    900,
                                }}
                              >
                                Abrir ruta
                              </a>
                            )}
                        </div>
                      </div>
                    </article>
                  );
                }
              )}
            </div>
          )}
        </section>

        <footer
          style={{
            marginTop: "25px",

            display: "flex",

            justifyContent:
              "space-between",

            gap: "12px",

            flexWrap: "wrap",

            paddingTop: "18px",

            borderTop:
              "1px solid rgba(148,163,184,.08)",

            color: "#526078",

            fontSize: "11px",
          }}
        >
          <span>
            CARDNOVAPRO · Gestión inteligente de citas
          </span>

          <span>
            UNA MANITA DE GATO
          </span>
        </footer>
      </div>
    </main>
  );
}