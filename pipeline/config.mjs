// Configuración editorial y de identidad visual (cuenta única: Pulso-POS + Dev)

export const PILLARS = {
  pulso: {
    id: 'pulso',
    label: 'Pulso-POS',
    weight: 0.5,
    palette: {
      bg: '#0F172A',
      surface: '#1E293B',
      primary: '#1E3A8A',
      accent: '#10B981',
      warning: '#F59E0B',
      danger: '#EF4444',
      text: '#F8FAFC',
      muted: '#94A3B8',
    },
    cta: 'Entra ahora en PulsoPOS.web.app',
    defaultHashtags: ['#PulsoPOS', '#Bodega', '#NegociosVenezuela', '#Fiados', '#PuntoDeVenta'],
  },
  build_in_public: {
    id: 'build_in_public',
    label: 'Build in Public',
    weight: 0.3,
    palette: {
      bg: '#0B1120',
      surface: '#172033',
      primary: '#0EA5E9',
      accent: '#F59E0B',
      warning: '#F59E0B',
      danger: '#EF4444',
      text: '#F8FAFC',
      muted: '#94A3B8',
    },
    cta: 'Sígueme para ver cómo construyo apps con IA',
    defaultHashtags: ['#BuildInPublic', '#Programador', '#AgentesIA', '#ReactNative', '#DevLatam'],
  },
  dev_services: {
    id: 'dev_services',
    label: 'Servicios Dev',
    weight: 0.2,
    palette: {
      bg: '#090D16',
      surface: '#131C2E',
      primary: '#6366F1',
      accent: '#22D3EE',
      warning: '#F59E0B',
      danger: '#EF4444',
      text: '#F8FAFC',
      muted: '#94A3B8',
    },
    cta: '¿Necesitas una app o sistema a medida? Escríbeme al DM',
    defaultHashtags: ['#DesarrolloMovil', '#AppsAMedida', '#Automatizacion', '#Emprendedores', '#Software'],
  },
  pulso_ad: {
    id: 'pulso_ad',
    label: 'Anuncio Pulso · 2pm',
    weight: 0.33,
    palette: {
      bg: '#000000',
      surface: '#1C1C1E',
      primary: '#0A84FF',
      accent: '#38BDF8',
      warning: '#0A84FF',
      danger: '#FF453A',
      text: '#FFFFFF',
      muted: '#8E8E93',
    },
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    defaultHashtags: ['#PulsoPOS', '#AppParaNegocios', '#NegociosVenezuela', '#PagoMovil', '#BodegasVenezuela'],
  },
  sitcom_gemini: {
    id: 'sitcom_gemini',
    label: 'Sitcom Gemini · 7pm',
    weight: 0.33,
    palette: {
      bg: '#060918',
      surface: '#111936',
      primary: '#4285F4',
      accent: '#9B72CB',
      warning: '#FACC15',
      danger: '#FF453A',
      text: '#FFFFFF',
      muted: '#94A3B8',
    },
    cta: '¿Qué otro bug quieres en el próximo episodio? Comenta 👇',
    defaultHashtags: ['#Programacion', '#GeminiAI', '#JavaScript', '#DevHumor', '#TechTikTok'],
  },
};

export function pickPillarByRotation(index = 0) {
  // Rotación 50% pulso, 30% build_in_public, 20% dev_services (ciclo de 10 videos)
  const pattern = [
    'pulso',
    'pulso',
    'build_in_public',
    'pulso',
    'dev_services',
    'pulso',
    'build_in_public',
    'pulso',
    'build_in_public',
    'dev_services',
  ];
  return PILLARS[pattern[index % pattern.length]];
}

export const FALLBACK_TOPICS = {
  pulso: [
    {
      topic: 'Cobrar fiados por WhatsApp en 1 toque',
      hook: '¿Todavía llevas los fiados en un cuaderno y pierdes plata?',
      scenes: [
        { title: 'El problema', body: 'Fiados anotados en papel = dinero que nunca vuelve.', duration: 4 },
        { title: 'Cobranza Checklist', body: 'Mira quién te debe hoy, vencido o al día con un toque.', duration: 5 },
        { title: 'WhatsApp listo', body: 'Envía el recordatorio con el monto exacto en 1 segundo.', duration: 5 },
        { title: 'Caja en vivo', body: 'Cada abono suma automáticamente a tu Pulso de Caja.', duration: 4 },
      ],
    },
    {
      topic: 'Saber cuánto dinero real tienes hoy en caja',
      hook: '¿Vendes todo el día pero al cerrar no sabes cuánto ganaste?',
      scenes: [
        { title: 'Ventas vs. realidad', body: 'Vender fiado no es efectivo en el bolsillo.', duration: 4 },
        { title: 'Pulso de Caja', body: 'Balance neto real = Ingresos cobrados menos gastos.', duration: 5 },
        { title: 'Gastos al instante', body: 'Anota luz, fletes o reposición en 5 segundos.', duration: 5 },
        { title: 'Control total', body: 'Lleva tu bodega o tienda desde el celular.', duration: 4 },
      ],
    },
    {
      topic: 'Inventario con foto desde el celular',
      hook: 'Deja de perder ventas por quedarte sin mercancía sin avisar',
      scenes: [
        { title: 'Sin código de barras', body: 'Toma la foto con tu celular y listo.', duration: 4 },
        { title: 'Alerta Por Reponer', body: 'Pulso te avisa automático cuando el stock baja de 5.', duration: 5 },
        { title: 'Compra inteligente', body: 'Marca lo comprado y registra el egreso solo.', duration: 5 },
        { title: 'Pruébalo ya', body: 'Explora el 100% de la app con el Modo Demo 1-Tap.', duration: 4 },
      ],
    },
  ],
  build_in_public: [
    {
      topic: 'Mi oficina virtual de agentes IA ($0/mes)',
      hook: 'Construí una oficina virtual pixel-art que hace mis videos sola',
      scenes: [
        { title: 'El equipo IA', body: '6 agentes: Director, Lupa, Pluma, Frame, Onda y Cohete.', duration: 4 },
        { title: 'Costo $0/mes', body: 'GitHub Actions + Firebase + HyperFrames.', duration: 5 },
        { title: 'Desde el celular', body: 'Reviso el video y apruebo con un solo toque.', duration: 5 },
        { title: 'Build in Public', body: 'Todo lo que construyo para Pulso lo comparto aquí.', duration: 4 },
      ],
    },
  ],
  dev_services: [
    {
      topic: 'Apps móviles a medida para negocios reales',
      hook: 'Tu negocio no necesita otro Excel complicado',
      scenes: [
        { title: 'El caos diario', body: 'Hojas de cálculo, mensajes sueltos y cuentas que no cuadran.', duration: 4 },
        { title: 'App rápida', body: 'Software pensado para usarse con una mano en tu celular.', duration: 5 },
        { title: 'Caso real: Pulso', body: 'Ventas, fiados, WhatsApp e inventario en una sola app.', duration: 5 },
        { title: 'Hablemos', body: 'Escríbeme y automatizamos tu negocio.', duration: 4 },
      ],
    },
  ],
};
