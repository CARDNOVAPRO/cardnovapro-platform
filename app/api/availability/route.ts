import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  getSupabaseAdmin,
} from "../../../lib/supabase-admin";

export const dynamic =
  "force-dynamic";

type AvailabilityQuery = {
  business_id?: string | null;
  service_id?: string | null;
  date?: string | null;
};

function isUuid(
  value: string
) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isValidDateOnly(
  value: string
) {
  return /^\d{4}-\d{2}-\d{2}$/.test(
    value
  );
}

function parseTimeToMinutes(
  value: string
) {
  const parts =
    value.split(":");

  const hours =
    Number(parts[0]);

  const minutes =
    Number(parts[1]);

  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes)
  ) {
    return null;
  }

  return (
    hours * 60 +
    minutes
  );
}

function minutesToTime(
  totalMinutes: number
) {
  const hours =
    Math.floor(
      totalMinutes / 60
    );

  const minutes =
    totalMinutes % 60;

  return `${String(
    hours
  ).padStart(
    2,
    "0"
  )}:${String(
    minutes
  ).padStart(
    2,
    "0"
  )}`;
}

function weekdayFromDate(
  date: string
) {
  /*
   * Creamos fecha UTC para evitar que
   * el servidor cambie el día por timezone.
   *
   * Domingo = 0
   * Lunes = 1
   * ...
   * Sábado = 6
   */

  const parsed =
    new Date(
      `${date}T12:00:00Z`
    );

  return parsed.getUTCDay();
}

function getOffsetForTimezone(
  date: string,
  time: string,
  timezone: string
) {
  /*
   * Convierte una fecha/hora "local"
   * del negocio en ISO UTC.
   *
   * Usamos Intl para calcular el offset
   * real de esa zona horaria en esa fecha.
   */

  const provisional =
    new Date(
      `${date}T${time}:00Z`
    );

  const formatter =
    new Intl.DateTimeFormat(
      "en-US",
      {
        timeZone:
          timezone,

        year:
          "numeric",

        month:
          "2-digit",

        day:
          "2-digit",

        hour:
          "2-digit",

        minute:
          "2-digit",

        second:
          "2-digit",

        hour12:
          false,
      }
    );

  const parts =
    formatter.formatToParts(
      provisional
    );

  const getPart = (
    type: string
  ) =>
    Number(
      parts.find(
        (part) =>
          part.type ===
          type
      )?.value ??
        0
    );

  const asTimezone =
    Date.UTC(
      getPart("year"),
      getPart("month") -
        1,
      getPart("day"),
      getPart("hour"),
      getPart("minute"),
      getPart("second")
    );

  const offset =
    asTimezone -
    provisional.getTime();

  return offset;
}

function localDateTimeToISO(
  date: string,
  time: string,
  timezone: string
) {
  const localAsUtc =
    new Date(
      `${date}T${time}:00Z`
    );

  const offset =
    getOffsetForTimezone(
      date,
      time,
      timezone
    );

  return new Date(
    localAsUtc.getTime() -
      offset
  ).toISOString();
}

function overlaps(
  startA: number,
  endA: number,
  startB: number,
  endB: number
) {
  return (
    startA < endB &&
    endA > startB
  );
}

