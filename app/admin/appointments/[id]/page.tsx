import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getSupabaseAdmin } from "../../../../lib/supabase-admin";
import { syncAppointmentToGoogleCalendar } from "../../../../lib/google-calendar";

type Appointment = {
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

  cancelled_at: string | null;
  cancellation_reason: string | null;

  created_at: string;
  updated_at: string;
};

type Service = {
  id: string;
  name: string;
};

type GoogleCalendarConnection = {
  id: string;
  business_id: string;
  calendar_id: string | null;
  connected_at: string | null;
  expires_at: string | null;
};

const ALLOWED_STATUSES = [
  "pending",
  "confirmed",
  "completed",
  "cancelled",
  "no_show",
] as const;

function formatDate(value: string) {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "America/Chihuahua",
    }).format(new Date(value));
  } catch {
    return "Fecha no disponible";
  }
}

function formatTime(value: string) {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "America/Chihuahua",
    }).format(new Date(value));
  } catch {
    return "--:--";
  }
}

function toLocalInputValue(value: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "America/Chihuahua",
    }).formatToParts(new Date(value));

    const get = (type: string) =>
      parts.find((part) => part.type === type)?.value || "";

    return `${get("year")}-${get("month")}-${get("day")}T${get(
      "hour"
    )}:${get("minute")}`;
  } catch {
    return "";
  }
}

function localChihuahuaToISO(value: string) {
  if (!value) return null;

  return new Date(`${value}:00-06:00`).toISOString();
}

