import {
  NextRequest,
  NextResponse,
} from "next/server";

import crypto from "crypto";

export const dynamic =
  "force-dynamic";

/*
 * ==========================================
 * CARDNOVAPRO
 * GOOGLE CALENDAR - INICIAR CONEXIÓN
 * ==========================================
 *
 * Esta ruta:
 *
 * 1. Recibe el business_id.
 * 2. Genera un state OAuth seguro.
 * 3. Guarda temporalmente el business_id.
 * 4. Redirige al usuario a Google.
 *
 * Ejemplo:
 *
 * /api/google/calendar/connect
 * ?business_id=UUID_DEL_NEGOCIO
 *
 * Así cada negocio de CARDNOVAPRO
 * podrá conectar SU propia cuenta Google.
 * ==========================================
 */

export async function GET(
  request: NextRequest
) {
  /*
   * ==========================================
   * 1. VARIABLES GOOGLE
   * ==========================================
   */

  const clientId =
    process.env.GOOGLE_CLIENT_ID;

  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI;

  if (
    !clientId ||
    !redirectUri
  ) {
    return NextResponse.json(
      {
        error:
          "Google Calendar no está configurado.",

        missing: {
          GOOGLE_CLIENT_ID:
            !clientId,

          GOOGLE_REDIRECT_URI:
            !redirectUri,
        },
      },
      {
        status: 500,
      }
    );
  }

  /*
   * ==========================================
   * 2. RECIBIR BUSINESS ID
   * ==========================================
   */

  const businessId =
    request.nextUrl.searchParams.get(
      "business_id"
    );

  if (!businessId) {
    return NextResponse.json(
      {
        error:
          "Falta business_id para conectar Google Calendar.",
      },
      {
        status: 400,
      }
    );
  }

  /*
   * ==========================================
   * 3. VALIDAR FORMATO UUID
   * ==========================================
   *
   * La existencia real del negocio
   * se vuelve a comprobar en callback.
   *
   * Aquí únicamente impedimos valores
   * claramente inválidos.
   * ==========================================
   */

  const uuidPattern =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

  if (
    !uuidPattern.test(
      businessId
    )
  ) {
    return NextResponse.json(
      {
        error:
          "El business_id no tiene un formato válido.",
      },
      {
        status: 400,
      }
    );
  }

  /*
   * ==========================================
   * 4. GENERAR STATE OAUTH
   * ==========================================
   */

  const state =
    crypto
      .randomBytes(32)
      .toString("hex");

  /*
   * ==========================================
   * 5. SCOPES GOOGLE
   * ==========================================
   *
   * openid:
   * identificar cuenta.
   *
   * profile:
   * información básica.
   *
   * email:
   * correo conectado.
   *
   * calendar.events:
   * crear / modificar / eliminar eventos.
   *
   * calendar.readonly:
   * leer metadata del calendario.
   * ==========================================
   */

  const scopes = [
    "openid",
    "profile",
    "email",
    "https://www.googleapis.com/auth/calendar.events",
    "https://www.googleapis.com/auth/calendar.readonly",
  ];

  /*
   * ==========================================
   * 6. CREAR SOLICITUD OAUTH
   * ==========================================
   */

  const params =
    new URLSearchParams({
      client_id:
        clientId,

      redirect_uri:
        redirectUri,

      response_type:
        "code",

      scope:
        scopes.join(" "),

      /*
       * Necesitamos refresh_token
       * para sincronización automática
       * aunque el dueño no tenga Google abierto.
       */

      access_type:
        "offline",

      /*
       * Durante desarrollo seguimos
       * solicitando consentimiento.
       */

      prompt:
        "consent",

      include_granted_scopes:
        "true",

      state,
    });

  /*
   * ==========================================
   * 7. URL GOOGLE
   * ==========================================
   */

  const authorizationUrl =
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;

  /*
   * ==========================================
   * 8. CREAR REDIRECCIÓN
   * ==========================================
   */

  const response =
    NextResponse.redirect(
      authorizationUrl
    );

  /*
   * ==========================================
   * 9. CONFIGURACIÓN COMÚN DE COOKIES
   * ==========================================
   */

  const cookieOptions = {
    httpOnly:
      true,

    sameSite:
      "lax" as const,

    secure:
      process.env.NODE_ENV ===
      "production",

    path:
      "/",

    maxAge:
      60 * 10,
  };

  /*
   * ==========================================
   * 10. GUARDAR STATE
   * ==========================================
   */

  response.cookies.set(
    "cardnovapro_google_oauth_state",
    state,
    cookieOptions
  );

  /*
   * ==========================================
   * 11. GUARDAR BUSINESS ID
   * ==========================================
   *
   * Esta cookie permite que cuando Google
   * regrese al callback sepamos exactamente
   * qué negocio inició la autorización.
   *
   * NO se guarda token aquí.
   * NO se expone a JavaScript.
   * ==========================================
   */

  response.cookies.set(
    "cardnovapro_google_oauth_business",
    businessId,
    cookieOptions
  );

  /*
   * ==========================================
   * 12. LOG DE DESARROLLO
   * ==========================================
   */

  console.log(
    "Google OAuth iniciado para negocio:",
    businessId
  );

  /*
   * ==========================================
   * 13. IR A GOOGLE
   * ==========================================
   */

  return response;
}