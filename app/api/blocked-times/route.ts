import {
  NextRequest,
  NextResponse,
} from "next/server";

import { getSupabaseAdmin } from "../../../lib/supabase-admin";

export const dynamic = "force-dynamic";

/*
 * ============================================================
 * CARDNOVAPRO
 * API DE BLOQUEOS DE AGENDA
 * ============================================================
 *
 * GET
 *   Consultar bloqueos de un negocio.
 *
 * POST
 *   Crear un nuevo bloqueo.
 *
 * DELETE
 *   Eliminar un bloqueo existente.
 *
 * Esta API está diseñada para trabajar por business_id,
 * de manera que CARDNOVAPRO pueda manejar múltiples negocios.
 * ============================================================
 */

type CreateBlockedTimeBody = {
  business_id?: string;
  starts_at?: string;
  ends_at?: string;
  reason?: string | null;
  created_by?: string | null;
};

type DeleteBlockedTimeBody = {
  id?: string;
  business_id?: string;
};

/*
 * ============================================================
 * UTILIDADES
 * ============================================================
 */

function isValidDate(value: string) {
  const date = new Date(value);

  return !Number.isNaN(
    date.getTime()
  );
}

function normalizeNullableString(
  value: unknown
) {
  if (
    typeof value !== "string"
  ) {
    return null;
  }

  const trimmed =
    value.trim();

  return trimmed.length > 0
    ? trimmed
    : null;
}

/*
 * ============================================================
 * GET
 * CONSULTAR BLOQUEOS
 * ============================================================
 *
 * Ejemplo:
 *
 * /api/blocked-times?business_id=UUID
 *
 * También puede filtrarse:
 *
 * &from=2026-08-01T00:00:00-06:00
 * &to=2026-08-31T23:59:59-06:00
 *
 * ============================================================
 */

