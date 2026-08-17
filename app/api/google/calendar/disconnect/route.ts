import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  getSupabaseAdmin,
} from "../../../../../lib/supabase-admin";

export const dynamic =
  "force-dynamic";

function isUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

export async function POST(
  request: NextRequest
) {
  try {
    const formData =
      await request.formData();

    const businessId =
      String(
        formData.get(
          "business_id"
        ) ?? ""
      ).trim();

    if (
      !businessId ||
      !isUuid(businessId)
    ) {
      return NextResponse.json(
        {
          error:
            "business_id inválido.",
        },
        {
          status: 400,
        }
      );
    }

    const supabase =
      getSupabaseAdmin();

    if (!supabase) {
      return NextResponse.json(
        {
          error:
            "No fue posible conectar con Supabase.",
        },
        {
          status: 500,
        }
      );
    }

    const db = supabase;

    const {
      data: business,
      error: businessError,
    } = await db
      .from("businesses")
      .select("id, name")
      .eq("id", businessId)
      .maybeSingle();

    if (
      businessError ||
      !business
    ) {
      return NextResponse.json(
        {
          error:
            "El negocio no existe.",
        },
        {
          status: 404,
        }
      );
    }

    /*
     * IMPORTANTE:
     *
     * Eliminamos la conexión solamente
     * dentro de CARDNOVAPRO.
     *
     * NO revocamos globalmente OAuth
     * en Google porque una misma cuenta
     * podría utilizarse en otros negocios.
     */

    const {
      error: deleteError,
    } = await db
      .from(
        "google_calendar_connections"
      )
      .delete()
      .eq(
        "business_id",
        businessId
      );

    if (deleteError) {
      console.error(
        "Error desconectando Google Calendar:",
        deleteError
      );

      return NextResponse.json(
        {
          error:
            "No fue posible desconectar Google Calendar.",
        },
        {
          status: 500,
        }
      );
    }

    console.log(
      "Google Calendar desconectado del negocio:",
      businessId
    );

    const redirectUrl =
      new URL(
        "/admin/appointments",
        request.url
      );

    redirectUrl.searchParams.set(
      "business_id",
      businessId
    );

    redirectUrl.searchParams.set(
      "google",
      "disconnected"
    );

    return NextResponse.redirect(
      redirectUrl,
      303
    );
  } catch (error) {
    console.error(
      "Google disconnect error:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Error interno desconectando Google Calendar.",
      },
      {
        status: 500,
      }
    );
  }
}