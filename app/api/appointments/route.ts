import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  getSupabaseAdmin,
} from "../../../lib/supabase-admin";

import {
  syncAppointmentToGoogleCalendar,
} from "../../../lib/google-calendar";

import type {
  TablesInsert,
} from "../../../lib/database.types";

export const dynamic =
  "force-dynamic";

type CreateAppointmentBody = {
  business_id?: unknown;
  service_id?: unknown;
  customer_name?: unknown;
  customer_email?: unknown;
  customer_phone?: unknown;
  starts_at?: unknown;
  ends_at?: unknown;
  notes?: unknown;
  home_service?: unknown;
  home_service_address?: unknown;
  source?: unknown;
};

function isUuid(
  value: string
) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function cleanString(
  value: unknown
) {
  if (
    typeof value !==
    "string"
  ) {
    return "";
  }

  return value.trim();
}

function optionalString(
  value: unknown
) {
  const cleaned =
    cleanString(value);

  return cleaned.length > 0
    ? cleaned
    : null;
}

function isValidDate(
  value: string
) {
  const date =
    new Date(value);

  return !Number.isNaN(
    date.getTime()
  );
}

function isValidEmail(
  value: string
) {
  if (!value) {
    return true;
  }

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
    value
  );
}

function normalizeSource(
  value: unknown
) {
  const source =
    cleanString(value)
      .toLowerCase();

  if (!source) {
    return "card";
  }

  const allowed = [
    "card",
    "web",
    "admin",
    "manual",
  ];

  if (
    allowed.includes(
      source
    )
  ) {
    return source;
  }

  return "card";
}