function money(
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

function statusLabel(status: string) {
  const labels: Record<string, string> = {
    pending: "Pendiente",
    confirmed: "Confirmada",
    completed: "Completada",
    cancelled: "Cancelada",
    no_show: "No asistió",
  };

  return labels[status] ?? status;
}

function statusAppearance(status: string) {
  if (status === "confirmed") {
    return {
      color: "#6ee7b7",
      background: "rgba(16,185,129,.12)",
      border: "rgba(16,185,129,.28)",
    };
  }

  if (status === "completed") {
    return {
      color: "#93c5fd",
      background: "rgba(59,130,246,.12)",
      border: "rgba(59,130,246,.28)",
    };
  }

  if (status === "cancelled") {
    return {
      color: "#fda4af",
      background: "rgba(244,63,94,.12)",
      border: "rgba(244,63,94,.28)",
    };
  }

  if (status === "no_show") {
    return {
      color: "#c4b5fd",
      background: "rgba(139,92,246,.12)",
      border: "rgba(139,92,246,.28)",
    };
  }

  return {
    color: "#fcd34d",
    background: "rgba(245,158,11,.12)",
    border: "rgba(245,158,11,.28)",
  };
}

function cleanPhone(value: string | null) {
  if (!value) return "";
  return value.replace(/\D/g, "");
}

const fieldStyle = {
  width: "100%",
  boxSizing: "border-box" as const,
  borderRadius: "12px",
  border: "1px solid rgba(148,163,184,.16)",
  background: "rgba(3,8,20,.55)",
  color: "#ffffff",
  padding: "12px 13px",
  fontFamily: "inherit",
  outline: "none",
};

const labelStyle = {
  display: "block",
  color: "#71819f",
  fontSize: "10px",
  fontWeight: 800,
  letterSpacing: "1px",
  marginBottom: "7px",
};

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return (
      <main
        style={{
          minHeight: "100vh",
          background: "#070b18",
          color: "#fff",
          padding: "40px",
          fontFamily: "Arial, sans-serif",
        }}
      >
        No fue posible conectar CARDNOVAPRO con Supabase.
      </main>
    );
  }

  /*
   * ==========================================================
   * CARGAR CITA
   * ==========================================================
   */

  const { data, error } = await supabase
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
        cancelled_at,
        cancellation_reason,
        created_at,
        updated_at
      `
    )
    .eq("id", id)
    .single();

  if (error || !data) {
    console.error("Error cargando cita:", error);
    notFound();
  }

  const appointment = data as Appointment;

  /*
   * ==========================================================
   * CARGAR SERVICIO
   * ==========================================================
   */

  let service: Service | null = null;

  if (appointment.service_id) {
    const serviceResult = await supabase
      .from("services")
      .select("id, name")
      .eq("id", appointment.service_id)
      .maybeSingle();

    if (!serviceResult.error && serviceResult.data) {
      service = serviceResult.data as Service;
    }
  }

  /*
   * ==========================================================
   * COMPROBAR CONEXIÓN REAL CON GOOGLE CALENDAR
   * ==========================================================
   */

  const calendarResult = await supabase
    .from("google_calendar_connections")
    .select(
      `
        id,
        business_id,
        calendar_id,
        connected_at,
        expires_at
      `
    )
    .eq("business_id", appointment.business_id)
    .maybeSingle();

  if (calendarResult.error) {
    console.error(
      "Error comprobando Google Calendar:",
      calendarResult.error
    );
  }

  const calendarConnection =
    calendarResult.data as GoogleCalendarConnection | null;

  const googleConnected = Boolean(calendarConnection);

  const appointmentSynced = Boolean(
    appointment.google_calendar_event_id
  );

  /*
   * ==========================================================
   * SERVER ACTION 1
   * CAMBIAR ESTADO
   * ==========================================================
   */

  async function updateStatus(formData: FormData) {
    "use server";

    const admin = getSupabaseAdmin();

    if (!admin) {
      throw new Error("No fue posible conectar con Supabase.");
    }

    const rawStatus = String(
      formData.get("status") ?? ""
    );

    if (
      !ALLOWED_STATUSES.includes(
        rawStatus as (typeof ALLOWED_STATUSES)[number]
      )
    ) {
      throw new Error("Estado no válido.");
    }

    const updateData: {
      status: string;
      updated_at: string;
      cancelled_at?: string | null;
    } = {
      status: rawStatus,
      updated_at: new Date().toISOString(),
    };

    updateData.cancelled_at =
      rawStatus === "cancelled"
        ? new Date().toISOString()
        : null;

    const { error: updateError } = await admin
      .from("appointments")
      .update(updateData)
      .eq("id", id);

    if (updateError) {
      console.error(
        "Error actualizando estado:",
        updateError
      );

      throw new Error(
        "No se pudo actualizar el estado."
      );
    }

    revalidatePath(`/admin/appointments/${id}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/dashboard");

    redirect(`/admin/appointments/${id}`);
  }

  /*
   * ==========================================================
   * SERVER ACTION 2
   * GUARDAR INFORMACIÓN COMPLETA
   * ==========================================================
   */

  async function saveAppointment(formData: FormData) {
    "use server";

    const admin = getSupabaseAdmin();

    if (!admin) {
      throw new Error("No fue posible conectar con Supabase.");
    }

    const startsInput = String(
      formData.get("starts_at") ?? ""
    );

    const endsInput = String(
      formData.get("ends_at") ?? ""
    );

    const startsAt =
      localChihuahuaToISO(startsInput);

    const endsAt =
      localChihuahuaToISO(endsInput);

    if (!startsAt || !endsAt) {
      throw new Error(
        "Debes indicar fecha y horario."
      );
    }

    if (
      new Date(endsAt).getTime() <=
      new Date(startsAt).getTime()
    ) {
      throw new Error(
        "La hora de finalización debe ser posterior al inicio."
      );
    }

    const quotedPriceRaw = String(
      formData.get("quoted_price") ?? ""
    ).trim();

    const homeFeeRaw = String(
      formData.get("home_service_fee") ?? ""
    ).trim();

    const quotedPrice =
      quotedPriceRaw === ""
        ? null
        : Number(quotedPriceRaw);

    const homeServiceFee =
      homeFeeRaw === ""
        ? null
        : Number(homeFeeRaw);

    if (
      quotedPrice !== null &&
      Number.isNaN(quotedPrice)
    ) {
      throw new Error("Precio inválido.");
    }

    if (
      homeServiceFee !== null &&
      Number.isNaN(homeServiceFee)
    ) {
      throw new Error(
        "Costo de domicilio inválido."
      );
    }

    const homeService =
      formData.get("home_service") === "on";

    const notes = String(
      formData.get("notes") ?? ""
    ).trim();

    const staffNotes = String(
      formData.get("staff_notes") ?? ""
    ).trim();

    const address = String(
      formData.get("home_service_address") ?? ""
    ).trim();

    const { error: updateError } = await admin
      .from("appointments")
      .update({
        starts_at: startsAt,
        ends_at: endsAt,

        notes: notes || null,
        staff_notes: staffNotes || null,

        quoted_price: quotedPrice,

        home_service: homeService,

        home_service_address:
          homeService && address
            ? address
            : null,

        home_service_fee:
          homeService
            ? homeServiceFee
            : null,

        updated_at: new Date().toISOString(),
      })
      .eq("id", id);

    if (updateError) {
      console.error(
        "Error guardando cita:",
        updateError
      );

      throw new Error(
        "No se pudieron guardar los cambios."
      );
    }

    try {
      await syncAppointmentToGoogleCalendar(id);
    } catch (syncError) {
      console.error(
        "Error sincronizando con Google Calendar:",
        syncError
      );
    }

    revalidatePath(`/admin/appointments/${id}`);
    revalidatePath("/admin/appointments");
    revalidatePath("/admin/dashboard");

    redirect(`/admin/appointments/${id}`);
  }

  const appearance =
    statusAppearance(appointment.status);

  const phone =
    cleanPhone(appointment.customer_phone);

  const whatsappMessage =
    encodeURIComponent(
      `Hola ${appointment.customer_name}, te contactamos de Una Manita de Gato respecto a tu cita del ${formatDate(
        appointment.starts_at
      )} a las ${formatTime(
        appointment.starts_at
      )}.`
    );

  const whatsappUrl = phone
    ? `https://wa.me/52${phone}?text=${whatsappMessage}`
    : "";

  const mapsUrl =
    appointment.home_service_address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
          appointment.home_service_address
        )}`
      : "";

  return (
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(circle at 88% 0%,rgba(124,58,237,.30),transparent 28%),radial-gradient(circle at 0% 45%,rgba(14,165,233,.11),transparent 30%),linear-gradient(180deg,#060914,#080d1d 58%,#060914)",
        color: "#ffffff",
        fontFamily:
          "Inter,Arial,Helvetica,sans-serif",
        padding: "30px 22px 70px",
      }}
    >
      <div
        style={{
          maxWidth: "1280px",
          margin: "0 auto",
        }}
      >
        {/* TOP */}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "22px",
          }}
        >
          <Link
            href="/admin/appointments"
            style={{
              textDecoration: "none",
              color: "#9eb0d4",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            ← Volver a la agenda
          </Link>

          <div
            style={{
              display: "flex",
              gap: "8px",
              flexWrap: "wrap",
            }}
          >
            {googleConnected && (
              <span
                style={{
                  padding: "8px 13px",
                  borderRadius: "999px",
                  background: "rgba(16,185,129,.10)",
                  border:
                    "1px solid rgba(16,185,129,.25)",
                  color: "#6ee7b7",
                  fontSize: "11px",
                  fontWeight: 900,
                }}
              >
                ● Google conectado
              </span>
            )}

            <span
              style={{
                padding: "8px 13px",
                borderRadius: "999px",
                background:
                  appearance.background,
                border: `1px solid ${appearance.border}`,
                color: appearance.color,
                fontSize: "11px",
                fontWeight: 900,
              }}
            >
              {statusLabel(appointment.status)}
            </span>
          </div>
        </div>

        {/* HERO */}

        <section
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: "28px",
            padding: "34px",
            border:
              "1px solid rgba(148,163,184,.13)",
            background:
              "linear-gradient(135deg,rgba(15,23,42,.98),rgba(62,34,123,.62))",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              position: "absolute",
              width: "350px",
              height: "350px",
              borderRadius: "50%",
              background: "#7c3aed",
              filter: "blur(90px)",
              opacity: 0.23,
              right: "-80px",
              top: "-120px",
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
                marginBottom: "9px",
              }}
            >
              CARDNOVAPRO · DETALLE DE CITA
            </div>

            <h1
              style={{
                margin: 0,
                fontSize:
                  "clamp(36px,5vw,58px)",
                letterSpacing: "-1.8px",
              }}
            >
              {appointment.customer_name}
            </h1>

            <p
              style={{
                color: "#a5b4cc",
                marginBottom: 0,
                marginTop: "10px",
              }}
            >
              {formatDate(
                appointment.starts_at
              )}{" "}
              ·{" "}
              {formatTime(
                appointment.starts_at
              )}{" "}
              –{" "}
              {formatTime(
                appointment.ends_at
              )}
            </p>
          </div>
        </section>

        {/* SUMMARY */}

        <section
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit,minmax(245px,1fr))",
            gap: "14px",
            marginBottom: "18px",
          }}
        >
          <article
            style={{
              padding: "22px",
              borderRadius: "20px",
              background:
                "rgba(15,23,42,.88)",
              border:
                "1px solid rgba(148,163,184,.12)",
            }}
          >
            <small
              style={{
                color: "#8190ac",
                fontWeight: 800,
              }}
            >
              ESTADO
            </small>

            <h2
              style={{
                margin: "10px 0 6px",
                color: appearance.color,
              }}
            >
              {statusLabel(
                appointment.status
              )}
            </h2>

            <span
              style={{
                color: "#6f7e97",
                fontSize: "12px",
              }}
            >
              Estado actual
            </span>
          </article>

          <article
            style={{
              padding: "22px",
              borderRadius: "20px",
              background:
                "rgba(15,23,42,.88)",
              border:
                "1px solid rgba(148,163,184,.12)",
            }}
          >
            <small
              style={{
                color: "#8190ac",
                fontWeight: 800,
              }}
            >
              PRECIO
            </small>

            <h2
              style={{
                margin: "10px 0 6px",
              }}
            >
              {money(
                appointment.quoted_price,
                appointment.currency
              )}
            </h2>

            <span
              style={{
                color: "#fb923c",
                fontSize: "12px",
              }}
            >
              Domicilio:{" "}
              {money(
                appointment.home_service_fee,
                appointment.currency
              )}
            </span>
          </article>

          <article
            style={{
              padding: "22px",
              borderRadius: "20px",
              background:
                "rgba(15,23,42,.88)",
              border:
                "1px solid rgba(148,163,184,.12)",
            }}
          >
            <small
              style={{
                color: "#8190ac",
                fontWeight: 800,
              }}
            >
              CONTACTO
            </small>

            <h3
              style={{
                margin: "11px 0 6px",
              }}
            >
              {appointment.customer_phone ||
                "Sin teléfono"}
            </h3>

            <span
              style={{
                color: "#7d8ba5",
                fontSize: "12px",
                wordBreak: "break-word",
              }}
            >
              {appointment.customer_email ||
                "Sin correo"}
            </span>
          </article>

          <article
            style={{
              padding: "22px",
              borderRadius: "20px",
              background:
                "rgba(15,23,42,.88)",
              border:
                "1px solid rgba(148,163,184,.12)",
            }}
          >
            <small
              style={{
                color: "#8190ac",
                fontWeight: 800,
              }}
            >
              SERVICIO
            </small>

            <h3
              style={{
                margin: "11px 0 6px",
              }}
            >
              {service?.name ||
                "Servicio por definir"}
            </h3>

            <span
              style={{
                color: "#7d8ba5",
                fontSize: "12px",
              }}
            >
              Origen:{" "}
              {appointment.source || "card"}
            </span>
          </article>
        </section>

        {/* STATUS ACTIONS */}

        <section
          style={{
            background:
              "linear-gradient(145deg,rgba(18,28,59,.96),rgba(35,22,72,.90))",
            border:
              "1px solid rgba(124,58,237,.24)",
            borderRadius: "24px",
            padding: "25px",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              color: "#a78bfa",
              fontSize: "11px",
              fontWeight: 900,
              letterSpacing: "2px",
              marginBottom: "7px",
            }}
          >
            CONTROL DE RESERVACIÓN
          </div>

          <h2 style={{ marginTop: 0 }}>
            Estado de la cita
          </h2>

          <p
            style={{
              color: "#8795ae",
              fontSize: "13px",
            }}
          >
            Selecciona el estado correcto. El cambio se
            guarda directamente en Supabase.
          </p>

          <div
            style={{
              display: "flex",
              gap: "9px",
              flexWrap: "wrap",
              marginTop: "18px",
            }}
          >
            {[
              {
                value: "confirmed",
                label: "✓ Confirmar",
                color: "#6ee7b7",
              },
              {
                value: "completed",
                label: "✓ Completar",
                color: "#93c5fd",
              },
              {
                value: "pending",
                label: "◷ Pendiente",
                color: "#fcd34d",
              },
              {
                value: "no_show",
                label: "No asistió",
                color: "#c4b5fd",
              },
              {
                value: "cancelled",
                label: "× Cancelar",
                color: "#fda4af",
              },
            ].map((item) => (
              <form
                key={item.value}
                action={updateStatus}
              >
                <input
                  type="hidden"
                  name="status"
                  value={item.value}
                />

                <button
                  type="submit"
                  style={{
                    border:
                      "1px solid rgba(148,163,184,.18)",
                    background:
                      appointment.status ===
                      item.value
                        ? "rgba(255,255,255,.12)"
                        : "rgba(255,255,255,.045)",
                    color: item.color,
                    padding: "11px 15px",
                    borderRadius: "12px",
                    cursor: "pointer",
                    fontWeight: 800,
                  }}
                >
                  {item.label}
                </button>
              </form>
            ))}
          </div>
        </section>

        {/* EDIT APPOINTMENT */}

        <form action={saveAppointment}>
          <section
            style={{
              background:
                "rgba(9,17,35,.92)",
              border:
                "1px solid rgba(148,163,184,.12)",
              borderRadius: "24px",
              padding: "26px",
              marginBottom: "18px",
            }}
          >
            <div
              style={{
                color: "#38bdf8",
                fontSize: "11px",
                fontWeight: 900,
                letterSpacing: "2px",
                marginBottom: "7px",
              }}
            >
              ADMINISTRAR CITA
            </div>

            <h2 style={{ marginTop: 0 }}>
              Fecha, horario y servicio
            </h2>

            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit,minmax(240px,1fr))",
                gap: "16px",
                marginTop: "22px",
              }}
            >
              <div>
                <label style={labelStyle}>
                  INICIO
                </label>

                <input
                  type="datetime-local"
                  name="starts_at"
                  required
                  defaultValue={toLocalInputValue(
                    appointment.starts_at
                  )}
                  style={fieldStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>
                  FINALIZA
                </label>

                <input
                  type="datetime-local"
                  name="ends_at"
                  required
                  defaultValue={toLocalInputValue(
                    appointment.ends_at
                  )}
                  style={fieldStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>
                  PRECIO DEL SERVICIO
                </label>

                <input
                  type="number"
                  name="quoted_price"
                  min="0"
                  step="1"
                  defaultValue={
                    appointment.quoted_price ??
                    ""
                  }
                  placeholder="Ej. 300"
                  style={fieldStyle}
                />
              </div>

              <div>
                <label style={labelStyle}>
                  CARGO A DOMICILIO
                </label>

                <input
                  type="number"
                  name="home_service_fee"
                  min="0"
                  step="1"
                  defaultValue={
                    appointment.home_service_fee ??
                    ""
                  }
                  placeholder="Ej. 50"
                  style={fieldStyle}
                />
              </div>
            </div>

            <div
              style={{
                marginTop: "22px",
                padding: "18px",
                borderRadius: "16px",
                background:
                  "rgba(251,146,60,.05)",
                border:
                  "1px solid rgba(251,146,60,.12)",
              }}
            >
              <label
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  cursor: "pointer",
                  color: "#fdba74",
                  fontWeight: 800,
                  fontSize: "13px",
                }}
              >
                <input
                  type="checkbox"
                  name="home_service"
                  defaultChecked={
                    appointment.home_service
                  }
                />

                Servicio a domicilio
              </label>

              <div style={{ marginTop: "14px" }}>
                <label style={labelStyle}>
                  DIRECCIÓN
                </label>

                <input
                  name="home_service_address"
                  defaultValue={
                    appointment.home_service_address ??
                    ""
                  }
                  placeholder="Calle, número, colonia..."
                  style={fieldStyle}
                />
              </div>
            </div>

            <div style={{ marginTop: "22px" }}>
              <label style={labelStyle}>
                NOTAS DEL CLIENTE
              </label>

              <textarea
                name="notes"
                rows={3}
                defaultValue={
                  appointment.notes ?? ""
                }
                placeholder="Indicaciones proporcionadas por el cliente..."
                style={{
                  ...fieldStyle,
                  resize: "vertical",
                  lineHeight: 1.5,
                }}
              />
            </div>

            <div style={{ marginTop: "18px" }}>
              <label style={labelStyle}>
                NOTAS INTERNAS DEL NEGOCIO
              </label>

              <textarea
                name="staff_notes"
                rows={4}
                defaultValue={
                  appointment.staff_notes ?? ""
                }
                placeholder="Ej. Confirmar anticipo, diseño especial, preferencia del cliente..."
                style={{
                  ...fieldStyle,
                  resize: "vertical",
                  lineHeight: 1.5,
                }}
              />
            </div>

            <button
              type="submit"
              style={{
                marginTop: "20px",
                border:
                  "1px solid rgba(56,189,248,.25)",
                background:
                  "linear-gradient(135deg,#2563eb,#7c3aed)",
                color: "#ffffff",
                padding: "13px 20px",
                borderRadius: "13px",
                cursor: "pointer",
                fontWeight: 900,
                boxShadow:
                  "0 12px 35px rgba(37,99,235,.18)",
              }}
            >
              Guardar cambios
            </button>
          </section>
        </form>

        {/* CONTACTO */}

        <section
          style={{
            background:
              "rgba(9,17,35,.92)",
            border:
              "1px solid rgba(148,163,184,.12)",
            borderRadius: "24px",
            padding: "25px",
            marginBottom: "18px",
          }}
        >
          <div
            style={{
              color: "#34d399",
              fontSize: "11px",
              fontWeight: 900,
              letterSpacing: "2px",
              marginBottom: "7px",
            }}
          >
            CONTACTO DIRECTO
          </div>

          <h2 style={{ marginTop: 0 }}>
            Cliente y ubicación
          </h2>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
              marginTop: "18px",
            }}
          >
            {phone && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  textDecoration: "none",
                  background:
                    "rgba(34,197,94,.11)",
                  border:
                    "1px solid rgba(34,197,94,.20)",
                  color: "#86efac",
                  padding: "11px 15px",
                  borderRadius: "12px",
                  fontSize: "12px",
                  fontWeight: 900,
                }}
              >
                WhatsApp
              </a>
            )}

            {appointment.home_service &&
              appointment.home_service_address &&
              mapsUrl && (
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    textDecoration:
                      "none",
                    background:
                      "rgba(56,189,248,.10)",
                    border:
                      "1px solid rgba(56,189,248,.20)",
                    color: "#7dd3fc",
                    padding:
                      "11px 15px",
                    borderRadius:
                      "12px",
                    fontSize: "12px",
                    fontWeight: 900,
                  }}
                >
                  Abrir ruta en Google Maps
                </a>
              )}
          </div>
        </section>

        {/* GOOGLE CALENDAR Y PAGOS */}

        <section
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(auto-fit,minmax(260px,1fr))",
            gap: "14px",
            marginBottom: "18px",
          }}
        >
          <article
            style={{
              background:
                "rgba(9,17,35,.92)",
              border: googleConnected
                ? "1px solid rgba(16,185,129,.22)"
                : "1px solid rgba(245,158,11,.22)",
              borderRadius: "20px",
              padding: "22px",
            }}
          >
            <small style={labelStyle}>
              GOOGLE CALENDAR
            </small>

            <h3
              style={{
                margin: "8px 0",
                color: googleConnected
                  ? "#6ee7b7"
                  : "#fcd34d",
              }}
            >
              {googleConnected
                ? "✓ Cuenta conectada"
                : "Sin conexión"}
            </h3>

            {googleConnected ? (
              <>
                <p
                  style={{
                    color: "#8aa0a0",
                    fontSize: "12px",
                    lineHeight: 1.5,
                    marginBottom: "14px",
                  }}
                >
                  El negocio está autorizado para usar Google
                  Calendar.
                </p>

                <div
                  style={{
                    padding: "12px 13px",
                    borderRadius: "12px",
                    background: appointmentSynced
                      ? "rgba(16,185,129,.08)"
                      : "rgba(245,158,11,.08)",
                    border: appointmentSynced
                      ? "1px solid rgba(16,185,129,.16)"
                      : "1px solid rgba(245,158,11,.16)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "10px",
                      color: "#71819f",
                      fontWeight: 900,
                      letterSpacing: "1px",
                      marginBottom: "5px",
                    }}
                  >
                    ESTA CITA
                  </div>

                  <strong
                    style={{
                      color: appointmentSynced
                        ? "#6ee7b7"
                        : "#fcd34d",
                      fontSize: "13px",
                    }}
                  >
                    {appointmentSynced
                      ? "✓ Sincronizada con Calendar"
                      : "Pendiente de sincronizar"}
                  </strong>
                </div>
              </>
            ) : (
              <p
                style={{
                  color: "#77859d",
                  fontSize: "12px",
                  lineHeight: 1.5,
                  marginBottom: 0,
                }}
              >
                Google Calendar todavía no está conectado con
                este negocio.
              </p>
            )}
          </article>

          <article
            style={{
              background:
                "rgba(9,17,35,.92)",
              border:
                "1px solid rgba(148,163,184,.12)",
              borderRadius: "20px",
              padding: "22px",
            }}
          >
            <small style={labelStyle}>
              ANTICIPO / PAGO
            </small>

            <h3
              style={{
                margin: "8px 0",
                color: "#a78bfa",
              }}
            >
              Preparado para integración
            </h3>

            <p
              style={{
                color: "#77859d",
                fontSize: "12px",
                lineHeight: 1.5,
                marginBottom: 0,
              }}
            >
              Aquí conectaremos el anticipo y los pagos
              directos del negocio cuando configuremos sus
              datos de cobro.
            </p>
          </article>
        </section>

        <footer
          style={{
            marginTop: "24px",
            paddingTop: "18px",
            borderTop:
              "1px solid rgba(148,163,184,.08)",
            display: "flex",
            justifyContent:
              "space-between",
            flexWrap: "wrap",
            gap: "12px",
            color: "#526078",
            fontSize: "11px",
          }}
        >
          <span>
            CARDNOVAPRO · Gestión inteligente de citas
          </span>

          <span>UNA MANITA DE GATO</span>
        </footer>
      </div>
    </main>
  );
}