import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  getSupabaseAdmin,
} from "../../../../../lib/supabase-admin";

export const dynamic =
  "force-dynamic";

export async function GET(
  request: NextRequest
) {
  const clientId =
    process.env.GOOGLE_CLIENT_ID;

  const clientSecret =
    process.env.GOOGLE_CLIENT_SECRET;

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI;

  if (
    !clientId ||
    !clientSecret ||
    !redirectUri
  ) {
    return NextResponse.json(
      {
        error:
          "Faltan variables de Google OAuth.",
      },
      {
        status: 500,
      }
    );
  }

  const searchParams =
    request.nextUrl.searchParams;

  const code =
    searchParams.get("code");

  const state =
    searchParams.get("state");

  const googleError =
    searchParams.get("error");

  if (googleError) {
    return NextResponse.json(
      {
        error:
          "Google no autorizó la conexión.",
        googleError,
      },
      {
        status: 400,
      }
    );
  }

  if (!code || !state) {
    return NextResponse.json(
      {
        error:
          "Google no devolvió code/state correctamente.",
      },
      {
        status: 400,
      }
    );
  }

  const savedState =
    request.cookies.get(
      "cardnovapro_google_oauth_state"
    )?.value;

  if (
    !savedState ||
    savedState !== state
  ) {
    return NextResponse.json(
      {
        error:
          "La validación de seguridad OAuth falló.",
      },
      {
        status: 400,
      }
    );
  }

  const businessId =
    request.cookies.get(
      "cardnovapro_google_oauth_business"
    )?.value;

  if (!businessId) {
    return NextResponse.json(
      {
        error:
          "No fue posible identificar el negocio.",
      },
      {
        status: 400,
      }
    );
  }

  try {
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
      .select(
        "id, name, slug"
      )
      .eq(
        "id",
        businessId
      )
      .single();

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

    const tokenResponse =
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
              code,

              client_id:
                clientId,

              client_secret:
                clientSecret,

              redirect_uri:
                redirectUri,

              grant_type:
                "authorization_code",
            }),

          cache:
            "no-store",
        }
      );

    const tokens =
      await tokenResponse.json();

    if (
      !tokenResponse.ok ||
      !tokens.access_token
    ) {
      console.error(
        "Google token error:",
        tokens
      );

      return NextResponse.json(
        {
          error:
            "Google no pudo generar los tokens.",
        },
        {
          status: 400,
        }
      );
    }

    let googleEmail:
      | string
      | null =
      null;

    let googleAccountId:
      | string
      | null =
      null;

    try {
      const userInfoResponse =
        await fetch(
          "https://openidconnect.googleapis.com/v1/userinfo",
          {
            headers: {
              Authorization:
                `Bearer ${tokens.access_token}`,
            },

            cache:
              "no-store",
          }
        );

      const userInfo =
        await userInfoResponse.json();

      if (
        userInfoResponse.ok
      ) {
        googleEmail =
          typeof userInfo.email ===
          "string"
            ? userInfo.email
            : null;

        googleAccountId =
          typeof userInfo.sub ===
          "string"
            ? userInfo.sub
            : null;
      } else {
        console.error(
          "Google UserInfo error:",
          userInfo
        );
      }
    } catch (
      userInfoError
    ) {
      console.error(
        "UserInfo error:",
        userInfoError
      );
    }

    let calendarId =
      "primary";

    let calendarName:
      | string
      | null =
      null;

    try {
      const calendarResponse =
        await fetch(
          "https://www.googleapis.com/calendar/v3/calendars/primary",
          {
            headers: {
              Authorization:
                `Bearer ${tokens.access_token}`,
            },

            cache:
              "no-store",
          }
        );

      const calendarData =
        await calendarResponse.json();

      if (
        calendarResponse.ok
      ) {
        if (
          typeof calendarData.id ===
          "string"
        ) {
          calendarId =
            calendarData.id;
        }

        if (
          typeof calendarData.summary ===
          "string"
        ) {
          calendarName =
            calendarData.summary;
        }
      } else {
        console.error(
          "Calendar metadata error:",
          calendarData
        );
      }
    } catch (
      calendarError
    ) {
      console.error(
        "Calendar metadata error:",
        calendarError
      );
    }

    const expiresIn =
      typeof tokens.expires_in ===
      "number"
        ? tokens.expires_in
        : Number(
            tokens.expires_in ??
              3600
          );

    const expiresAt =
      new Date(
        Date.now() +
          expiresIn * 1000
      ).toISOString();

    const {
      data:
        existingConnection,
    } = await db
      .from(
        "google_calendar_connections"
      )
      .select(
        `
          refresh_token,
          google_email,
          google_account_id,
          calendar_name,
          calendar_id
        `
      )
      .eq(
        "business_id",
        business.id
      )
      .maybeSingle();

    const refreshToken =
      tokens.refresh_token ??
      existingConnection?.refresh_token ??
      null;

    googleEmail =
      googleEmail ??
      existingConnection?.google_email ??
      null;

    googleAccountId =
      googleAccountId ??
      existingConnection?.google_account_id ??
      null;

    calendarName =
      calendarName ??
      existingConnection?.calendar_name ??
      null;

    if (
      calendarId ===
        "primary" &&
      existingConnection?.calendar_id
    ) {
      calendarId =
        existingConnection.calendar_id;
    }

    const {
      error:
        connectionError,
    } = await db
      .from(
        "google_calendar_connections"
      )
      .upsert(
        {
          business_id:
            business.id,

          access_token:
            tokens.access_token,

          refresh_token:
            refreshToken,

          token_type:
            tokens.token_type ??
            "Bearer",

          scope:
            tokens.scope ??
            null,

          expires_at:
            expiresAt,

          calendar_id:
            calendarId,

          google_email:
            googleEmail,

          google_account_id:
            googleAccountId,

          calendar_name:
            calendarName,

          connected_at:
            new Date().toISOString(),

          updated_at:
            new Date().toISOString(),
        },
        {
          onConflict:
            "business_id",
        }
      );

    if (
      connectionError
    ) {
      console.error(
        "Error guardando Google Calendar:",
        connectionError
      );

      return NextResponse.json(
        {
          error:
            "Google se conectó, pero no se pudo guardar.",
        },
        {
          status: 500,
        }
      );
    }

    console.log(
      "Google Calendar conectado:",
      {
        businessId:
          business.id,

        business:
          business.name,

        googleEmail,

        googleAccountId,

        calendarId,

        calendarName,
      }
    );

    const redirectUrl =
      new URL(
        "/admin/appointments",
        request.url
      );

    redirectUrl.searchParams.set(
      "business_id",
      business.id
    );

    redirectUrl.searchParams.set(
      "google",
      "connected"
    );

    const response =
      NextResponse.redirect(
        redirectUrl
      );

    response.cookies.delete(
      "cardnovapro_google_oauth_state"
    );

    response.cookies.delete(
      "cardnovapro_google_oauth_business"
    );

    return response;
  } catch (error) {
    console.error(
      "Google Calendar OAuth callback error:",
      error
    );

    return NextResponse.json(
      {
        error:
          "Error interno conectando Google Calendar.",
      },
      {
        status: 500,
      }
    );
  }
}