import { NextRequest, NextResponse } from "next/server";
import { syncAppointmentToGoogleCalendar } from "../../../../../lib/google-calendar";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const appointmentId = body?.appointmentId;

    if (!appointmentId) {
      return NextResponse.json(
        { error: "Falta appointmentId." },
        { status: 400 }
      );
    }

    const result = await syncAppointmentToGoogleCalendar(appointmentId);

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error sincronizando cita:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Error interno sincronizando la cita.";

    return NextResponse.json({ error: message }, { status: 500 });
  }
}