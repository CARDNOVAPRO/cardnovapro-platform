import { getSupabaseAdmin } from "./supabase-admin";

export async function syncAppointmentToGoogleCalendar(
  appointmentId: string
) {
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    throw new Error("No fue posible conectar con Supabase.");
  }

  // Alias no-null para evitar errores de TypeScript
  // dentro de funciones internas.
  const db = supabase;

  const {
    data: appointment,
    error: appointmentError,
  } = await db
    .from("appointments")
    .select(
      `
        id,
        business_id,
        customer_name,
        customer_email,
        customer_phone,
        starts_at,
        ends_at,
        notes,
        home_service,
        home_service_address,
        google_calendar_event_id
      `
    )
    .eq("id", appointmentId)
    .single();

  if (appointmentError || !appointment) {
    throw new Error("No se encontró la cita.");
  }

  // Alias no-null para que TypeScript mantenga
  // la validación dentro de createEvent().
  const currentAppointment = appointment;

  const {
    data: connection,
    error: connectionError,
  } = await db
    .from("google_calendar_connections")
    .select(
      `
        access_token,
        refresh_token,
        expires_at,
        calendar_id
      `
    )
    .eq(
      "business_id",
      currentAppointment.business_id
    )
    .single();

  if (connectionError || !connection) {
    throw new Error(
      "No hay conexión de Google Calendar para este negocio."
    );
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      "Faltan GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET."
    );
  }

  let accessToken = connection.access_token;

  const expiresAt = connection.expires_at
    ? new Date(connection.expires_at).getTime()
    : 0;

  const shouldRefresh =
    !accessToken ||
    expiresAt <= Date.now() + 60_000;

  if (shouldRefresh) {
    if (!connection.refresh_token) {
      throw new Error(
        "No existe refresh_token."
      );
    }

    const refreshResponse = await fetch(
      "https://oauth2.googleapis.com/token",
      {
        method: "POST",
        headers: {
          "Content-Type":
            "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token:
            connection.refresh_token,
          grant_type: "refresh_token",
        }),
        cache: "no-store",
      }
    );

    const refreshData =
      await refreshResponse.json();

    if (!refreshResponse.ok) {
      console.error(
        "Error renovando token:",
        refreshData
      );

      throw new Error(
        "No se pudo renovar el token de Google."
      );
    }

    accessToken = refreshData.access_token;

    const newExpiresAt = new Date(
      Date.now() +
        (refreshData.expires_in ?? 3600) *
          1000
    ).toISOString();

    const { error: tokenUpdateError } =
      await db
        .from(
          "google_calendar_connections"
        )
        .update({
          access_token: accessToken,
          expires_at: newExpiresAt,
          updated_at:
            new Date().toISOString(),
        })
        .eq(
          "business_id",
          currentAppointment.business_id
        );

    if (tokenUpdateError) {
      console.error(
        "Error guardando token renovado:",
        tokenUpdateError
      );
    }
  }

  if (!accessToken) {
    throw new Error(
      "No hay access_token disponible para Google Calendar."
    );
  }

  const calendarId =
    connection.calendar_id || "primary";

  const event = {
    summary: `Cita - ${currentAppointment.customer_name}`,

    description: [
      currentAppointment.customer_phone
        ? `Teléfono: ${currentAppointment.customer_phone}`
        : "",

      currentAppointment.customer_email
        ? `Correo: ${currentAppointment.customer_email}`
        : "",

      currentAppointment.notes
        ? `Notas: ${currentAppointment.notes}`
        : "",
    ]
      .filter(Boolean)
      .join("\n"),

    location:
      currentAppointment.home_service &&
      currentAppointment.home_service_address
        ? currentAppointment.home_service_address
        : undefined,

    start: {
      dateTime:
        currentAppointment.starts_at,
      timeZone: "America/Chihuahua",
    },

    end: {
      dateTime: currentAppointment.ends_at,
      timeZone: "America/Chihuahua",
    },
  };

  const baseEventsUrl =
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
      calendarId
    )}/events`;

  const existingEventId =
    currentAppointment.google_calendar_event_id;

  async function createEvent() {
    const response = await fetch(
      baseEventsUrl,
      {
        method: "POST",
        headers: {
          Authorization:
            `Bearer ${accessToken}`,
          "Content-Type":
            "application/json",
        },
        body: JSON.stringify(event),
        cache: "no-store",
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error(
        "Error creando evento:",
        data
      );

      throw new Error(
        "Google Calendar no pudo crear el evento."
      );
    }

    const { error: updateError } =
      await db
        .from("appointments")
        .update({
          google_calendar_event_id:
            data.id,
          updated_at:
            new Date().toISOString(),
        })
        .eq(
          "id",
          currentAppointment.id
        );

    if (updateError) {
      throw new Error(
        "El evento se creó en Google, pero no se pudo guardar el nuevo ID en Supabase."
      );
    }

    console.log(
      "Google Calendar: evento creado.",
      data.id
    );

    return {
      ok: true,
      eventId: data.id,
      htmlLink: data.htmlLink,
      wasUpdate: false,
      recreated: Boolean(existingEventId),
    };
  }

  if (!existingEventId) {
    return createEvent();
  }

  const patchUrl =
    `${baseEventsUrl}/${encodeURIComponent(
      existingEventId
    )}`;

  const patchResponse = await fetch(
    patchUrl,
    {
      method: "PATCH",
      headers: {
        Authorization:
          `Bearer ${accessToken}`,
        "Content-Type":
          "application/json",
      },
      body: JSON.stringify(event),
      cache: "no-store",
    }
  );

  const patchData =
    await patchResponse.json();

  if (patchResponse.ok) {
    console.log(
      "Google Calendar: evento actualizado.",
      patchData.id
    );

    return {
      ok: true,
      eventId: patchData.id,
      htmlLink: patchData.htmlLink,
      wasUpdate: true,
      recreated: false,
    };
  }

  console.error(
    "Error actualizando evento:",
    patchResponse.status,
    patchData
  );

  if (patchResponse.status === 404) {
    console.warn(
      "El evento guardado ya no existe en Google Calendar. Se creará nuevamente."
    );

    return createEvent();
  }

  throw new Error(
    "Google Calendar no pudo actualizar el evento."
  );
}