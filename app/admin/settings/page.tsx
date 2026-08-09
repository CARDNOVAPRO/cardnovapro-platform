export default function Page() {
  return (
    <main style={{
      minHeight: "100vh",
      padding: "40px",
      background: "#0b1020",
      color: "#ffffff",
      fontFamily: "Arial, sans-serif"
    }}>
      <p style={{ opacity: 0.65, marginBottom: 8 }}>CARDNOVAPRO</p>
      <h1 style={{ fontSize: 36, margin: 0 }}>Configuración</h1>
      <p style={{ marginTop: 12, opacity: 0.8, maxWidth: 720 }}>Preferencias, integraciones y parámetros del negocio.</p>
      <div style={{
        marginTop: 32,
        padding: 24,
        border: "1px solid rgba(255,255,255,.12)",
        borderRadius: 18,
        background: "rgba(255,255,255,.04)"
      }}>
        Módulo preparado. La interfaz definitiva se construirá en el siguiente paso.
      </div>
    </main>
  );
}
