import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  getSupabaseAdmin,
} from "../../../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type RescheduleBody = {
  starts_at?: unknown;
  ends_at?: unknown;
};

function cleanString(value: unknown) {
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

export async function POST(
  request: NextRequest,
  context: RouteContext
) {
  try {
    /*
     * ==========================================
     * 1. OBTENER ID
     * ==========================================
     */

    const { id } =
      await context.params;

    const appointmentId =
      cleanString(id);

    if (!appointmentId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Falta el ID de la cita.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * ==========================================
     * 2. LEER NUEVA FECHA Y HORA
     * ==========================================
     */

    let body: RescheduleBody;

    try {
      body =
        (await request.json()) as RescheduleBody;
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El cuerpo JSON es invÃ¡lido.",
        },
        {
          status: 400,
        }
      );
    }

    const startsAt =
      cleanString(
        body.starts_at
      );

    const endsAt =
      cleanString(
        body.ends_at
      );

    if (
      !startsAt ||
      !endsAt
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Debes enviar starts_at y ends_at.",
        },
        {
          status: 400,
        }
      );
    }

    const startDate =
      new Date(startsAt);

    const endDate =
      new Date(endsAt);

    if (
      Number.isNaN(
        startDate.getTime()
      ) ||
      Number.isNaN(
        endDate.getTime()
      )
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "La fecha u hora enviada no es vÃ¡lida.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      endDate.getTime() <=
      startDate.getTime()
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "La hora de finalizaciÃ³n debe ser posterior al inicio.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * ==========================================
     * 3. CONECTAR SUPABASE
     * ==========================================
     */

    const supabase =
      getSupabaseAdmin();

    if (!supabase) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible conectar con Supabase.",
        },
        {
          status: 500,
        }
      );
    }

    const db =
      supabase;

    /*
     * ==========================================
     * 4. LEER CITA ACTUAL
     * ==========================================
     */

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
          status,
          notes,
          home_service,
          home_service_address,
          google_calendar_event_id
        `
      )
      .eq(
        "id",
        appointmentId
      )
      .maybeSingle();

    if (appointmentError) {
      console.error(
        "Reschedule lookup error:",
        appointmentError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible consultar la cita.",
        },
        {
          status: 500,
        }
      );
    }

    if (!appointment) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "La cita no existe.",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * ==========================================
     * 5. NO REPROGRAMAR CANCELADAS
     * ==========================================
     */

    if (
      appointment.status ===
      "cancelled"
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No se puede reprogramar una cita cancelada.",
        },
        {
          status: 409,
        }
      );
    }

    /*
     * ==========================================
     * 6. BUSCAR CONFLICTOS
     * ==========================================
     *
     * Evitamos que exista otra cita activa
     * cruzÃ¡ndose con el nuevo horario.
     * ==========================================
     */

    const {
      data: conflicts,
      error: conflictError,
    } = await db
      .from("appointments")
      .select(
        `
          id,
          customer_name,
          starts_at,
          ends_at,
          status
        `
      )
      .eq(
        "business_id",
        appointment.business_id
      )
      .neq(
        "id",
        appointment.id
      )
      .neq(
        "status",
        "cancelled"
      )
      .lt(
        "starts_at",
        endDate.toISOString()
      )
      .gt(
        "ends_at",
        startDate.toISOString()
      );

    if (conflictError) {
      console.error(
        "Conflict lookup error:",
        conflictError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible verificar disponibilidad.",
        },
        {
          status: 500,
        }
      );
    }

    if (
      conflicts &&
      conflicts.length > 0
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El nuevo horario ya estÃ¡ ocupado.",
          conflicts,
        },
        {
          status: 409,
        }
      );
    }

    /*
     * ==========================================
     * 7. ACTUALIZAR CITA EN SUPABASE
     * ==========================================
     */

    const updatedAt =
      new Date().toISOString();

    const {
      data: updatedAppointment,
      error: updateError,
    } = await db
      .from("appointments")
      .update({
        starts_at:
          startDate.toISOString(),

        ends_at:
          endDate.toISOString(),

        updated_at:
          updatedAt,
      })
      .eq(
        "id",
        appointment.id
      )
      .select(
        `
          id,
          business_id,
          customer_name,
          starts_at,
          ends_at,
          status,
          google_calendar_event_id,
          updated_at
        `
      )
      .single();

    if (
      updateError ||
      !updatedAppointment
    ) {
      console.error(
        "Reschedule update error:",
        updateError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible reprogramar la cita en CARDNOVAPRO.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * ==========================================
     * 8. RESULTADO GOOGLE
     * ==========================================
     */

    const googleCalendar = {
      attempted: false,
      updated: false,
      recreated: false,
      eventId:
        appointment.google_calendar_event_id as
          | string
          | null,
      error:
        null as string | null,
    };

    /*
     * ==========================================
     * 9. SI NO HAY EVENTO GOOGLE
     * ==========================================
     */

    if (
      !appointment.google_calendar_event_id
    ) {
      return NextResponse.json(
        {
          ok: true,
          warning: true,
          message:
            "Cita reprogramada en CARDNOVAPRO. No tenÃ­a evento de Google Calendar asociado.",
          appointment:
            updatedAppointment,
          google_calendar:
            googleCalendar,
        },
        {
          status: 200,
        }
      );
    }

    /*
     * ==========================================
     * 10. LEER CONEXIÃ“N GOOGLE
     * ==========================================
     */

    const {
      data: connection,
      error: connectionError,
    } = await db
      .from(
        "google_calendar_connections"
      )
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
        appointment.business_id
      )
      .maybeSingle();

    if (connectionError) {
      console.error(
        "Google connection lookup error:",
        connectionError
      );
    }

    if (!connection) {
      googleCalendar.error =
        "El negocio no tiene Google Calendar conectado.";

      return NextResponse.json(
        {
          ok: true,
          warning: true,
          message:
            "Cita reprogramada en CARDNOVAPRO, pero Google Calendar no estÃ¡ conectado.",
          appointment:
            updatedAppointment,
          google_calendar:
            googleCalendar,
        },
        {
          status: 200,
        }
      );
    }

    /*
     * ==========================================
     * 11. PREPARAR TOKEN
     * ==========================================
     */

    const clientId =
      process.env.GOOGLE_CLIENT_ID;

    const clientSecret =
      process.env.GOOGLE_CLIENT_SECRET;

    if (
      !clientId ||
      !clientSecret
    ) {
      googleCalendar.error =
        "Faltan variables de Google OAuth.";

      return NextResponse.json(
        {
          ok: true,
          warning: true,
          message:
            "Cita reprogramada en CARDNOVAPRO, pero Google Calendar necesita configuraciÃ³n.",
          appointment:
            updatedAppointment,
          google_calendar:
            googleCalendar,
        },
        {
          status: 200,
        }
      );
    }

    let accessToken =
      connection.access_token;

    const expiresAt =
      connection.expires_at
        ? new Date(
            connection.expires_at
          ).getTime()
        : 0;

    const tokenExpired =
      !accessToken ||
      expiresAt <=
        Date.now() + 60_000;

    /*
     * ==========================================
     * 12. RENOVAR TOKEN SI HACE FALTA
     * ==========================================
     */

    if (tokenExpired) {
      if (
        !connection.refresh_token
      ) {
        googleCalendar.error =
          "No existe refresh_token.";

        return NextResponse.json(
          {
            ok: true,
            warning: true,
            message:
              "Cita reprogramada en CARDNOVAPRO, pero Google Calendar necesita reconectarse.",
            appointment:
              updatedAppointment,
            google_calendar:
              googleCalendar,
          },
          {
            status: 200,
          }
        );
      }

      const refreshResponse =
        await fetch(
          "https://oauth2.googleapis.com/token",
          {
            method:
              "POST",

            headers: {
              "Content-Type":
                "application/x-www-form-urlencoded",
            },

            body:
              new URLSearchParams({
                client_id:
                  clientId,

                client_secret:
                  clientSecret,

                refresh_token:
                  connection.refresh_token,

                grant_type:
                  "refresh_token",
              }),

            cache:
              "no-store",
          }
        );

      const refreshData =
        await refreshResponse.json();

      if (
        !refreshResponse.ok ||
        !refreshData.access_token
      ) {
        console.error(
          "Google refresh error:",
          refreshData
        );

        googleCalendar.error =
          "No se pudo renovar Google Calendar.";

        return NextResponse.json(
          {
            ok: true,
            warning: true,
            message:
              "Cita reprogramada en CARDNOVAPRO, pero Google Calendar no pudo actualizarse.",
            appointment:
              updatedAppointment,
            google_calendar:
              googleCalendar,
          },
          {
            status: 200,
          }
        );
      }

      accessToken =
        refreshData.access_token;

      const newExpiresAt =
        new Date(
          Date.now() +
            Number(
              refreshData.expires_in ??
                3600
            ) *
              1000
        ).toISOString();

      const {
        error: tokenSaveError,
      } = await db
        .from(
          "google_calendar_connections"
        )
        .update({
          access_token:
            accessToken,

          expires_at:
            newExpiresAt,

          updated_at:
            new Date().toISOString(),
        })
        .eq(
          "business_id",
          appointment.business_id
        );

      if (tokenSaveError) {
        console.error(
          "Token save error:",
          tokenSaveError
        );
      }
    }

    /*
     * ==========================================
     * 13. ACTUALIZAR MISMO EVENTO GOOGLE
     * ==========================================
     */

    const calendarId =
      connection.calendar_id ||
      "primary";

    const eventId =
      appointment.google_calendar_event_id;

    const eventPayload = {
      start: {
        dateTime:
          startDate.toISOString(),
        timeZone:
          "America/Chihuahua",
      },

      end: {
        dateTime:
          endDate.toISOString(),
        timeZone:
          "America/Chihuahua",
      },
    };

    const googleUrl =
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        calendarId
      )}/events/${encodeURIComponent(
        eventId
      )}`;

    googleCalendar.attempted =
      true;

    const googleResponse =
      await fetch(
        googleUrl,
        {
          method:
            "PATCH",

          headers: {
            Authorization:
              `Bearer ${accessToken}`,

            "Content-Type":
              "application/json",
          },

          body:
            JSON.stringify(
              eventPayload
            ),

          cache:
            "no-store",
        }
      );

    /*
     * ==========================================
     * 14. GOOGLE OK
     * ==========================================
     */

    if (
      googleResponse.ok
    ) {
      const googleData =
        await googleResponse.json();

      googleCalendar.updated =
        true;

      googleCalendar.eventId =
        googleData.id ??
        eventId;

      console.log(
        "Google Calendar: evento reprogramado.",
        googleCalendar.eventId
      );

      return NextResponse.json(
        {
          ok: true,
          warning: false,

          message:
            "Cita reprogramada correctamente en CARDNOVAPRO y Google Calendar.",

          appointment:
            updatedAppointment,

          google_calendar:
            googleCalendar,
        },
        {
          status: 200,
        }
      );
    }

    /*
     * ==========================================
     * 15. SI EVENTO YA NO EXISTE
     * ==========================================
     */

    if (
      googleResponse.status ===
        404 ||
      googleResponse.status ===
        410
    ) {
      googleCalendar.error =
        "El evento guardado ya no existe en Google Calendar.";

      console.error(
        "Google event missing:",
        eventId
      );

      return NextResponse.json(
        {
          ok: true,
          warning: true,

          message:
            "La cita fue reprogramada en CARDNOVAPRO, pero el evento de Google ya no existe.",

          appointment:
            updatedAppointment,

          google_calendar:
            googleCalendar,
        },
        {
          status: 200,
        }
      );
    }

    /*
     * ==========================================
     * 16. OTRO ERROR GOOGLE
     * ==========================================
     */

    let googleErrorData:
      unknown =
      null;

    try {
      googleErrorData =
        await googleResponse.json();
    } catch {
      googleErrorData =
        await googleResponse.text();
    }

    console.error(
      "Google Calendar reschedule error:",
      googleErrorData
    );

    googleCalendar.error =
      `Google respondiÃ³ con estado ${googleResponse.status}.`;

    return NextResponse.json(
      {
        ok: true,
        warning: true,

        message:
          "La cita fue reprogramada en CARDNOVAPRO, pero Google Calendar requiere revisiÃ³n.",

        appointment:
          updatedAppointment,

        google_calendar:
          googleCalendar,
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "Reschedule appointment API error:",
      error
    );

    return NextResponse.json(
      {
        ok: false,
        error:
          "Error interno reprogramando la cita.",
      },
      {
        status: 500,
      }
    );
  }
}
