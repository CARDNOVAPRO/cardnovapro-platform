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

type CancelBody = {
  reason?: unknown;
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
     * 1. OBTENER ID DE LA CITA
     * ==========================================
     */

    const { id } = await context.params;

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
     * 2. LEER MOTIVO DE CANCELACIÓN
     * ==========================================
     */

    let reason =
      "Cancelada desde CARDNOVAPRO";

    try {
      const body =
        (await request.json()) as CancelBody;

      const providedReason =
        cleanString(body.reason);

      if (providedReason) {
        reason =
          providedReason;
      }
    } catch {
      /*
       * El body es opcional.
       *
       * Si no mandamos JSON,
       * usamos el motivo por defecto.
       */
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
     * 4. BUSCAR CITA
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
          starts_at,
          ends_at,
          status,
          google_calendar_event_id,
          cancelled_at,
          cancellation_reason
        `
      )
      .eq(
        "id",
        appointmentId
      )
      .maybeSingle();

    if (appointmentError) {
      console.error(
        "Cancel appointment lookup error:",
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
     * 5. SI YA ESTÁ CANCELADA
     * ==========================================
     */

    if (
      appointment.status ===
      "cancelled"
    ) {
      return NextResponse.json(
        {
          ok: true,
          alreadyCancelled: true,
          message:
            "La cita ya estaba cancelada.",
          appointment: {
            id:
              appointment.id,
            status:
              appointment.status,
            cancelled_at:
              appointment.cancelled_at,
            cancellation_reason:
              appointment.cancellation_reason,
          },
        },
        {
          status: 200,
        }
      );
    }

    /*
     * ==========================================
     * 6. BUSCAR CONEXIÓN GOOGLE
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

    /*
     * ==========================================
     * 7. CANCELAR EN CARDNOVAPRO
     * ==========================================
     *
     * Conservamos la cita.
     *
     * NO hacemos DELETE de Supabase.
     *
     * Así mantenemos:
     * - historial
     * - estadísticas
     * - datos del cliente
     * - motivo de cancelación
     * ==========================================
     */

    const cancelledAt =
      new Date().toISOString();

    const {
      data: updatedAppointment,
      error: updateError,
    } = await db
      .from("appointments")
      .update({
        status:
          "cancelled",

        cancelled_at:
          cancelledAt,

        cancellation_reason:
          reason,

        updated_at:
          cancelledAt,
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
          cancelled_at,
          cancellation_reason
        `
      )
      .single();

    if (
      updateError ||
      !updatedAppointment
    ) {
      console.error(
        "Cancel appointment update error:",
        updateError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible cancelar la cita en CARDNOVAPRO.",
        },
        {
          status: 500,
        }
      );
    }

    /*
     * ==========================================
     * 8. PREPARAR RESULTADO GOOGLE
     * ==========================================
     */

    let googleCalendar = {
      attempted: false,
      deleted: false,
      alreadyMissing: false,
      error: null as string | null,
    };

    /*
     * ==========================================
     * 9. SI NO EXISTÍA EVENTO DE GOOGLE
     * ==========================================
     */

    if (
      !appointment.google_calendar_event_id
    ) {
      return NextResponse.json(
        {
          ok: true,

          message:
            "Cita cancelada correctamente.",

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
     * 10. SI NO HAY CONEXIÓN GOOGLE
     * ==========================================
     */

    if (!connection) {
      googleCalendar = {
        attempted: false,
        deleted: false,
        alreadyMissing: false,
        error:
          "La cita fue cancelada en CARDNOVAPRO, pero el negocio no tiene Google Calendar conectado.",
      };

      return NextResponse.json(
        {
          ok: true,

          warning: true,

          message:
            "Cita cancelada en CARDNOVAPRO, pero no fue posible eliminarla de Google Calendar.",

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
      googleCalendar = {
        attempted: false,
        deleted: false,
        alreadyMissing: false,
        error:
          "Faltan las variables de Google OAuth.",
      };

      return NextResponse.json(
        {
          ok: true,

          warning: true,

          message:
            "Cita cancelada en CARDNOVAPRO, pero Google Calendar no pudo actualizarse.",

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
     * 12. RENOVAR ACCESS TOKEN
     * ==========================================
     */

    if (tokenExpired) {
      if (
        !connection.refresh_token
      ) {
        googleCalendar = {
          attempted: false,
          deleted: false,
          alreadyMissing: false,
          error:
            "No existe refresh_token de Google.",
        };

        return NextResponse.json(
          {
            ok: true,

            warning: true,

            message:
              "Cita cancelada en CARDNOVAPRO, pero Google Calendar necesita reconectarse.",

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

      try {
        const refreshResponse =
          await fetch(
            "https://oauth2.googleapis.com/token",
            {
              method: "POST",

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
            "Google refresh error during cancellation:",
            refreshData
          );

          googleCalendar = {
            attempted: false,
            deleted: false,
            alreadyMissing: false,
            error:
              "No se pudo renovar la autorización de Google.",
          };

          return NextResponse.json(
            {
              ok: true,

              warning: true,

              message:
                "La cita se canceló en CARDNOVAPRO, pero Google Calendar no pudo actualizarse.",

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
          error:
            saveTokenError,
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

        if (saveTokenError) {
          console.error(
            "Error guardando token renovado:",
            saveTokenError
          );
        }
      } catch (
        refreshError
      ) {
        console.error(
          "Refresh token exception:",
          refreshError
        );

        googleCalendar = {
          attempted: false,
          deleted: false,
          alreadyMissing: false,
          error:
            "Error renovando Google Calendar.",
        };

        return NextResponse.json(
          {
            ok: true,

            warning: true,

            message:
              "La cita se canceló en CARDNOVAPRO, pero Google Calendar no pudo actualizarse.",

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
    }

    /*
     * ==========================================
     * 13. ELIMINAR EVENTO DE GOOGLE
     * ==========================================
     */

    const calendarId =
      connection.calendar_id ||
      "primary";

    const eventId =
      appointment.google_calendar_event_id;

    const googleUrl =
      `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(
        calendarId
      )}/events/${encodeURIComponent(
        eventId
      )}`;

    googleCalendar.attempted =
      true;

    try {
      const deleteResponse =
        await fetch(
          googleUrl,
          {
            method:
              "DELETE",

            headers: {
              Authorization:
                `Bearer ${accessToken}`,
            },

            cache:
              "no-store",
          }
        );

      /*
       * Google DELETE correcto
       * normalmente devuelve 204.
       */

      if (
        deleteResponse.ok
      ) {
        googleCalendar.deleted =
          true;

        console.log(
          "Google Calendar: evento eliminado.",
          eventId
        );
      } else if (
        deleteResponse.status ===
        404
      ) {
        /*
         * Si Google dice 404,
         * el evento ya no existe.
         *
         * Para CARDNOVAPRO eso también
         * cuenta como estado correcto.
         */

        googleCalendar.alreadyMissing =
          true;

        console.log(
          "Google Calendar: evento ya no existía.",
          eventId
        );
      } else if (
        deleteResponse.status ===
        410
      ) {
        /*
         * 410 también puede representar
         * un recurso eliminado.
         */

        googleCalendar.alreadyMissing =
          true;

        console.log(
          "Google Calendar: evento ya estaba eliminado.",
          eventId
        );
      } else {
        let googleErrorData:
          unknown =
          null;

        try {
          googleErrorData =
            await deleteResponse.json();
        } catch {
          googleErrorData =
            await deleteResponse.text();
        }

        console.error(
          "Google Calendar delete error:",
          googleErrorData
        );

        googleCalendar.error =
          `Google respondió con estado ${deleteResponse.status}.`;
      }
    } catch (
      deleteError
    ) {
      console.error(
        "Google Calendar delete exception:",
        deleteError
      );

      googleCalendar.error =
        deleteError instanceof
        Error
          ? deleteError.message
          : "No fue posible eliminar el evento de Google.";
    }

    /*
     * ==========================================
     * 14. RESPUESTA FINAL
     * ==========================================
     */

    const googleOk =
      googleCalendar.deleted ||
      googleCalendar.alreadyMissing;

    return NextResponse.json(
      {
        ok: true,

        warning:
          !googleOk,

        message:
          googleOk
            ? "Cita cancelada correctamente en CARDNOVAPRO y Google Calendar."
            : "Cita cancelada en CARDNOVAPRO, pero Google Calendar requiere revisión.",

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
      "Cancel appointment API error:",
      error
    );

    return NextResponse.json(
      {
        ok: false,

        error:
          "Error interno cancelando la cita.",
      },
      {
        status: 500,
      }
    );
  }
}