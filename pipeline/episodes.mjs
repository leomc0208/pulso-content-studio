// Catálogo de episodios reales de Pulso-POS (24 funcionalidades + episodios dev)
// Los episodios con `hasRealCaptures: true` usan capturas reales en video-assets/episodes/<id>/

export const EPISODES = [
  {
    id: 'abono-parcial',
    number: 1,
    pillar: 'pulso',
    series: 'Cobranza y Fiados',
    title: 'Cómo registrar un abono parcial',
    feature: 'Cobranza → cliente → + Abonar → monto ($) + Pago Móvil + Bs. automático + Ref → Registrar Abono',
    hasRealCaptures: true,
    hook: '¿Un cliente te pagó solo parte del fiado? Así lo anotas en 4 segundos.',
    cta: 'Pruébalo gratis hoy en el Modo Demo 1-Tap.',
    steps: [
      {
        id: 'step-1',
        badge: 'Cobranza en vivo',
        img: '01-cobranza.png',
        caption: 'Abre Clientes y toca al que te va a abonar.',
        highlight: 'toca al que te va a abonar',
        focus: { scale: 1.22, x: 0, y: 12 },
        tap: { x: 31.8, y: 32.6 },
        sfx: 'whoosh-short.mp3',
        speech: 'Cuando un cliente te abona parte de su deuda, solo entras a Clientes y tocas su tarjeta.',
      },
      {
        id: 'step-2',
        badge: 'Paso 1 · + Abonar',
        img: '02-cliente-sheet.png',
        caption: 'Ves su saldo y tocas + Abonar.',
        highlight: '+ Abonar',
        focus: { scale: 1.28, x: 14, y: -22 },
        tap: { x: 29.6, y: 94.9 },
        sfx: 'click-soft.mp3',
        speech: 'Ahí ves sus compras, lo que debe y tocas el botón Más Abonar.',
      },
      {
        id: 'step-3',
        badge: 'Paso 2 · Pago Móvil y Bs.',
        img: '03-abono-monto.png',
        caption: 'Calcula los Bs. exactos y elige Pago Móvil o efectivo.',
        highlight: 'Bs. exactos',
        focus: { scale: 1.16, x: 1.5, y: -9 },
        tap: { x: 47.8, y: 76.2 },
        sfx: 'pop.mp3',
        speech: 'Escribes el monto en dólares, Pulso calcula los bolívares al instante y eliges Pago Móvil con su referencia.',
      },
      {
        id: 'step-4',
        badge: 'Paso 3 · Registrar Abono',
        img: '03-abono-monto.png',
        caption: 'Confirmas tocando Registrar Abono $15.',
        highlight: 'Registrar Abono $15',
        focus: { scale: 1.22, x: -1.5, y: -11 },
        tap: { x: 50, y: 93.8 },
        sfx: 'click-soft.mp3',
        speech: 'Verificas todo y confirmas en un solo toque en Registrar Abono.',
      },
      {
        id: 'step-5',
        badge: 'Listo · Comprobante WA',
        img: '04-cobranza-actualizada.png',
        caption: 'Suma en Caja y mandas el comprobante por WhatsApp.',
        highlight: 'WhatsApp',
        focus: { scale: 1.04, x: 0, y: 0 },
        tap: null,
        sfx: 'chime.mp3',
        speech: 'Listo. Baja Por Cobrar, suma directo en Caja y le envías el comprobante por WhatsApp en un toque.',
      },
    ],
    caption_youtube: 'Cómo registrar un abono parcial con Pago Móvil y Bs. | Pulso-POS #Shorts',
    caption_instagram: '¿Un cliente te pagó solo parte del fiado por Pago Móvil? Mira cómo Pulso-POS calcula los bolívares exactos, guarda la referencia y suma directo en Caja.\n\nPruébalo en Modo Demo 1-Tap (link en bio).',
    caption_tiktok: '¿Aún sacas la cuenta de bolívares en calculadora cuando te abonan un fiado? Mira cómo lo hace Pulso-POS 👇',
    hashtags: ['#PulsoPOS', '#Cobranza', '#PagoMovil', '#Fiados', '#NegociosVenezuela'],
  },
  // Siguientes episodios listos en el plan (sin capturas aún; el Planificador los prioriza al añadirlas)
  { id: 'nuevo-cliente', number: 2, pillar: 'pulso', series: 'Cobranza y Fiados', title: 'Cómo agregar un cliente nuevo', feature: 'NewCustomerModal: Nombre + WhatsApp país + Cédula', hasRealCaptures: false },
  { id: 'recordatorios-whatsapp', number: 3, pillar: 'pulso', series: 'Cobranza y Fiados', title: 'Recordatorios por WhatsApp por vencimiento', feature: 'WhatsAppRemindersModal: Por vencer → Enviar Aviso a WhatsApp', hasRealCaptures: false },
  { id: 'liquidar-deuda', number: 4, pillar: 'pulso', series: 'Cobranza y Fiados', title: 'Liquidar una deuda completa en 1 toque', feature: 'Check circular → Pagados → Cobrado Hoy', hasRealCaptures: false },
  { id: 'historial-abonos', number: 5, pillar: 'pulso', series: 'Cobranza y Fiados', title: 'Historial de abonos y detalle de deuda', feature: 'CustomerAbonoHistoryModal + DebtDetailsModal', hasRealCaptures: false },
  { id: 'filtros-cobranza', number: 6, pillar: 'pulso', series: 'Cobranza y Fiados', title: 'Filtros en vivo: Vencidos vs. Vencen Hoy', feature: 'Píldoras Todos / Vencidos / Vencen Hoy / Al día / Pagados', hasRealCaptures: false },
  { id: 'venta-contado', number: 7, pillar: 'pulso', series: 'Ventas POS', title: 'Venta rápida al Contado', feature: 'Vender → Contado → SaleSuccessModal', hasRealCaptures: false },
  { id: 'venta-fiada', number: 8, pillar: 'pulso', series: 'Ventas POS', title: 'Venta Fiada con fecha acordada', feature: 'Vender → Fiado → SaleCreditModal (+ PIN)', hasRealCaptures: false },
  { id: 'ticket-whatsapp', number: 9, pillar: 'pulso', series: 'Ventas POS', title: 'Enviar ticket de venta por WhatsApp', feature: 'SaleSuccessModal → Enviar Ticket WhatsApp', hasRealCaptures: false },
  { id: 'entregas-parciales', number: 10, pillar: 'pulso', series: 'Ventas POS', title: 'Entregas parciales por encargo', feature: 'PartialDeliveryModal', hasRealCaptures: false },
  { id: 'conciliar-pago-movil', number: 11, pillar: 'pulso', series: 'Venezuela Pro', title: 'Conciliar Pago Móvil desde Excel/CSV', feature: 'PagoMovilReconcileModal → Marcar como Verificados', hasRealCaptures: false },
  { id: 'referencias-duplicadas', number: 12, pillar: 'pulso', series: 'Venezuela Pro', title: 'Detector de referencias duplicadas', feature: 'DuplicateRefWarning anti-estafa', hasRealCaptures: false },
  { id: 'tasa-bcv-pin', number: 13, pillar: 'pulso', series: 'Venezuela Pro', title: 'Cambiar tasa BCV con protección PIN', feature: 'ExchangeRateModal + PIN 4 dígitos', hasRealCaptures: false },
  { id: 'datos-pago-movil', number: 14, pillar: 'pulso', series: 'Venezuela Pro', title: 'Guardar y compartir datos de Pago Móvil', feature: 'PagoMovilModal', hasRealCaptures: false },
  { id: 'producto-foto', number: 15, pillar: 'pulso', series: 'Inventario', title: 'Agregar producto con foto de cámara', feature: 'NewProductModal + compresión automática', hasRealCaptures: false },
  { id: 'codigo-barras', number: 16, pillar: 'pulso', series: 'Inventario', title: 'Escanear código de barras con cámara', feature: 'BarcodeScannerModal', hasRealCaptures: false },
  { id: 'por-reponer', number: 17, pillar: 'pulso', series: 'Inventario', title: 'Checklist Por Reponer (stock bajo)', feature: 'RestockModal → suma stock + egreso automático', hasRealCaptures: false },
  { id: 'importar-excel', number: 18, pillar: 'pulso', series: 'Inventario', title: 'Importar inventario desde Excel/CSV', feature: 'ExcelImportModal', hasRealCaptures: false },
  { id: 'pedido-proveedores', number: 19, pillar: 'pulso', series: 'Inventario', title: 'Pedido a proveedores por WhatsApp', feature: 'SuppliersModal → Enviar Pedido por WhatsApp', hasRealCaptures: false },
  { id: 'mermas', number: 20, pillar: 'pulso', series: 'Inventario', title: 'Control de mermas y vencimientos', feature: 'ArchivedMermaModal', hasRealCaptures: false },
  { id: 'gastos-rapidos', number: 21, pillar: 'pulso', series: 'Caja e IA', title: 'Registrar gastos e ingresos rápidos', feature: 'QuickExpenseModal / QuickIncomeModal', hasRealCaptures: false },
  { id: 'cierre-caja', number: 22, pillar: 'pulso', series: 'Caja e IA', title: 'Cierre de caja por turno', feature: 'CashClosureModal', hasRealCaptures: false },
  { id: 'pulsi-ia', number: 23, pillar: 'pulso', series: 'Caja e IA', title: 'Pregúntale a Pulsi (Asistente IA)', feature: 'AiAssistantModal con finanzas reales', hasRealCaptures: false },
  { id: 'permisos-pin', number: 24, pillar: 'pulso', series: 'Caja e IA', title: 'Permisos por empleado + PIN / Face ID', feature: 'PermissionsModal + PinLockModal', hasRealCaptures: false },
];

export function findEpisode(episodeId) {
  if (!episodeId) return null;
  return EPISODES.find((e) => e.id === episodeId) || null;
}

export function pickNextEpisode(rotationIndex = 0) {
  const ready = EPISODES.filter((e) => e.hasRealCaptures);
  if (ready.length > 0) {
    return ready[rotationIndex % ready.length];
  }
  return EPISODES[0];
}