export async function GET(
  request: NextRequest
) {
  try {
    const searchParams =
      request.nextUrl
        .searchParams;

    const query: AvailabilityQuery =
      {
        business_id:
          searchParams.get(
            "business_id"
          ),

        service_id:
          searchParams.get(
            "service_id"
          ),

        date:
          searchParams.get(
            "date"
          ),
      };

    const businessId =
      query.business_id?.trim() ??
      "";

    const serviceId =
      query.service_id?.trim() ??
      "";

    const date =
      query.date?.trim() ??
      "";

    /*
     * ==========================================
     * VALIDACIONES BÁSICAS
     * ==========================================
     */

    if (
      !businessId ||
      !isUuid(
        businessId
      )
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "business_id inválido.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !serviceId ||
      !isUuid(
        serviceId
      )
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "service_id inválido.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !date ||
      !isValidDateOnly(
        date
      )
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "date debe tener formato YYYY-MM-DD.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * ==========================================
     * CONEXIÓN SUPABASE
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
     * NEGOCIO + SERVICIO
     * ==========================================
     */

    const [
      businessResult,
      serviceResult,
    ] =
      await Promise.all([
        db
          .from(
            "businesses"
          )
          .select(
            `
              id,
              name,
              status,
              timezone
            `
          )
          .eq(
            "id",
            businessId
          )
          .maybeSingle(),

        db
          .from(
            "services"
          )
          .select(
            `
              id,
              business_id,
              name,
              duration_minutes,
              price,
              currency,
              is_active
            `
          )
          .eq(
            "id",
            serviceId
          )
          .eq(
            "business_id",
            businessId
          )
          .maybeSingle(),
      ]);

    if (
      businessResult.error
    ) {
      console.error(
        "Availability business error:",
        businessResult.error
      );

      return NextResponse.json(
        {
          ok: false,

          error:
            "No fue posible consultar el negocio.",
        },
        {
          status: 500,
        }
      );
    }

    if (
      !businessResult.data
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "El negocio no existe.",
        },
        {
          status: 404,
        }
      );
    }

    const business =
      businessResult.data;

    if (
      business.status ===
        "suspended" ||
      business.status ===
        "cancelled"
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "El negocio no está disponible para reservaciones.",
        },
        {
          status: 403,
        }
      );
    }

    if (
      serviceResult.error
    ) {
      console.error(
        "Availability service error:",
        serviceResult.error
      );

      return NextResponse.json(
        {
          ok: false,

          error:
            "No fue posible consultar el servicio.",
        },
        {
          status: 500,
        }
      );
    }

    if (
      !serviceResult.data
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "El servicio no existe.",
        },
        {
          status: 404,
        }
      );
    }

    const service =
      serviceResult.data;

    if (
      !service.is_active
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "El servicio no está disponible.",
        },
        {
          status: 409,
        }
      );
    }

    /*
     * ==========================================
     * HORARIO DEL NEGOCIO
     * ==========================================
     */

    const weekday =
      weekdayFromDate(
        date
      );

    const {
      data:
        businessHours,

      error:
        hoursError,
    } = await db
      .from(
        "business_hours"
      )
      .select(
        `
          id,
          weekday,
          start_time,
          end_time,
          slot_minutes,
          is_active
        `
      )
      .eq(
        "business_id",
        businessId
      )
      .eq(
        "weekday",
        weekday
      )
      .eq(
        "is_active",
        true
      )
      .order(
        "start_time",
        {
          ascending:
            true,
        }
      );

    if (
      hoursError
    ) {
      console.error(
        "Availability hours error:",
        hoursError
      );

      return NextResponse.json(
        {
          ok: false,

          error:
            "No fue posible consultar los horarios del negocio.",
        },
        {
          status: 500,
        }
      );
    }

    if (
      !businessHours ||
      businessHours.length ===
        0
    ) {
      return NextResponse.json(
        {
          ok: true,

          business: {
            id:
              business.id,

            name:
              business.name,

            timezone:
              business.timezone,
          },

          service: {
            id:
              service.id,

            name:
              service.name,

            duration_minutes:
              service.duration_minutes,

            price:
              service.price,

            currency:
              service.currency,
          },

          date,

          weekday,

          closed:
            true,

          slots:
            [],
        },
        {
          status: 200,
        }
      );
    }

    /*
     * ==========================================
     * RANGO COMPLETO DEL DÍA
     * ==========================================
     */

    const timezone =
      business.timezone ||
      "UTC";

    const dayStartISO =
      localDateTimeToISO(
        date,
        "00:00",
        timezone
      );

    /*
     * Día siguiente.
     */

    const nextDateObject =
      new Date(
        `${date}T12:00:00Z`
      );

    nextDateObject.setUTCDate(
      nextDateObject.getUTCDate() +
        1
    );

    const nextDate =
      nextDateObject
        .toISOString()
        .slice(
          0,
          10
        );

    const dayEndISO =
      localDateTimeToISO(
        nextDate,
        "00:00",
        timezone
      );

    /*
     * ==========================================
     * CITAS + BLOQUEOS
     * ==========================================
     */

    const [
      appointmentsResult,
      blockedResult,
    ] =
      await Promise.all([
        db
          .from(
            "appointments"
          )
          .select(
            `
              id,
              starts_at,
              ends_at,
              status
            `
          )
          .eq(
            "business_id",
            businessId
          )
          .neq(
            "status",
            "cancelled"
          )
          .lt(
            "starts_at",
            dayEndISO
          )
          .gt(
            "ends_at",
            dayStartISO
          ),

        db
          .from(
            "blocked_times"
          )
          .select(
            `
              id,
              starts_at,
              ends_at,
              reason
            `
          )
          .eq(
            "business_id",
            businessId
          )
          .lt(
            "starts_at",
            dayEndISO
          )
          .gt(
            "ends_at",
            dayStartISO
          ),
      ]);

    if (
      appointmentsResult.error
    ) {
      console.error(
        "Availability appointments error:",
        appointmentsResult.error
      );

      return NextResponse.json(
        {
          ok: false,

          error:
            "No fue posible consultar las citas existentes.",
        },
        {
          status: 500,
        }
      );
    }

    if (
      blockedResult.error
    ) {
      console.error(
        "Availability blocked times error:",
        blockedResult.error
      );

      return NextResponse.json(
        {
          ok: false,

          error:
            "No fue posible consultar los horarios bloqueados.",
        },
        {
          status: 500,
        }
      );
    }

    const busyIntervals = [
      ...(
        appointmentsResult.data ??
        []
      ).map(
        (
          appointment
        ) => ({
          type:
            "appointment",

          starts_at:
            appointment.starts_at,

          ends_at:
            appointment.ends_at,
        })
      ),

      ...(
        blockedResult.data ??
        []
      ).map(
        (
          blocked
        ) => ({
          type:
            "blocked",

          starts_at:
            blocked.starts_at,

          ends_at:
            blocked.ends_at,
        })
      ),
    ];

    /*
     * ==========================================
     * GENERAR SLOTS
     * ==========================================
     */

    const durationMinutes =
      Math.max(
        Number(
          service.duration_minutes
        ) ||
          1,
        1
      );

    const slots: Array<{
      starts_at: string;
      ends_at: string;
      local_start: string;
      local_end: string;
    }> =
      [];

    for (
      const hours of
      businessHours
    ) {
      const startMinutes =
        parseTimeToMinutes(
          hours.start_time
        );

      const endMinutes =
        parseTimeToMinutes(
          hours.end_time
        );

      if (
        startMinutes ===
          null ||
        endMinutes ===
          null
      ) {
        continue;
      }

      const slotStep =
        Math.max(
          Number(
            hours.slot_minutes
          ) ||
            durationMinutes,
          1
        );

      for (
        let cursor =
          startMinutes;
        cursor +
          durationMinutes <=
        endMinutes;
        cursor +=
          slotStep
      ) {
        const slotEnd =
          cursor +
          durationMinutes;

        const localStart =
          minutesToTime(
            cursor
          );

        const localEnd =
          minutesToTime(
            slotEnd
          );

        const startsAt =
          localDateTimeToISO(
            date,
            localStart,
            timezone
          );

        const endsAt =
          localDateTimeToISO(
            date,
            localEnd,
            timezone
          );

        const startMs =
          new Date(
            startsAt
          ).getTime();

        const endMs =
          new Date(
            endsAt
          ).getTime();

        /*
         * No mostrar slots del pasado.
         */

        if (
          startMs <=
          Date.now()
        ) {
          continue;
        }

        const hasConflict =
          busyIntervals.some(
            (
              interval
            ) =>
              overlaps(
                startMs,
                endMs,
                new Date(
                  interval.starts_at
                ).getTime(),
                new Date(
                  interval.ends_at
                ).getTime()
              )
          );

        if (
          hasConflict
        ) {
          continue;
        }

        slots.push({
          starts_at:
            startsAt,

          ends_at:
            endsAt,

          local_start:
            localStart,

          local_end:
            localEnd,
        });
      }
    }

    /*
     * ==========================================
     * RESPUESTA
     * ==========================================
     */

    return NextResponse.json(
      {
        ok: true,

        business: {
          id:
            business.id,

          name:
            business.name,

          timezone,
        },

        service: {
          id:
            service.id,

          name:
            service.name,

          duration_minutes:
            durationMinutes,

          price:
            service.price,

          currency:
            service.currency,
        },

        date,

        weekday,

        closed:
          false,

        availability: {
          total_slots:
            slots.length,

          appointments:
            appointmentsResult
              .data
              ?.length ??
            0,

          blocked_times:
            blockedResult
              .data
              ?.length ??
            0,
        },

        slots,
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "Availability API error:",
      error
    );

    return NextResponse.json(
      {
        ok: false,

        error:
          "Error interno consultando disponibilidad.",
      },
      {
        status: 500,
      }
    );
  }
}