export async function POST(
  request: NextRequest
) {
  try {
    const supabase =
      getSupabaseAdmin();

    if (!supabase) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible conectar con la base de datos.",
        },
        {
          status: 500,
        }
      );
    }

    const db =
      supabase;

    let body:
      CreateAppointmentBody;

    try {
      body =
        await request.json();
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error:
            "La solicitud no contiene JSON válido.",
        },
        {
          status: 400,
        }
      );
    }

    const businessId =
      cleanString(
        body.business_id
      );

    const serviceId =
      optionalString(
        body.service_id
      );

    const customerName =
      cleanString(
        body.customer_name
      );

    const customerEmail =
      optionalString(
        body.customer_email
      );

    const customerPhone =
      optionalString(
        body.customer_phone
      );

    const startsAtRaw =
      cleanString(
        body.starts_at
      );

    const endsAtRaw =
      optionalString(
        body.ends_at
      );

    const notes =
      optionalString(
        body.notes
      );

    const homeService =
      body.home_service ===
      true;

    const homeServiceAddress =
      optionalString(
        body.home_service_address
      );

    const source =
      normalizeSource(
        body.source
      );

    if (!businessId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Falta business_id.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !isUuid(
        businessId
      )
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "business_id no tiene un formato válido.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !customerName
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El nombre del cliente es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      customerName.length <
      2
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El nombre del cliente es demasiado corto.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      customerName.length >
      120
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El nombre del cliente es demasiado largo.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      customerEmail &&
      !isValidEmail(
        customerEmail
      )
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El correo electrónico no es válido.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !customerEmail &&
      !customerPhone
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Debes proporcionar teléfono o correo electrónico.",
        },
        {
          status: 400,
        }
      );
    }

    if (!startsAtRaw) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Falta la fecha y hora de la cita.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !isValidDate(
        startsAtRaw
      )
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "La fecha de inicio no es válida.",
        },
        {
          status: 400,
        }
      );
    }

    const startsAt =
      new Date(
        startsAtRaw
      );

    const minimumAllowed =
      Date.now() -
      5 * 60 * 1000;

    if (
      startsAt.getTime() <
      minimumAllowed
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "No puedes reservar una cita en una fecha pasada.",
        },
        {
          status: 400,
        }
      );
    }

    const {
      data: business,
      error:
        businessError,
    } = await db
      .from("businesses")
      .select(
        `
          id,
          name,
          slug,
          status,
          timezone
        `
      )
      .eq(
        "id",
        businessId
      )
      .maybeSingle();

    if (
      businessError
    ) {
      console.error(
        "Appointment business lookup error:",
        businessError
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

    if (!business) {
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
            "Este negocio no está disponible para recibir reservaciones.",
        },
        {
          status: 403,
        }
      );
    }

    let service:
      {
        id: string;
        name: string;
        duration_minutes: number;
        price: number | null;
        currency: string;
        is_active: boolean;
      }
      | null =
      null;

    if (serviceId) {
      if (
        !isUuid(
          serviceId
        )
      ) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "service_id no tiene un formato válido.",
          },
          {
            status: 400,
          }
        );
      }

      const {
        data:
          serviceResult,
        error:
          serviceError,
      } = await db
        .from("services")
        .select(
          `
            id,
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
        .maybeSingle();

      if (
        serviceError
      ) {
        console.error(
          "Appointment service lookup error:",
          serviceError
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
        !serviceResult
      ) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "El servicio seleccionado no existe para este negocio.",
          },
          {
            status: 404,
          }
        );
      }

      if (
        !serviceResult.is_active
      ) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "El servicio seleccionado no está disponible.",
          },
          {
            status: 409,
          }
        );
      }

      service =
        serviceResult;
    }

    let endsAt:
      Date;

    if (service) {
      const duration =
        Math.max(
          Number(
            service.duration_minutes
          ) || 0,
          1
        );

      endsAt =
        new Date(
          startsAt.getTime() +
            duration *
              60 *
              1000
        );
    } else {
      if (!endsAtRaw) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "Se necesita service_id o ends_at para determinar la duración de la cita.",
          },
          {
            status: 400,
          }
        );
      }

      if (
        !isValidDate(
          endsAtRaw
        )
      ) {
        return NextResponse.json(
          {
            ok: false,
            error:
              "La fecha de finalización no es válida.",
          },
          {
            status: 400,
          }
        );
      }

      endsAt =
        new Date(
          endsAtRaw
        );
    }

    if (
      endsAt.getTime() <=
      startsAt.getTime()
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "La hora de finalización debe ser posterior al inicio.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      homeService &&
      !homeServiceAddress
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Debes indicar la dirección para una cita a domicilio.",
        },
        {
          status: 400,
        }
      );
    }

    const {
      data:
        conflictingAppointments,
      error:
        conflictError,
    } = await db
      .from("appointments")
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
        endsAt.toISOString()
      )
      .gt(
        "ends_at",
        startsAt.toISOString()
      )
      .limit(1);

    if (
      conflictError
    ) {
      console.error(
        "Appointment conflict lookup error:",
        conflictError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible verificar la disponibilidad.",
        },
        {
          status: 500,
        }
      );
    }

    if (
      conflictingAppointments &&
      conflictingAppointments.length >
        0
    ) {
      return NextResponse.json(
        {
          ok: false,
          code:
            "TIME_NOT_AVAILABLE",
          error:
            "Ese horario ya no está disponible.",
          message:
            "Selecciona otro horario para continuar.",
        },
        {
          status: 409,
        }
      );
    }

    const {
      data:
        blockedPeriods,
      error:
        blockedError,
    } = await db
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
        endsAt.toISOString()
      )
      .gt(
        "ends_at",
        startsAt.toISOString()
      )
      .limit(1);

    if (
      blockedError
    ) {
      console.error(
        "Blocked time lookup error:",
        blockedError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible verificar los horarios bloqueados.",
        },
        {
          status: 500,
        }
      );
    }

    if (
      blockedPeriods &&
      blockedPeriods.length >
        0
    ) {
      return NextResponse.json(
        {
          ok: false,
          code:
            "TIME_BLOCKED",
          error:
            "Ese horario no está disponible.",
          message:
            "Selecciona otro horario para continuar.",
        },
        {
          status: 409,
        }
      );
    }

    const quotedPrice =
      service?.price ??
      null;

    const currency =
      service?.currency ??
      "MXN";

    let customer:
      {
        id: string;
        full_name: string;
        email: string | null;
        phone: string | null;
      }
      | null =
      null;

    if (customerEmail) {
      const {
        data:
          customerByEmail,
        error:
          customerEmailError,
      } = await db
        .from("customers")
        .select(
          `
            id,
            full_name,
            email,
            phone
          `
        )
        .eq(
          "business_id",
          businessId
        )
        .eq(
          "email",
          customerEmail
        )
        .maybeSingle();

      if (
        customerEmailError
      ) {
        console.error(
          "Customer email lookup error:",
          customerEmailError
        );

        return NextResponse.json(
          {
            ok: false,
            error:
              "No fue posible consultar los datos del cliente.",
          },
          {
            status: 500,
          }
        );
      }

      customer =
        customerByEmail;
    }

    if (
      !customer &&
      customerPhone
    ) {
      const {
        data:
          customerByPhone,
        error:
          customerPhoneError,
      } = await db
        .from("customers")
        .select(
          `
            id,
            full_name,
            email,
            phone
          `
        )
        .eq(
          "business_id",
          businessId
        )
        .eq(
          "phone",
          customerPhone
        )
        .maybeSingle();

      if (
        customerPhoneError
      ) {
        console.error(
          "Customer phone lookup error:",
          customerPhoneError
        );

        return NextResponse.json(
          {
            ok: false,
            error:
              "No fue posible consultar los datos del cliente.",
          },
          {
            status: 500,
          }
        );
      }

      customer =
        customerByPhone;
    }

    if (!customer) {
      const {
        data:
          createdCustomer,
        error:
          createCustomerError,
      } = await db
        .from("customers")
        .insert({
          business_id:
            businessId,
          full_name:
            customerName,
          email:
            customerEmail,
          phone:
            customerPhone,
        })
        .select(
          `
            id,
            full_name,
            email,
            phone
          `
        )
        .single();

      if (
        createCustomerError ||
        !createdCustomer
      ) {
        console.error(
          "Customer creation error:",
          createCustomerError
        );

        return NextResponse.json(
          {
            ok: false,
            error:
              "No fue posible crear el registro del cliente.",
          },
          {
            status: 500,
          }
        );
      }

      customer =
        createdCustomer;
    } else {
      const {
        data:
          updatedCustomer,
        error:
          updateCustomerError,
      } = await db
        .from("customers")
        .update({
          full_name:
            customerName,
          email:
            customerEmail ??
            customer.email,
          phone:
            customerPhone ??
            customer.phone,
        })
        .eq(
          "id",
          customer.id
        )
        .eq(
          "business_id",
          businessId
        )
        .select(
          `
            id,
            full_name,
            email,
            phone
          `
        )
        .single();

      if (
        updateCustomerError
      ) {
        console.error(
          "Customer update error:",
          updateCustomerError
        );
      } else if (
        updatedCustomer
      ) {
        customer =
          updatedCustomer;
      }
    }

    const appointmentPayload:
      TablesInsert<"appointments"> =
      {
        business_id:
          businessId,

        service_id:
          service?.id ??
          null,

        customer_id:
          customer.id,

        customer_name:
          customerName,

        customer_email:
          customerEmail,

        customer_phone:
          customerPhone,

        starts_at:
          startsAt.toISOString(),

        ends_at:
          endsAt.toISOString(),

        status:
          "pending",

        source,

        notes,

        staff_notes:
          null,

        quoted_price:
          quotedPrice,

        currency,

        home_service:
          homeService,

        home_service_address:
          homeService
            ? homeServiceAddress
            : null,

        home_service_fee:
          null,

        google_calendar_event_id:
          null,

        cancellation_reason:
          null,

        cancelled_at:
          null,
      };

    const {
      data:
        appointment,
      error:
        appointmentError,
    } = await db
      .from("appointments")
      .insert(
        appointmentPayload
      )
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
          quoted_price,
          currency,
          home_service,
          home_service_address,
          home_service_fee,
          google_calendar_event_id,
          confirmation_token,
          created_at
        `
      )
      .single();

    if (
      appointmentError ||
      !appointment
    ) {
      console.error(
        "Appointment insert error:",
        appointmentError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible crear la reservación.",
        },
        {
          status: 500,
        }
      );
    }

    const {
      count:
        totalAppointments,
      error:
        appointmentCountError,
    } = await db
      .from("appointments")
      .select(
        "id",
        {
          count:
            "exact",
          head:
            true,
        }
      )
      .eq(
        "business_id",
        businessId
      )
      .eq(
        "customer_id",
        customer.id
      );

    if (
      appointmentCountError
    ) {
      console.error(
        "Customer appointment count error:",
        appointmentCountError
      );
    }

    let googleCalendar:
      {
        synced: boolean;
        eventId:
          string | null;
        htmlLink:
          string | null;
        error:
          string | null;
      } =
      {
        synced:
          false,
        eventId:
          null,
        htmlLink:
          null,
        error:
          null,
      };

    try {
      const syncResult =
        await syncAppointmentToGoogleCalendar(
          appointment.id
        );

      googleCalendar =
        {
          synced:
            true,
          eventId:
            syncResult.eventId ??
            null,
          htmlLink:
            syncResult.htmlLink ??
            null,
          error:
            null,
        };
    } catch (
      googleError
    ) {
      console.error(
        "La cita se creó pero Google Calendar no pudo sincronizar:",
        googleError
      );

      googleCalendar =
        {
          synced:
            false,
          eventId:
            null,
          htmlLink:
            null,
          error:
            googleError instanceof
            Error
              ? googleError.message
              : "No fue posible sincronizar Google Calendar.",
        };
    }

    return NextResponse.json(
      {
        ok:
          true,

        message:
          "Reservación creada correctamente.",

        business: {
          id:
            business.id,
          name:
            business.name,
          slug:
            business.slug,
          timezone:
            business.timezone,
        },

        service:
          service
            ? {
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
              }
            : null,

        customer: {
          id:
            customer.id,
          full_name:
            customer.full_name,
          email:
            customer.email,
          phone:
            customer.phone,
          total_appointments:
            totalAppointments ??
            0,
        },

        appointment,

        google_calendar:
          googleCalendar,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "Create appointment API error:",
      error
    );

    return NextResponse.json(
      {
        ok: false,
        error:
          "Error interno creando la reservación.",
      },
      {
        status: 500,
      }
    );
  }
}