export async function GET(
  request: NextRequest
) {
  try {
    const businessId =
      request.nextUrl.searchParams.get(
        "business_id"
      );

    const from =
      request.nextUrl.searchParams.get(
        "from"
      );

    const to =
      request.nextUrl.searchParams.get(
        "to"
      );

    /*
     * --------------------------------------------------------
     * VALIDAR BUSINESS
     * --------------------------------------------------------
     */

    if (!businessId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "business_id es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * VALIDAR FECHAS OPCIONALES
     * --------------------------------------------------------
     */

    if (
      from &&
      !isValidDate(from)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El parámetro from no contiene una fecha válida.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      to &&
      !isValidDate(to)
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El parámetro to no contiene una fecha válida.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * CONECTAR SUPABASE
     * --------------------------------------------------------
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

    const db = supabase;

    /*
     * --------------------------------------------------------
     * VERIFICAR QUE EL NEGOCIO EXISTA
     * --------------------------------------------------------
     */

    const {
      data: business,
      error: businessError,
    } = await db
      .from("businesses")
      .select(
        `
          id,
          name,
          slug,
          timezone
        `
      )
      .eq(
        "id",
        businessId
      )
      .maybeSingle();

    if (businessError) {
      console.error(
        "Blocked times business lookup error:",
        businessError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible consultar el negocio.",
          details:
            businessError.message,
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
            "El negocio indicado no existe.",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * CONSTRUIR CONSULTA
     * --------------------------------------------------------
     */

    let query =
      db
        .from("blocked_times")
        .select(
          `
            id,
            business_id,
            starts_at,
            ends_at,
            reason,
            created_by,
            created_at
          `
        )
        .eq(
          "business_id",
          businessId
        )
        .order(
          "starts_at",
          {
            ascending: true,
          }
        );

    /*
     * --------------------------------------------------------
     * FILTRO DESDE
     *
     * Queremos bloqueos cuyo final sea posterior
     * al comienzo del rango.
     * --------------------------------------------------------
     */

    if (from) {
      query =
        query.gt(
          "ends_at",
          new Date(
            from
          ).toISOString()
        );
    }

    /*
     * --------------------------------------------------------
     * FILTRO HASTA
     *
     * Queremos bloqueos cuyo inicio sea anterior
     * al final del rango.
     * --------------------------------------------------------
     */

    if (to) {
      query =
        query.lt(
          "starts_at",
          new Date(
            to
          ).toISOString()
        );
    }

    const {
      data: blockedTimes,
      error:
        blockedTimesError,
    } = await query;

    if (
      blockedTimesError
    ) {
      console.error(
        "Blocked times GET error:",
        blockedTimesError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible consultar los bloqueos.",
          details:
            blockedTimesError.message,
        },
        {
          status: 500,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * RESPUESTA
     * --------------------------------------------------------
     */

    return NextResponse.json(
      {
        ok: true,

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

        filters: {
          from:
            from ?? null,

          to:
            to ?? null,
        },

        count:
          blockedTimes?.length ??
          0,

        blocked_times:
          blockedTimes ?? [],
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "Blocked times GET internal error:",
      error
    );

    return NextResponse.json(
      {
        ok: false,
        error:
          "Error interno consultando los bloqueos.",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * ============================================================
 * POST
 * CREAR BLOQUEO
 * ============================================================
 *
 * Body:
 *
 * {
 *   "business_id": "...",
 *   "starts_at": "...",
 *   "ends_at": "...",
 *   "reason": "Cita personal"
 * }
 *
 * ============================================================
 */

export async function POST(
  request: NextRequest
) {
  try {
    /*
     * --------------------------------------------------------
     * LEER BODY
     * --------------------------------------------------------
     */

    let body:
      CreateBlockedTimeBody;

    try {
      body =
        (await request.json()) as CreateBlockedTimeBody;
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El cuerpo de la solicitud debe ser JSON válido.",
        },
        {
          status: 400,
        }
      );
    }

    const businessId =
      normalizeNullableString(
        body.business_id
      );

    const startsAt =
      normalizeNullableString(
        body.starts_at
      );

    const endsAt =
      normalizeNullableString(
        body.ends_at
      );

    const reason =
      normalizeNullableString(
        body.reason
      );

    const createdBy =
      normalizeNullableString(
        body.created_by
      );

    /*
     * --------------------------------------------------------
     * VALIDAR CAMPOS
     * --------------------------------------------------------
     */

    if (!businessId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "business_id es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    if (!startsAt) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "starts_at es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    if (!endsAt) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "ends_at es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !isValidDate(
        startsAt
      )
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "starts_at no contiene una fecha válida.",
        },
        {
          status: 400,
        }
      );
    }

    if (
      !isValidDate(
        endsAt
      )
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "ends_at no contiene una fecha válida.",
        },
        {
          status: 400,
        }
      );
    }

    const startDate =
      new Date(
        startsAt
      );

    const endDate =
      new Date(
        endsAt
      );

    if (
      endDate.getTime() <=
      startDate.getTime()
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "ends_at debe ser posterior a starts_at.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * CONECTAR SUPABASE
     * --------------------------------------------------------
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

    const db = supabase;

    /*
     * --------------------------------------------------------
     * VERIFICAR NEGOCIO
     * --------------------------------------------------------
     */

    const {
      data: business,
      error: businessError,
    } = await db
      .from("businesses")
      .select(
        `
          id,
          name,
          slug,
          timezone
        `
      )
      .eq(
        "id",
        businessId
      )
      .maybeSingle();

    if (businessError) {
      console.error(
        "Blocked times business lookup error:",
        businessError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible consultar el negocio.",
          details:
            businessError.message,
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
            "El negocio indicado no existe.",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * BUSCAR BLOQUEOS SUPERPUESTOS
     * --------------------------------------------------------
     *
     * Dos intervalos chocan cuando:
     *
     * bloqueo.starts_at < nuevo.ends_at
     * Y
     * bloqueo.ends_at > nuevo.starts_at
     * --------------------------------------------------------
     */

    const {
      data:
        overlappingBlocks,
      error:
        overlappingBlocksError,
    } = await db
      .from("blocked_times")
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
        endDate.toISOString()
      )
      .gt(
        "ends_at",
        startDate.toISOString()
      )
      .limit(1);

    if (
      overlappingBlocksError
    ) {
      console.error(
        "Blocked times overlap lookup error:",
        overlappingBlocksError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible verificar bloqueos existentes.",
          details:
            overlappingBlocksError.message,
        },
        {
          status: 500,
        }
      );
    }

    if (
      overlappingBlocks &&
      overlappingBlocks.length >
        0
    ) {
      return NextResponse.json(
        {
          ok: false,

          error:
            "Ya existe un bloqueo que se cruza con ese horario.",

          conflict:
            overlappingBlocks[0],
        },
        {
          status: 409,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * CREAR BLOQUEO
     * --------------------------------------------------------
     */

    const {
      data: blockedTime,
      error:
        insertError,
    } = await db
      .from("blocked_times")
      .insert({
        business_id:
          businessId,

        starts_at:
          startDate.toISOString(),

        ends_at:
          endDate.toISOString(),

        reason:
          reason,

        created_by:
          createdBy,
      })
      .select(
        `
          id,
          business_id,
          starts_at,
          ends_at,
          reason,
          created_by,
          created_at
        `
      )
      .single();

    if (insertError) {
      console.error(
        "Blocked time insert error:",
        insertError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible crear el bloqueo.",
          details:
            insertError.message,
        },
        {
          status: 500,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * RESPUESTA
     * --------------------------------------------------------
     */

    return NextResponse.json(
      {
        ok: true,

        message:
          "Horario bloqueado correctamente.",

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

        blocked_time:
          blockedTime,
      },
      {
        status: 201,
      }
    );
  } catch (error) {
    console.error(
      "Blocked times POST internal error:",
      error
    );

    return NextResponse.json(
      {
        ok: false,
        error:
          "Error interno creando el bloqueo.",
      },
      {
        status: 500,
      }
    );
  }
}

/*
 * ============================================================
 * DELETE
 * ELIMINAR BLOQUEO
 * ============================================================
 *
 * Body:
 *
 * {
 *   "id": "UUID-BLOQUEO",
 *   "business_id": "UUID-NEGOCIO"
 * }
 *
 * Exigimos ambos IDs para evitar eliminar accidentalmente
 * un bloqueo perteneciente a otro negocio.
 * ============================================================
 */

export async function DELETE(
  request: NextRequest
) {
  try {
    /*
     * --------------------------------------------------------
     * LEER BODY
     * --------------------------------------------------------
     */

    let body:
      DeleteBlockedTimeBody;

    try {
      body =
        (await request.json()) as DeleteBlockedTimeBody;
    } catch {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El cuerpo de la solicitud debe ser JSON válido.",
        },
        {
          status: 400,
        }
      );
    }

    const id =
      normalizeNullableString(
        body.id
      );

    const businessId =
      normalizeNullableString(
        body.business_id
      );

    /*
     * --------------------------------------------------------
     * VALIDACIONES
     * --------------------------------------------------------
     */

    if (!id) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "id del bloqueo es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    if (!businessId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "business_id es obligatorio.",
        },
        {
          status: 400,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * CONECTAR SUPABASE
     * --------------------------------------------------------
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

    const db = supabase;

    /*
     * --------------------------------------------------------
     * BUSCAR BLOQUEO
     * --------------------------------------------------------
     */

    const {
      data:
        existingBlockedTime,
      error:
        existingBlockedTimeError,
    } = await db
      .from("blocked_times")
      .select(
        `
          id,
          business_id,
          starts_at,
          ends_at,
          reason,
          created_by,
          created_at
        `
      )
      .eq(
        "id",
        id
      )
      .eq(
        "business_id",
        businessId
      )
      .maybeSingle();

    if (
      existingBlockedTimeError
    ) {
      console.error(
        "Blocked time lookup error:",
        existingBlockedTimeError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible consultar el bloqueo.",
          details:
            existingBlockedTimeError.message,
        },
        {
          status: 500,
        }
      );
    }

    if (
      !existingBlockedTime
    ) {
      return NextResponse.json(
        {
          ok: false,
          error:
            "El bloqueo no existe o no pertenece a este negocio.",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * ELIMINAR
     * --------------------------------------------------------
     */

    const {
      error:
        deleteError,
    } = await db
      .from("blocked_times")
      .delete()
      .eq(
        "id",
        id
      )
      .eq(
        "business_id",
        businessId
      );

    if (deleteError) {
      console.error(
        "Blocked time delete error:",
        deleteError
      );

      return NextResponse.json(
        {
          ok: false,
          error:
            "No fue posible eliminar el bloqueo.",
          details:
            deleteError.message,
        },
        {
          status: 500,
        }
      );
    }

    /*
     * --------------------------------------------------------
     * RESPUESTA
     * --------------------------------------------------------
     */

    return NextResponse.json(
      {
        ok: true,

        message:
          "Bloqueo eliminado correctamente.",

        blocked_time:
          existingBlockedTime,
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "Blocked times DELETE internal error:",
      error
    );

    return NextResponse.json(
      {
        ok: false,
        error:
          "Error interno eliminando el bloqueo.",
      },
      {
        status: 500,
      }
    );
  }
}