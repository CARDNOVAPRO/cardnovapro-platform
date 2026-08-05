"use client";

import { useState } from "react";

type BillingPeriod = "monthly" | "annual";

type Plan = {
  id: string;
  name: string;
  monthly: number;
  annual: number;
  normalM: number;
  normalA: number;
  featured?: boolean;
  features: string[];
};

type PaymentResponse = {
  checkoutUrl?: string;
  sandboxUrl?: string;
  error?: string;
};

const plans: Plan[] = [
  {
    id: "presence",
    name: "Presencia Digital",
    monthly: 250,
    annual: 2390,
    normalM: 499,
    normalA: 3990,
    features: [
      "Página personalizada",
      "Dominio, hosting y SSL",
      "WhatsApp, redes y ubicación",
      "Servicios, galería y QR",
    ],
  },
  {
    id: "management",
    name: "Gestión y Agenda",
    monthly: 450,
    annual: 4190,
    normalM: 799,
    normalA: 6990,
    featured: true,
    features: [
      "Todo lo anterior",
      "Agenda y reservaciones",
      "Panel administrativo",
      "Clientes y recordatorios",
      "Control de vigencia",
    ],
  },
  {
    id: "automation",
    name: "Automatización",
    monthly: 650,
    annual: 6290,
    normalM: 1199,
    normalA: 10990,
    features: [
      "Todo lo anterior",
      "WhatsApp automatizado",
      "Seguimiento y renovaciones",
      "Analítica avanzada",
      "Soporte prioritario",
    ],
  },
];

export default function Pricing() {
  const [billing, setBilling] = useState<BillingPeriod>("monthly");
  const [busy, setBusy] = useState("");

  async function pay(planId: string) {
    setBusy(planId);

    try {
      const email = window.prompt("Correo para el pago:")?.trim() ?? "";

      if (!email) {
        return;
      }

      const response = await fetch("/api/payments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          plan: planId,
          billing,
          email,
        }),
      });

      const data = (await response.json()) as PaymentResponse;

      if (!response.ok) {
        throw new Error(data.error || "No se pudo iniciar el pago");
      }

      const checkoutUrl = data.checkoutUrl || data.sandboxUrl;

      if (!checkoutUrl) {
        throw new Error("No se recibió una dirección de pago válida");
      }

      window.location.assign(checkoutUrl);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "No se pudo iniciar el pago";

      window.alert(message);
    } finally {
      setBusy("");
    }
  }

  return (
    <section id="precios" className="section">
      <div className="eyebrow">PRECIOS DE LANZAMIENTO</div>

      <h2>Un plan claro para cada etapa.</h2>

      <div className="billing">
        <button
          type="button"
          className={billing === "monthly" ? "active" : ""}
          onClick={() => setBilling("monthly")}
        >
          Mensual
        </button>

        <button
          type="button"
          className={billing === "annual" ? "active" : ""}
          onClick={() => setBilling("annual")}
        >
          Anual · mayor ahorro
        </button>
      </div>

      <div className="price-grid">
        {plans.map((plan) => {
          const currentPrice =
            billing === "monthly" ? plan.monthly : plan.annual;

          const normalPrice =
            billing === "monthly" ? plan.normalM : plan.normalA;

          const savings = normalPrice - currentPrice;
          const isBusy = busy === plan.id;

          return (
            <article
              key={plan.id}
              className={`price-card ${plan.featured ? "featured" : ""}`}
            >
              {plan.featured && (
                <span className="recommended">RECOMENDADO</span>
              )}

              <h3>{plan.name}</h3>

              <del>${normalPrice.toLocaleString("es-MX")}</del>

              <div className="price">
                ${currentPrice.toLocaleString("es-MX")}
                <small>
                  /{billing === "monthly" ? "mes" : "año"}
                </small>
              </div>

              <p className="saving">
                Ahorras ${savings.toLocaleString("es-MX")}
              </p>

              <ul>
                {plan.features.map((feature) => (
                  <li key={feature}>✓ {feature}</li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => pay(plan.id)}
                disabled={isBusy}
              >
                {isBusy ? "Abriendo pago…" : "Contratar"}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}