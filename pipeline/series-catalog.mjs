// Catálogo de producción para las series de las 2:00 PM (Anuncio Pulso estilo Opal)
// y 7:00 PM (Sitcom 3D Dev × Gemini con colores reales de Gemini).

export const AD_EPISODES = [
  {
    id: 'ad-cuaderno-no-mas',
    number: 1,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Dolor → Solución (10s)',
    title: '¿Cuaderno? No más.',
    context: 'Spot cinematográfico de Pulso-POS: lista real de fiados, abono con Tasa BCV + Pago Móvil, comprobante WhatsApp y Caja en vivo.',
    cover_title: 'ADIÓS AL CUADERNO',
    hook: '¿Todavía anotas fiados en cuaderno? Mira cómo Pulso-POS cobra, calcula Bs. y cuadra tu caja en 1 toque.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: 'Deja el cuaderno de fiados atrás 📒❌\nRegistra abonos con Pago Móvil y Tasa BCV automática, manda comprobante por WhatsApp y cuadra tu Caja al instante.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#ControlDeFiados', '#NegociosVenezuela', '#PagoMovil', '#BodegasVenezuela'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Control de Fiados',
      modulePill: 'Tasa BCV auto',
      rows: [
        { title: 'María González', meta: 'Fiado vencido · 3 días', amount: '$45.00', action: '+ Abonar', focus: true },
        { title: 'Carlos Pérez', meta: 'Vence hoy · 5:00 PM', amount: '$32.50', action: 'Cobrar', focus: false },
        { title: 'José Rojas', meta: 'Al día · Pagó ayer', amount: '$0.00', action: 'Al día', focus: false },
      ],
      sheetTitle: 'Registrar Abono',
      sheetTag: '✓ Ref única',
      usdPrefix: '$',
      usdTarget: 15,
      usdDecimals: 2,
      bsRate: 63.38,
      m1Label: 'Método',
      m1Val: 'Pago Móvil',
      m2Label: 'Referencia',
      m2Val: '#88412',
      confirmBtn: 'Registrar Abono $15',
      waTitle: 'Comprobante enviado por WhatsApp',
      waSub: 'María González · Saldo restante: $30.00',
      cajaKicker: 'Pulso de Caja · Hoy',
      cajaStart: 201.5,
      cajaEnd: 216.5,
      cajaDelta: '+$15.00 ▲',
      cajaSub: 'Baja Por Cobrar · Suma directo en Caja',
      headlineTop: 'Adiós al cuaderno.',
      headlineAccent: 'Control total en Pulso.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · Desde tu celular',
      url: 'PulsoPOS.web.app',
    },
  },
  {
    id: 'ad-tasa-bcv-auto',
    number: 2,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Dolor → Solución (10s)',
    title: 'Cero calculadora con Tasa BCV',
    context: 'Conversión automática entre dólares y bolívares a Tasa BCV en cada venta y abono de Pulso-POS.',
    cover_title: 'TASA BCV AUTOMÁTICA',
    hook: 'Cero calculadora: Pulso-POS sincroniza la Tasa BCV y calcula bolívares exactos al instante.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: '¿Sigues sacando cuentas en calculadora cada vez que cambia la tasa? 🧮❌\nPulso-POS sincroniza la Tasa BCV y convierte cada cobro a bolívares exactos al instante.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#TasaBCV', '#PagoMovil', '#NegociosVenezuela', '#PuntoDeVenta'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Tasa BCV en vivo',
      modulePill: 'PIN protegido',
      rows: [
        { title: 'Harina + Aceite + Café', meta: 'Venta rápida · Carrito POS', amount: '$24.50', action: 'Cobrar Bs.', focus: true },
        { title: 'Tasa BCV Oficial', meta: 'Sincronizada automáticamente', amount: 'Bs. 63,38', action: 'Activa', focus: false },
        { title: 'Protección PIN', meta: 'Solo el dueño modifica tasa', amount: 'Activo', action: 'Seguro', focus: false },
      ],
      sheetTitle: 'Cobro en $ y Bs.',
      sheetTag: 'Tasa BCV Oficial',
      usdPrefix: '$',
      usdTarget: 24.5,
      usdDecimals: 2,
      bsRate: 63.38,
      m1Label: 'Pago recibido',
      m1Val: 'Pago Móvil',
      m2Label: 'Protección',
      m2Val: 'PIN Activo',
      confirmBtn: 'Confirmar Cobro Bs.',
      waTitle: 'Ticket digital con tasa exacta',
      waSub: '$24.50 = Bs. 1.552,81 enviado por WA',
      cajaKicker: 'Ventas en Bolívares · Hoy',
      cajaStart: 310.0,
      cajaEnd: 334.5,
      cajaDelta: '+$24.50 ▲',
      cajaSub: 'Sin errores de calculadora ni pérdidas',
      headlineTop: 'Cero calculadora.',
      headlineAccent: 'Tasa BCV al instante.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · Desde tu celular',
      url: 'PulsoPOS.web.app',
    },
  },
  {
    id: 'ad-cobro-whatsapp',
    number: 3,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Dolor → Solución (10s)',
    title: 'Cobra fiados en 1 toque',
    context: 'Filtra clientes vencidos y envía recordatorios redactados por WhatsApp en 1 toque.',
    cover_title: 'COBRA POR WHATSAPP',
    hook: 'Cobra tus fiados vencidos por WhatsApp en 1 toque sin pena ni perder la tarde.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: 'Cobrar fiados no tiene que dar pena ni quitarte la tarde 📲\nPulso filtra quién venció y envía el aviso con el saldo exacto por WhatsApp en 1 toque.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#Cobranza', '#WhatsAppBusiness', '#NegociosVenezuela', '#ControlDeFiados'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Cobranza WhatsApp',
      modulePill: 'Filtro: Vencidos',
      rows: [
        { title: 'Luis Mendoza', meta: 'Vencido hace 5 días · WA listo', amount: '$40.00', action: 'Enviar WA', focus: true },
        { title: 'Ana Castillo', meta: 'Vence hoy · 1 toque', amount: '$18.00', action: 'Enviar WA', focus: false },
        { title: 'Pedro Silva', meta: 'Vencido · 2 días', amount: '$25.00', action: 'Enviar WA', focus: false },
      ],
      sheetTitle: 'Aviso por WhatsApp',
      sheetTag: 'Mensaje listo',
      usdPrefix: '$',
      usdTarget: 40,
      usdDecimals: 2,
      bsRate: 63.38,
      m1Label: 'Destinatario',
      m1Val: 'Luis Mendoza',
      m2Label: 'Datos banco',
      m2Val: 'Pago Móvil incluido',
      confirmBtn: 'Enviar Recordatorio WA',
      waTitle: 'Aviso enviado por WhatsApp ✓✓',
      waSub: 'Incluye saldo en $/Bs. y tus datos bancarios',
      cajaKicker: 'Recuperado esta semana',
      cajaStart: 105.0,
      cajaEnd: 145.0,
      cajaDelta: '+$40.00 ▲',
      cajaSub: 'Cobra a tiempo sin discusiones',
      headlineTop: 'Cobra sin pena.',
      headlineAccent: 'En 1 toque por WhatsApp.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · Desde tu celular',
      url: 'PulsoPOS.web.app',
    },
  },
  {
    id: 'ad-ref-duplicada',
    number: 4,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Beneficio Visual (12s)',
    title: 'Bloquea capturas repetidas',
    context: 'Detector instantáneo de referencias duplicadas de Pago Móvil para evitar estafas.',
    cover_title: 'ANTI CAPTURAS REPETIDAS',
    hook: 'Protege tu negocio: Pulso detecta y bloquea capturas de Pago Móvil repetidas al segundo.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: '¿Te han mandado la misma captura de Pago Móvil dos veces? 🛡️\nPulso-POS verifica cada referencia y bloquea duplicados al instante.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#PagoMovil', '#SeguridadComercial', '#NegociosVenezuela', '#BodegasVenezuela'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Escudo Anti-Estafa',
      modulePill: 'Pago Móvil',
      rows: [
        { title: 'Ref #492018 · Banesco', meta: 'Alerta: ya registrada ayer', amount: '$35.00', action: 'Verificar', focus: true },
        { title: 'Ref #501822 · BDV', meta: 'Verificada en caja hoy', amount: '$12.00', action: 'OK', focus: false },
        { title: 'Ref #501904 · Mercantil', meta: 'Verificada en caja hoy', amount: '$18.50', action: 'OK', focus: false },
      ],
      sheetTitle: 'Detector de Referencia',
      sheetTag: '⚠ Duplicada',
      usdPrefix: '$',
      usdTarget: 35,
      usdDecimals: 2,
      bsRate: 63.38,
      m1Label: 'Referencia',
      m1Val: '#492018',
      m2Label: 'Estado',
      m2Val: 'Bloqueada al instante',
      confirmBtn: 'Bloquear Captura Repetida',
      waTitle: 'Intento duplicado frenado',
      waSub: 'Ref #492018 ya usada el día anterior',
      cajaKicker: 'Caja Protegida · Hoy',
      cajaStart: 285.0,
      cajaEnd: 320.0,
      cajaDelta: '100% Seguro',
      cajaSub: 'Ningún pago falso entra a tu caja',
      headlineTop: 'Adiós capturas falsas.',
      headlineAccent: 'Tu caja siempre blindada.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · Desde tu celular',
      url: 'PulsoPOS.web.app',
    },
  },
  {
    id: 'ad-caja-real-hoy',
    number: 5,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Beneficio Visual (12s)',
    title: 'Tu caja real en 1 segundo',
    context: 'Cierre de caja por turno separando efectivo, Pago Móvil y gastos al cerrar el día.',
    cover_title: 'TU CAJA REAL HOY',
    hook: 'Cierra tu día sabiendo exactamente cuánto entró en efectivo, Pago Móvil y gastos.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: 'Vender todo el día y no saber cuánto ganaste se acabó 📊\nPulso-POS separa efectivo, Pago Móvil y gastos para cuadrar tu cierre en segundos.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#CierreDeCaja', '#NegociosVenezuela', '#PuntoDeVenta', '#EmprendedoresVE'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Cierre de Turno',
      modulePill: 'Caja en vivo',
      rows: [
        { title: 'Pago Móvil Cobrado', meta: '24 referencias verificadas', amount: '$186.00', action: 'Cuadrar', focus: true },
        { title: 'Efectivo en Caja', meta: 'Ventas + abonos del día', amount: '$162.00', action: 'OK', focus: false },
        { title: 'Gastos del Turno', meta: 'Flete + reposición rápida', amount: '-$28.00', action: 'Anotado', focus: false },
      ],
      sheetTitle: 'Resumen de Cierre',
      sheetTag: '✓ Cuadrado',
      usdPrefix: '$',
      usdTarget: 320,
      usdDecimals: 2,
      bsRate: 63.38,
      m1Label: 'Efectivo + PM',
      m1Val: '$348.00',
      m2Label: 'Gastos hoy',
      m2Val: '-$28.00',
      confirmBtn: 'Cerrar Turno Cuadrado',
      waTitle: 'Reporte de cierre guardado',
      waSub: 'Balance neto real sin descuadres',
      cajaKicker: 'Balance Neto · Hoy',
      cajaStart: 270.0,
      cajaEnd: 320.0,
      cajaDelta: '+$50.00 ▲',
      cajaSub: 'Efectivo · Pago Móvil · Gastos al día',
      headlineTop: 'Cierra tu caja.',
      headlineAccent: 'Sin un bolívar perdido.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · Desde tu celular',
      url: 'PulsoPOS.web.app',
    },
  },
  {
    id: 'ad-stock-por-reponer',
    number: 6,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Beneficio Visual (12s)',
    title: 'Aviso antes de quedarte sin stock',
    context: 'Checklist automático Por Reponer y pedido a proveedores por WhatsApp.',
    cover_title: 'STOCK BAJO CONTROL',
    hook: 'No pierdas ventas por quedarte sin mercancía: Pulso activa tu lista Por Reponer solo.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: 'No te enteres que se acabó un producto cuando ya te lo piden 📦\nPulso-POS activa el checklist Por Reponer automático cuando baja tu inventario.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#Inventario', '#BodegasVenezuela', '#NegociosVenezuela', '#PuntoDeVenta'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Inventario Inteligente',
      modulePill: 'Por Reponer',
      rows: [
        { title: 'Aceite Vegetal 1L', meta: 'Quedan solo 2 unidades', amount: '2 und', action: '+ Reponer', focus: true },
        { title: 'Harina de Maíz 1Kg', meta: 'Quedan 4 unidades', amount: '4 und', action: 'Bajo', focus: false },
        { title: 'Café Molido 500g', meta: 'Stock saludable', amount: '28 und', action: 'OK', focus: false },
      ],
      sheetTitle: 'Reponer Inventario',
      sheetTag: 'Alerta < 5 und',
      usdPrefix: '+',
      usdTarget: 24,
      usdDecimals: 0,
      usdSuffix: ' und',
      bsLabelOverride: 'Pedido listo para proveedor WA',
      m1Label: 'Producto',
      m1Val: 'Aceite 1L',
      m2Label: 'Egreso caja',
      m2Val: 'Automático',
      confirmBtn: 'Sumar +24 al Inventario',
      waTitle: 'Pedido enviado al proveedor',
      waSub: 'Stock repuesto + egreso registrado solo',
      cajaKicker: 'Productos con Stock OK',
      cajaStart: 216,
      cajaEnd: 240,
      cajaPrefix: '',
      cajaSuffix: ' ítems',
      cajaDecimals: 0,
      cajaDelta: '+24 und ▲',
      cajaSub: 'Nunca pierdes una venta por falta de stock',
      headlineTop: 'Stock inteligente.',
      headlineAccent: 'Siempre listo para vender.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · Desde tu celular',
      url: 'PulsoPOS.web.app',
    },
  },
  {
    id: 'ad-ticket-sin-impresora',
    number: 7,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Oferta Directa',
    title: 'Recibos pro sin impresora térmica',
    context: 'Ticket digital con el nombre de tu negocio en $/Bs enviado por WhatsApp en 1 toque.',
    cover_title: 'TICKET POR WHATSAPP',
    hook: 'Entrega recibos profesionales por WhatsApp sin gastar en impresora térmica ni papel.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: 'Sin impresora térmica y sin papel: manda el ticket digital por WhatsApp en 1 toque 🧾📲\nCon el nombre de tu negocio, detalle de compra y tasa BCV exacta.\nPrueba 7 días gratis en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#TicketDigital', '#WhatsAppBusiness', '#NegociosVenezuela', '#PuntoDeVenta'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Recibo Digital',
      modulePill: 'Sin impresora',
      rows: [
        { title: 'Ticket #0418 · Contado', meta: '3 productos · Listo para enviar', amount: '$19.50', action: 'Enviar WA', focus: true },
        { title: 'Ticket #0417 · Pago Móvil', meta: 'Enviado hace 4 min', amount: '$12.00', action: 'Enviado', focus: false },
        { title: 'Ticket #0416 · Fiado', meta: 'Saldo firmado por WA', amount: '$28.00', action: 'Enviado', focus: false },
      ],
      sheetTitle: 'Ticket Digital #0418',
      sheetTag: '✓ Listo WA',
      usdPrefix: '$',
      usdTarget: 19.5,
      usdDecimals: 2,
      bsRate: 63.38,
      m1Label: 'Tu negocio',
      m1Val: 'Bodega El Pulso',
      m2Label: 'Costo papel',
      m2Val: '$0.00',
      confirmBtn: 'Compartir Ticket por WA',
      waTitle: 'Recibo digital enviado ✓✓',
      waSub: 'Tu cliente recibe detalle en $ y Bs.',
      cajaKicker: 'Tickets Digitales · Hoy',
      cajaStart: 47,
      cajaEnd: 48,
      cajaPrefix: '',
      cajaSuffix: ' recibos',
      cajaDecimals: 0,
      cajaDelta: '$0 en papel',
      cajaSub: 'Imagen profesional desde tu celular',
      headlineTop: 'Sin impresora.',
      headlineAccent: 'Recibos pro por WhatsApp.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · Desde tu celular',
      url: 'PulsoPOS.web.app',
    },
  },
  {
    id: 'ad-prueba-7-dias',
    number: 8,
    series: 'pulso_ad',
    schedule_slot: '14:00',
    pillar: 'pulso_ad',
    module: 'Oferta Directa',
    title: '7 días gratis · Tu bodega bajo control',
    context: 'Recorrido express de Pulso-POS: fiados, Tasa BCV, WhatsApp y Caja con 7 días gratis.',
    cover_title: '7 DÍAS GRATIS',
    hook: 'Tu bodega o comercio organizado en 1 app: fiados, BCV, inventario y caja 7 días gratis.',
    cta: 'Prueba 7 días gratis en PulsoPOS.web.app',
    caption_tiktok: 'Todo tu negocio en el bolsillo: fiados, Tasa BCV, inventario y WhatsApp 🚀\nPruébalo 7 días gratis sin tarjeta en PulsoPOS.web.app.',
    hashtags: ['#PulsoPOS', '#AppParaNegocios', '#NegociosVenezuela', '#BodegasVenezuela', '#PuntoDeVenta'],
    ad_spec: {
      eyebrow: 'Pulso-POS · Todo en tu celular',
      modulePill: '7 días gratis',
      rows: [
        { title: 'Fiados y Abonos', meta: 'Tasa BCV + Pago Móvil', amount: '$216.50', action: 'Abrir', focus: true },
        { title: 'Cobranza WhatsApp', meta: 'Avisos automáticos 1-Tap', amount: 'Activo', action: 'OK', focus: false },
        { title: 'Inventario + Pulso Caja', meta: 'Stock y cierre en vivo', amount: 'Al día', action: 'OK', focus: false },
      ],
      sheetTitle: 'Pulso-POS Completo',
      sheetTag: 'Sin tarjeta',
      usdPrefix: '',
      usdTarget: 7,
      usdDecimals: 0,
      usdSuffix: ' días gratis',
      bsLabelOverride: 'Fiados · BCV · Inventario · Caja',
      m1Label: 'Instalación',
      m1Val: 'Directo en web',
      m2Label: 'Soporte',
      m2Val: 'Venezuela / LatAm',
      confirmBtn: 'Activar 7 Días Gratis',
      waTitle: 'Negocio listo en 2 minutos',
      waSub: 'Sin tarjetas ni compromisos',
      cajaKicker: 'Control Total · Hoy',
      cajaStart: 0,
      cajaEnd: 100,
      cajaPrefix: '',
      cajaSuffix: '%',
      cajaDecimals: 0,
      cajaDelta: '7 días gratis',
      cajaSub: 'Empieza hoy desde tu teléfono',
      headlineTop: 'Tu negocio.',
      headlineAccent: 'Al 100% con Pulso.',
      ctaButton: '7 días gratis',
      ctaSub: 'Sin tarjeta · PulsoPOS.web.app',
      url: 'PulsoPOS.web.app',
    },
  },
];

export const SITCOM_EPISODES = [
  {
    id: 'sitcom-ep01-ieee754',
    number: 1,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Bugs Clásicos',
    title: '0.1 + 0.2 = 0.30000000000000004',
    context: 'El Dev cree que su calculadora le roba y Gemini le explica IEEE 754 y por qué los seniors guardan dinero en centavos.',
    cover_title: '0.1 + 0.2 EN JS',
    hook: 'Gemini… ¿por qué mi calculadora me está robando?',
    cta: '¿Qué otro bug quieres en el Ep 02? Comenta 👇',
    caption_tiktok: 'Cuando descubres por qué 0.1 + 0.2 no es 0.3 en JavaScript 💀\nGemini explica IEEE 754 y por qué los seniors guardan dinero en centavos.\n¿Qué bug quieres ver en el Ep 02? Te leo 👇',
    hashtags: ['#Programacion', '#GeminiAI', '#JavaScript', '#DevHumor', '#TechTikTok'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 01',
      screens: [
        {
          id: 'code-1',
          title: 'calculadora.js',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span><span class="kw">const</span> precioA = <span class="num">0.1</span>;</span></div>
            <div class="code-line"><span class="code-ln">2</span><span><span class="kw">const</span> precioB = <span class="num">0.2</span>;</span></div>
            <div class="code-line"><span class="code-ln">3</span><span></span></div>
            <div class="code-line"><span class="code-ln">4</span><span><span class="fn">console.log</span>(precioA + precioB);</span></div>
          `,
        },
        {
          id: 'console-1',
          title: 'JavaScript Console',
          html: `
            <div class="console-big">&gt; <span class="num">0.1</span> + <span class="num">0.2</span></div>
            <div class="alert-box error">0.30000000000000004</div>
            <div class="console-sub">¿De dónde salió ese 4?</div>
          `,
        },
        {
          id: 'binary-1',
          title: 'IEEE 754 · Binario (64 bits)',
          html: `
            <div class="console-sub">0.1 en base 2 =</div>
            <div class="alert-box info">0.000110011001100110011… ∞</div>
            <div class="console-sub">No termina nunca. Igual que 1 ÷ 3.</div>
          `,
        },
        {
          id: 'false-1',
          title: 'JavaScript Console',
          html: `
            <div class="console-big">0.1 + 0.2 === 0.3</div>
            <div class="alert-box error">→ false ❌</div>
          `,
        },
        {
          id: 'senior-1',
          title: 'Solución de Senior · Enteros',
          html: `
            <div class="console-sub">✓ Guardar dinero en centavos:</div>
            <div class="alert-box success">10 + 20 === 30 → true ✓</div>
            <div class="console-sub">Cero decimales raros. Exacto en binario.</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'code-1', emotion: 'confused', text: 'Gemini… ¿por qué mi calculadora me está robando?', speech: 'Yéminai, ¿por qué mi calculadora me está robando?', duration: 3.1 },
        { speaker: 'gemini', camera: 'gemini', screen: 'code-1', emotion: 'neutral', text: 'Tranquilo. Solo es matemática de computadora.', speech: 'Tranquilo. Solo es matemática de computadora.', duration: 3.0 },
        { speaker: 'dev', camera: 'screen', screen: 'console-1', emotion: 'neutral', text: 'Puse 0.1 + 0.2.', speech: 'Puse cero punto uno más cero punto dos.', duration: 2.6 },
        { speaker: 'gemini', camera: 'gemini', screen: 'console-1', emotion: 'smug', text: 'Y te dio 0.3… con sorpresa.', speech: 'Y te dio cero punto tres... con sorpresa.', duration: 2.7 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'console-1', emotion: 'shocked', text: '¡Me dio 0.30000000000000004! ¿Está rota JavaScript?', speech: '¡Me dio cero punto tres y un cuatro al final! ¿Está rota JavaScript?', duration: 4.0 },
        { speaker: 'gemini', camera: 'gemini', screen: 'binary-1', emotion: 'neutral', text: 'No. Es culpa del estándar IEEE 754.', speech: 'No. Es culpa del estándar I E E E setecientos cincuenta y cuatro.', duration: 3.6 },
        { speaker: 'dev', camera: 'dev', screen: 'binary-1', emotion: 'confused', text: '¿Me lo traduces a idioma humano?', speech: '¿Me lo traduces a idioma humano?', duration: 2.3 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'binary-1', emotion: 'neutral', text: 'Tú cuentas en base 10. Yo solo tengo ceros y unos.', speech: 'Tú cuentas en base diez. Yo solo tengo ceros y unos.', duration: 3.5 },
        { speaker: 'gemini', camera: 'screen', screen: 'binary-1', emotion: 'neutral', text: 'En binario, 0.1 es infinito. Como 1 ÷ 3 = 0.3333…', speech: 'En binario, cero punto uno es infinito. Como dividir uno entre tres.', duration: 4.2 },
        { speaker: 'dev', camera: 'dev', screen: 'false-1', emotion: 'confused', text: '¿Y entonces 0.1 + 0.2 === 0.3?', speech: '¿Y entonces cero punto uno más cero punto dos es igual a cero punto tres?', duration: 3.8 },
        { speaker: 'gemini', camera: 'gemini', screen: 'false-1', emotion: 'smug', text: 'Falso.', speech: 'Falso.', duration: 1.4 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'false-1', emotion: 'shocked', text: '¿Así de fácil se rompe un banco?', speech: '¿Así de fácil se rompe un banco?', duration: 2.4 },
        { speaker: 'gemini', camera: 'screen', screen: 'senior-1', emotion: 'happy', text: 'Por eso los seniors guardan el dinero en enteros.', speech: 'Por eso los seniors guardan el dinero en enteros, en centavos.', duration: 3.6 },
        { speaker: 'dev', camera: 'wide', screen: 'senior-1', emotion: 'neutral', text: 'Gracias, Gemini. Me salvaste producción.', speech: 'Gracias, Yéminai. Me salvaste producción.', duration: 2.8 },
        { speaker: 'gemini', camera: 'gemini', screen: 'senior-1', emotion: 'happy', text: 'De nada. Me debes $0.00000000000000004.', speech: 'De nada. Me debes cero punto cero cero cero cuatro dólares para mi café.', duration: 4.2 },
      ],
    },
  },
  {
    id: 'sitcom-ep02-funciona-en-mi-pc',
    number: 2,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Bugs Clásicos',
    title: 'En mi máquina sí funciona',
    context: 'Todo corre perfecto en local pero explota en producción; Gemini destapa el .env y el localhost hardcodeado.',
    cover_title: 'EN MI PC SÍ CORRE',
    hook: 'Gemini… en mi laptop corre como Ferrari, pero en producción explotó.',
    cta: '¿Te ha pasado con el .env? Comenta 👇',
    caption_tiktok: '"En mi máquina sí funciona" — el clásico que nunca falla en producción 💀\nGemini destapa en 5 segundos por qué tronó el servidor.\n¿Qué bug quieres ver en el Ep 03? Te leo 👇',
    hashtags: ['#Programacion', '#GeminiAI', '#DevOps', '#DevHumor', '#TechTikTok'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 02',
      screens: [
        {
          id: 'local-ok',
          title: 'localhost:3000',
          html: `
            <div class="console-big">GET /api/ventas</div>
            <div class="alert-box success">200 OK · 12ms ✓</div>
            <div class="console-sub">En mi laptop: una joya.</div>
          `,
        },
        {
          id: 'prod-boom',
          title: 'production.server.log',
          html: `
            <div class="console-big">POST /api/ventas</div>
            <div class="alert-box error">500 Internal Server Error</div>
            <div class="console-sub">TypeError: API_KEY is undefined</div>
          `,
        },
        {
          id: 'gitignore',
          title: '.gitignore',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span>node_modules/</span></div>
            <div class="code-line"><span class="code-ln">2</span><span><span class="num">.env</span>  <span class="str">// secreto ultra oculto</span></span></div>
            <div class="code-line"><span class="code-ln">3</span><span><span class="fn">fetch</span>(<span class="str">"http://localhost:3000"</span>)</span></div>
          `,
        },
        {
          id: 'env-fix',
          title: 'production · Deploy',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span><span class="kw">API_KEY</span>=<span class="str">"cargada ✓"</span></span></div>
            <div class="code-line"><span class="code-ln">2</span><span><span class="kw">API_URL</span>=<span class="str">"https://api.prod.app"</span></span></div>
            <div class="alert-box success">200 OK · Producción viva ✓</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'local-ok', emotion: 'neutral', text: 'Gemini… en mi laptop la app vuela. Doce milisegundos.', speech: 'Yéminai, en mi laptop la app vuela. Doce milisegundos.', duration: 3.6 },
        { speaker: 'gemini', camera: 'gemini', screen: 'local-ok', emotion: 'smug', text: 'Espectacular. ¿Y en producción cómo va?', speech: 'Espectacular. ¿Y en producción cómo va?', duration: 2.8 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'prod-boom', emotion: 'shocked', text: '¡Explotó todo! Error 500. ¡Pero si yo no toqué nada!', speech: '¡Explotó todo! Error quinientos. ¡Pero si yo no toqué nada!', duration: 3.8 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'prod-boom', emotion: 'smug', text: 'Qué buena excusa. ¿Entonces le enviamos tu laptop al cliente por delivery?', speech: 'Qué buena excusa. ¿Entonces le enviamos tu laptop al cliente por delivery?', duration: 4.2 },
        { speaker: 'dev', camera: 'dev', screen: 'prod-boom', emotion: 'confused', text: 'No te burles, mira: en mi PC funciona perfecto.', speech: 'No te burles, mira: en mi PC funciona perfecto.', duration: 3.1 },
        { speaker: 'gemini', camera: 'screen', screen: 'prod-boom', emotion: 'neutral', text: 'A ver… línea 1 del log: API_KEY is undefined.', speech: 'A ver... línea uno del log: API KEY es undefined.', duration: 3.5 },
        { speaker: 'dev', camera: 'dev', screen: 'gitignore', emotion: 'confused', text: '¡Imposible! Yo la guardé en mi archivo .env.', speech: '¡Imposible! Yo la guardé en mi archivo punto env.', duration: 3.2 },
        { speaker: 'gemini', camera: 'gemini', screen: 'gitignore', emotion: 'smug', text: 'Claro. El mismo .env que pusiste en .gitignore… y nunca subiste al servidor.', speech: 'Claro. El mismo punto env que pusiste en git ignore... y nunca subiste al servidor.', duration: 4.6 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'gitignore', emotion: 'shocked', text: 'Bueno… eso se arregla rápido. Ya la cargo.', speech: 'Bueno... eso se arregla rápido. Ya la cargo.', duration: 2.8 },
        { speaker: 'gemini', camera: 'screen', screen: 'gitignore', emotion: 'smug', text: 'Espera. En la línea 3 llamaste a "http://localhost:3000" en producción.', speech: 'Espera. En la línea tres llamaste a localhost tres mil en producción.', duration: 4.4 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'gitignore', emotion: 'shocked', text: '¡¿Cómo?! ¡Eso era solo para probar ayer!', speech: '¡¿Cómo?! ¡Eso era solo para probar ayer!', duration: 2.8 },
        { speaker: 'gemini', camera: 'screen', screen: 'env-fix', emotion: 'happy', text: 'Listo. Variables cargadas, URL real y producción viva.', speech: 'Listo. Variables cargadas, URL real y producción viva.', duration: 3.6 },
        { speaker: 'dev', camera: 'wide', screen: 'env-fix', emotion: 'neutral', text: 'Uff, gracias Gemini. Casi pierdo el cliente.', speech: 'Uff, gracias Yéminai. Casi pierdo el cliente.', duration: 2.9 },
        { speaker: 'gemini', camera: 'gemini', screen: 'env-fix', emotion: 'happy', text: 'De nada. Igual ve empacando tu laptop… por si acaso.', speech: 'De nada. Igual ve empacando tu laptop... por si acaso.', duration: 3.6 },
      ],
    },
  },
  {
    id: 'sitcom-ep03-null-undefined-nan',
    number: 3,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Bugs Clásicos',
    title: 'typeof NaN === "number"',
    context: 'El Dev prueba locuras de JavaScript en vivo y Gemini intenta defenderlo hasta que se rinde.',
    cover_title: 'JAVASCRIPT SIN LÓGICA',
    hook: 'Gemini… JavaScript acaba de decirme que "No es un Número" SÍ es un número.',
    cta: '¿Cuál es el bug más loco de JS? Comenta 👇',
    caption_tiktok: 'Cuando JavaScript te dice que "Not a Number" es tipo number 💀\nY espera a ver qué pasa con "5" + 3 vs "5" - 3.\n¿Qué bug quieres en el próximo episodio? 👇',
    hashtags: ['#Programacion', '#JavaScript', '#GeminiAI', '#DevHumor', '#TechTikTok'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 03',
      screens: [
        {
          id: 'nan-1',
          title: 'JavaScript Console',
          html: `
            <div class="console-big">&gt; <span class="kw">typeof</span> <span class="num">NaN</span></div>
            <div class="alert-box error">"number" 🤔</div>
            <div class="console-sub">NaN = Not a Number</div>
          `,
        },
        {
          id: 'nan-2',
          title: 'JavaScript Console',
          html: `
            <div class="console-big"><span class="num">NaN</span> === <span class="num">NaN</span></div>
            <div class="alert-box error">→ false 💀</div>
            <div class="console-sub">Ni él mismo se reconoce.</div>
          `,
        },
        {
          id: 'str-math',
          title: 'JavaScript Console',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span><span class="str">"5"</span> + <span class="num">3</span>  →  <span class="str">"53"</span></span></div>
            <div class="code-line"><span class="code-ln">2</span><span><span class="str">"5"</span> - <span class="num">3</span>  →  <span class="num">2</span></span></div>
            <div class="console-sub">Suma pega texto. Resta hace matemáticas.</div>
          `,
        },
        {
          id: 'fix-ts',
          title: 'Solución · Number.isNaN',
          html: `
            <div class="alert-box success">Number.isNaN(valor) → true ✓</div>
            <div class="console-sub">Y usa TypeScript antes de perder la cordura.</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'nan-1', emotion: 'confused', text: 'Gemini… necesito que llames a la policía de las matemáticas.', speech: 'Yéminai, necesito que llames a la policía de las matemáticas.', duration: 3.4 },
        { speaker: 'gemini', camera: 'gemini', screen: 'nan-1', emotion: 'neutral', text: '¿Ahora qué hiciste? ¿Otro loop infinito?', speech: '¿Ahora qué hiciste? ¿Otro loop infinito?', duration: 2.8 },
        { speaker: 'dev', camera: 'screen', screen: 'nan-1', emotion: 'shocked', text: 'Pregunté el tipo de NaN… "Not a Number"… ¡y me dijo "number"!', speech: 'Pregunté el tipo de NaN, que significa No es un Número... ¡y me respondió number!', duration: 4.5 },
        { speaker: 'gemini', camera: 'gemini', screen: 'nan-1', emotion: 'smug', text: 'Técnicamente, NaN es un valor numérico especial que representa un número inválido.', speech: 'Técnicamente, NaN es un valor numérico especial que representa un número inválido.', duration: 4.4 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'nan-2', emotion: 'shocked', text: '¡Espera! Puse NaN igual igual igual NaN… ¡y me dio FALSO!', speech: '¡Espera! Puse NaN igual a NaN... ¡y me dio falso!', duration: 3.8 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'nan-2', emotion: 'smug', text: 'Bueno… dos errores distintos no tienen por qué ser iguales. Tiene sentido.', speech: 'Bueno... dos errores distintos no tienen por qué ser iguales. Tiene algo de sentido.', duration: 4.2 },
        { speaker: 'dev', camera: 'screen', screen: 'str-math', emotion: 'confused', text: 'Ah, ¿sí? Defiéndeme esto: texto "5" más 3 da "53".', speech: 'Ah, ¿sí? Entonces defiéndeme esto: texto cinco más tres da cincuenta y tres.', duration: 4.2 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'str-math', emotion: 'shocked', text: '¡Pero texto "5" MENOS 3 da 2! ¿Quién programó esto, un mago?', speech: '¡Pero texto cinco menos tres da dos! ¿Quién programó esto, un mago?', duration: 4.1 },
        { speaker: 'gemini', camera: 'gemini', screen: 'str-math', emotion: 'neutral', text: 'Se creó en diez días en 1995… dale un respiro.', speech: 'JavaScript se creó en diez días en mil novecientos noventa y cinco... dale un respiro.', duration: 4.4 },
        { speaker: 'dev', camera: 'dev', screen: 'fix-ts', emotion: 'confused', text: 'Entonces, ¿cómo valido si algo es NaN sin volverme loco?', speech: 'Entonces, ¿cómo valido si algo es NaN sin volverme loco?', duration: 3.4 },
        { speaker: 'gemini', camera: 'screen', screen: 'fix-ts', emotion: 'happy', text: 'Usa Number.isNaN… y por salud mental, pásate a TypeScript.', speech: 'Usa Number punto isNaN... y por salud mental, pásate a TypeScript.', duration: 4.0 },
        { speaker: 'dev', camera: 'wide', screen: 'fix-ts', emotion: 'neutral', text: 'Trato hecho. Hoy mismo migro el proyecto.', speech: 'Trato hecho. Hoy mismo migro el proyecto.', duration: 2.8 },
        { speaker: 'gemini', camera: 'gemini', screen: 'fix-ts', emotion: 'happy', text: 'Claro… como la vez que dijiste que ibas a escribir tests.', speech: 'Claro... igual que cuando dijiste que ibas a escribir tests.', duration: 3.6 },
      ],
    },
  },
  {
    id: 'sitcom-ep04-cache-css',
    number: 4,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Bugs Clásicos',
    title: '2 horas arreglando un botón (era caché)',
    context: 'El Dev reescribe todo el CSS y culpa a Chrome porque el botón no cambia de color; Gemini pulsa Cmd+Shift+R.',
    cover_title: '2 HORAS POR CACHÉ',
    hook: 'Gemini… llevo dos horas peleando con un botón y se niega a ponerse azul.',
    cta: '¿Cuántas horas has perdido por caché? Comenta 👇',
    caption_tiktok: 'Dos horas reescribiendo CSS, borrando node_modules y culpando a Chrome… y era caché 💀\n¿A quién no le ha pasado? Comenta 👇',
    hashtags: ['#Programacion', '#Frontend', '#CSS', '#GeminiAI', '#DevHumor'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 04',
      screens: [
        {
          id: 'css-1',
          title: 'button.css',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span>.btn-pagar {</span></div>
            <div class="code-line"><span class="code-ln">2</span><span>  <span class="kw">background</span>: <span class="fn">#0A84FF</span> <span class="num">!important</span>;</span></div>
            <div class="code-line"><span class="code-ln">3</span><span>}</span></div>
          `,
        },
        {
          id: 'css-2',
          title: 'Terminal · Desesperación',
          html: `
            <div class="alert-box error">rm -rf node_modules</div>
            <div class="console-sub">npm install (intento #4) · Reiniciar Wi-Fi…</div>
          `,
        },
        {
          id: 'cache-1',
          title: 'Chrome DevTools · Network',
          html: `
            <div class="console-big">styles.css</div>
            <div class="alert-box info">200 OK (from disk cache)</div>
            <div class="console-sub">Guardado desde ayer a las 4:00 PM</div>
          `,
        },
        {
          id: 'cache-fix',
          title: 'Hard Refresh',
          html: `
            <div class="console-big">Cmd + Shift + R</div>
            <div class="alert-box success">Botón azul al instante ✓</div>
            <div class="console-sub">Tiempo real del arreglo: 0.2 segundos</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'css-1', emotion: 'confused', text: 'Gemini… creo que mi navegador está poseído.', speech: 'Yéminai, creo que mi navegador está poseído.', duration: 3.0 },
        { speaker: 'gemini', camera: 'gemini', screen: 'css-1', emotion: 'neutral', text: 'A ver, ¿qué le pasa ahora a tu obra maestra?', speech: 'A ver, ¿qué le pasa ahora a tu obra maestra?', duration: 2.8 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'css-1', emotion: 'shocked', text: 'Llevo DOS HORAS cambiando este botón a azul… ¡hasta le puse !important!', speech: 'Llevo dos horas cambiando este botón a azul... ¡hasta le puse important!', duration: 4.1 },
        { speaker: 'gemini', camera: 'gemini', screen: 'css-2', emotion: 'smug', text: '¿Y qué más intentaste? Dime que no borraste node_modules…', speech: '¿Y qué más intentaste? Dime que no borraste node modules...', duration: 3.6 },
        { speaker: 'dev', camera: 'dev', screen: 'css-2', emotion: 'confused', text: 'Borré node_modules, reinstalé React… y reinicié el router de mi casa.', speech: 'Borré node modules, reinstalé React... y reinicié el router de mi casa.', duration: 4.2 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'cache-1', emotion: 'smug', text: 'Qué valiente. Mira la pestaña Network: styles.css dice "from disk cache".', speech: 'Qué valiente. Mira la pestaña Network: tu archivo CSS dice "from disk cache".', duration: 4.6 },
        { speaker: 'dev', camera: 'dev', screen: 'cache-1', emotion: 'confused', text: '¿Caché? ¿De cuándo?', speech: '¿Caché? ¿De cuándo?', duration: 2.0 },
        { speaker: 'gemini', camera: 'screen', screen: 'cache-1', emotion: 'neutral', text: 'Desde ayer a las cuatro de la tarde. Ni siquiera estaba cargando tu archivo nuevo.', speech: 'Desde ayer a las cuatro de la tarde. Ni siquiera estaba leyendo tus cambios.', duration: 4.3 },
        { speaker: 'gemini', camera: 'screen', screen: 'cache-fix', emotion: 'happy', text: 'Pulsa Cmd + Shift + R… y haz magia.', speech: 'Pulsa Command Shift R... y mira la magia.', duration: 3.2 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'cache-fix', emotion: 'shocked', text: '¡Se puso azul en medio segundo! ¡Dos horas de mi vida!', speech: '¡Se puso azul en medio segundo! ¡Dos horas de mi vida!', duration: 3.8 },
        { speaker: 'gemini', camera: 'gemini', screen: 'cache-fix', emotion: 'smug', text: 'Tranquilo. Ah, y también estabas viendo la pestaña de producción, no localhost.', speech: 'Tranquilo. Ah, y además estabas mirando la pestaña de producción, no tu local.', duration: 4.5 },
        { speaker: 'dev', camera: 'wide', screen: 'cache-fix', emotion: 'shocked', text: 'Me voy a dedicar a vender empanadas.', speech: 'Listo, me retiro. Me voy a vender empanadas.', duration: 2.8 },
        { speaker: 'gemini', camera: 'gemini', screen: 'cache-fix', emotion: 'happy', text: 'Guárdame una de queso… sin caché.', speech: 'Guárdame una de queso... pero sin caché.', duration: 2.9 },
      ],
    },
  },
  {
    id: 'sitcom-ep05-deploy-viernes',
    number: 5,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Producción & DevOps',
    title: 'Deploy el viernes a las 5:59 PM',
    context: '"Es solo un cambio de una línea" — Gemini activa las alarmas mientras cae producción entera.',
    cover_title: 'DEPLOY EL VIERNES',
    hook: 'Gemini… son las 5:59 del viernes. ¿Hago este deploy rapidito?',
    cta: '¿Alguna vez hiciste deploy un viernes? Confiesa 👇',
    caption_tiktok: 'Las últimas palabras más peligrosas de la programación: "es solo un cambio de una línea el viernes a las 5:59 PM" 💀🚨\n¿Te ha pasado? 👇',
    hashtags: ['#Programacion', '#DevOps', '#Deploy', '#GeminiAI', '#DevHumor'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 05',
      screens: [
        {
          id: 'fri-1',
          title: 'git diff · Viernes 5:59 PM',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span><span class="kw">-</span> title: <span class="str">"Bienvenidos"</span></span></div>
            <div class="code-line"><span class="code-ln">2</span><span><span class="kw">+</span> title: <span class="str">"¡Bienvenidos!"</span></span></div>
            <div class="console-sub">“Es solo un signo de exclamación…”</div>
          `,
        },
        {
          id: 'fri-boom',
          title: 'ALERTA · Producción',
          html: `
            <div class="alert-box error">502 BAD GATEWAY 🚨</div>
            <div class="console-sub">Slack: 47 mensajes · Jefe llamando 📞</div>
          `,
        },
        {
          id: 'fri-cause',
          title: 'Build Log',
          html: `
            <div class="alert-box info">npm update corrió solo en el pipeline</div>
            <div class="console-sub">Rompió 14 dependencias en 3 segundos.</div>
          `,
        },
        {
          id: 'fri-revert',
          title: 'Rescate · Rollback',
          html: `
            <div class="alert-box success">git revert HEAD → 200 OK ✓</div>
            <div class="console-sub">Regla #1: No se hace deploy los viernes.</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'fri-1', emotion: 'neutral', text: 'Gemini… son las 5:59 del viernes. Voy a subir un cambio chiquito.', speech: 'Yéminai, son las cinco y cincuenta y nueve del viernes. Voy a subir un cambio chiquito.', duration: 4.3 },
        { speaker: 'gemini', camera: 'gemini', screen: 'fri-1', emotion: 'smug', text: 'Detente. Suelta el teclado y aléjate despacio de la computadora.', speech: 'Detente. Suelta el teclado y aléjate despacio de la computadora.', duration: 3.9 },
        { speaker: 'dev', camera: 'dev', screen: 'fri-1', emotion: 'confused', text: '¡Exagerado! Solo agregué un signo de exclamación al título. ¿Qué puede pasar?', speech: '¡Exagerado! Solo agregué un signo de exclamación al título. ¿Qué puede pasar?', duration: 4.2 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'fri-1', emotion: 'neutral', text: 'Dijo todo programador antes de arruinar su fin de semana.', speech: 'Eso dijo todo programador antes de arruinar su fin de semana.', duration: 3.6 },
        { speaker: 'dev', camera: 'dev', screen: 'fri-1', emotion: 'neutral', text: 'Confía en mí. Enter… ¡y listo!', speech: 'Confía en mí. Enter... ¡y listo!', duration: 2.6 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'fri-boom', emotion: 'shocked', text: '¡502 Bad Gateway! ¡47 mensajes en Slack y me está llamando el jefe!', speech: '¡Quinientos dos Bad Gateway! ¡Cuarenta y siete mensajes en Slack y me está llamando el jefe!', duration: 4.6 },
        { speaker: 'gemini', camera: 'gemini', screen: 'fri-boom', emotion: 'smug', text: 'Qué hermoso inicio de fin de semana. ¿Te pido una pizza para la madrugada?', speech: 'Qué hermoso inicio de fin de semana. ¿Te pido una pizza para la madrugada?', duration: 4.1 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'fri-cause', emotion: 'shocked', text: '¡Pero si solo cambié un texto! ¿Por qué se cayó todo?', speech: '¡Pero si solo cambié un texto! ¿Por qué se cayó todo?', duration: 3.4 },
        { speaker: 'gemini', camera: 'screen', screen: 'fri-cause', emotion: 'neutral', text: 'Tu build actualizó una librería sin versión fija y rompió catorce módulos.', speech: 'Tu pipeline actualizó una librería sin versión fija y rompió catorce módulos.', duration: 4.3 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'fri-revert', emotion: 'shocked', text: '¡Sálvame! ¡Ya me están mirando feo!', speech: '¡Sálvame! ¡El jefe sigue llamando!', duration: 2.7 },
        { speaker: 'gemini', camera: 'screen', screen: 'fri-revert', emotion: 'happy', text: 'Rollback al commit anterior ejecutado. Producción arriba otra vez.', speech: 'Rollback al commit anterior ejecutado. Producción está viva otra vez.', duration: 4.0 },
        { speaker: 'dev', camera: 'wide', screen: 'fri-revert', emotion: 'neutral', text: 'Te juro que nunca más hago deploy un viernes.', speech: 'Te juro que nunca más hago deploy un viernes.', duration: 3.0 },
        { speaker: 'gemini', camera: 'gemini', screen: 'fri-revert', emotion: 'happy', text: 'Nos vemos el próximo viernes a las 5:58.', speech: 'Ajá... nos vemos el próximo viernes a las cinco y cincuenta y ocho.', duration: 3.8 },
      ],
    },
  },
  {
    id: 'sitcom-ep06-git-force-push',
    number: 6,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Producción & DevOps',
    title: 'git push --force en main',
    context: 'El Dev borra 2 semanas de commits del equipo usando --force y Gemini lo salva con git reflog.',
    cover_title: 'FORCE PUSH EN MAIN',
    hook: 'Gemini… creo que acabo de borrar dos semanas de trabajo del equipo.',
    cta: '¿Conocías git reflog? Comenta 👇',
    caption_tiktok: 'Cuando usas git push --force en main porque "sonaba más rápido" 💀\nPor suerte existe git reflog.\n¿Te ha salvado la vida? Comenta 👇',
    hashtags: ['#Programacion', '#Git', '#GitHub', '#GeminiAI', '#DevHumor'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 06',
      screens: [
        {
          id: 'git-1',
          title: 'Terminal · zsh',
          html: `
            <div class="console-big">git push --force origin main</div>
            <div class="alert-box error">42 commits sobrescritos 💀</div>
          `,
        },
        {
          id: 'git-2',
          title: 'LinkedIn · Perfil',
          html: `
            <div class="console-big">Estado: Open to Work</div>
            <div class="console-sub">Actualizando currículum en tiempo récord…</div>
          `,
        },
        {
          id: 'git-reflog',
          title: 'Comando Salvavidas',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span><span class="fn">git reflog</span></span></div>
            <div class="code-line"><span class="code-ln">2</span><span><span class="fn">git reset --hard</span> <span class="num">HEAD@{1}</span></span></div>
            <div class="alert-box success">42 commits recuperados ✓</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'git-1', emotion: 'shocked', text: 'Gemini… necesito que me ayudes a actualizar mi currículum hoy mismo.', speech: 'Yéminai, necesito que me ayudes a actualizar mi currículum hoy mismo.', duration: 3.8 },
        { speaker: 'gemini', camera: 'gemini', screen: 'git-1', emotion: 'neutral', text: '¿Por qué? ¿Qué comando peligroso copiaste de internet?', speech: '¿Por qué? ¿Qué comando peligroso copiaste de internet?', duration: 3.3 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'git-1', emotion: 'shocked', text: 'Git no me dejaba subir mi cambio… ¡así que puse git push --force en main!', speech: 'Git no me dejaba subir mi cambio... ¡así que puse git push guion guion force en main!', duration: 4.5 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'git-1', emotion: 'smug', text: 'Felicidades. Acabas de borrar cuarenta y dos commits del equipo.', speech: 'Felicidades. Acabas de borrar cuarenta y dos commits del equipo.', duration: 3.9 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'git-2', emotion: 'shocked', text: '¡Se perdió todo! ¡Voy a poner "Open to Work" en LinkedIn!', speech: '¡Se perdió todo! ¡Voy a activar el letrero verde en LinkedIn!', duration: 3.7 },
        { speaker: 'gemini', camera: 'gemini', screen: 'git-2', emotion: 'neutral', text: 'Respira. En Git casi nada se borra de verdad al instante.', speech: 'Respira. En Git casi nada se borra de verdad al instante.', duration: 3.5 },
        { speaker: 'dev', camera: 'dev', screen: 'git-reflog', emotion: 'confused', text: '¿Cómo? ¿Hay una máquina del tiempo en Git?', speech: '¿Cómo? ¿Hay una máquina del tiempo en Git?', duration: 2.9 },
        { speaker: 'gemini', camera: 'screen', screen: 'git-reflog', emotion: 'happy', text: 'Se llama git reflog. Guarda cada movimiento local aunque hayas hecho force.', speech: 'Se llama git reflog. Guarda cada movimiento aunque hayas hecho force.', duration: 4.2 },
        { speaker: 'gemini', camera: 'screen', screen: 'git-reflog', emotion: 'happy', text: 'Buscas el hash anterior, haces reset… y los cuarenta y dos commits vuelven vivos.', speech: 'Buscas el hash anterior, haces reset... y los cuarenta y dos commits regresan intactos.', duration: 4.5 },
        { speaker: 'dev', camera: 'wide', screen: 'git-reflog', emotion: 'neutral', text: '¡Volvió todo! Nadie en el equipo se dio cuenta.', speech: '¡Volvió todo! Y nadie en el equipo se dio cuenta.', duration: 3.3 },
        { speaker: 'gemini', camera: 'gemini', screen: 'git-reflog', emotion: 'smug', text: 'Nadie… excepto el bot de Slack que ya mandó la notificación a todos.', speech: 'Nadie... excepto el bot de Slack que ya avisó en el canal general.', duration: 4.2 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'git-2', emotion: 'shocked', text: '¡Volvamos al currículum!', speech: '¡Volvamos al currículum!', duration: 2.1 },
      ],
    },
  },
  {
    id: 'sitcom-ep07-zonas-horarias',
    number: 7,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Producción & DevOps',
    title: 'El bug de medianoche y UTC',
    context: 'Las ventas de las 9 PM salen en "mañana" porque el servidor corre en UTC.',
    cover_title: 'VIAJE EN EL TIEMPO UTC',
    hook: 'Gemini… creo que acabo de inventar los viajes en el tiempo con mi base de datos.',
    cta: '¿Has peleado con zonas horarias? Comenta 👇',
    caption_tiktok: 'Cuando vendes a las 9 PM y tu servidor en UTC dice que ya es mañana 💀⏰\nEl enemigo silencioso de todo programador: las zonas horarias.\n¿Te ha pasado? 👇',
    hashtags: ['#Programacion', '#Backend', '#UTC', '#GeminiAI', '#DevHumor'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 07',
      screens: [
        {
          id: 'utc-1',
          title: 'Reporte de Ventas',
          html: `
            <div class="console-big">Hoy · 9:15 PM</div>
            <div class="alert-box error">Fecha guardada: MAÑANA 01:15 AM 🔮</div>
          `,
        },
        {
          id: 'utc-2',
          title: 'Servidor vs. Tu Ciudad',
          html: `
            <div class="code-line"><span class="code-ln">1</span><span>Venezuela: <span class="str">21:15 (UTC-4)</span></span></div>
            <div class="code-line"><span class="code-ln">2</span><span>Servidor:  <span class="num">01:15 (UTC+0)</span></span></div>
          `,
        },
        {
          id: 'utc-fix',
          title: 'Solución Senior',
          html: `
            <div class="alert-box success">Guarda en UTC · Muestra en zona local ✓</div>
            <div class="console-sub">America/Caracas (-04:00) · Cero viajes en el tiempo.</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'utc-1', emotion: 'confused', text: 'Gemini… acabo de vender hoy a las 9 de la noche… y el sistema dice que vendí MAÑANA.', speech: 'Yéminai, acabo de registrar una venta a las nueve de la noche... y el sistema dice que fue mañana.', duration: 4.5 },
        { speaker: 'gemini', camera: 'gemini', screen: 'utc-1', emotion: 'smug', text: 'Increíble. Si ya ves el futuro, dime los números de la lotería.', speech: 'Increíble. Si ya ves el futuro, dime los números de la lotería.', duration: 3.7 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'utc-1', emotion: 'shocked', text: '¡Hablo en serio! ¡Mi cierre de caja hoy sale en cero y mañana ya tiene dinero!', speech: '¡Hablo en serio! ¡Mi cierre de caja hoy sale en cero y mañana ya tiene dinero!', duration: 4.2 },
        { speaker: 'gemini', camera: 'screen', screen: 'utc-2', emotion: 'neutral', text: 'No inventaste una máquina del tiempo. Tu servidor vive en horario UTC.', speech: 'No inventaste una máquina del tiempo. Tu servidor vive en horario U T C.', duration: 4.1 },
        { speaker: 'dev', camera: 'dev', screen: 'utc-2', emotion: 'confused', text: '¿Y eso qué significa en español?', speech: '¿Y eso qué significa en español?', duration: 2.5 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'utc-2', emotion: 'neutral', text: 'Que mientras para ti son las nueve de la noche, para el servidor ya es la una de la madrugada de mañana.', speech: 'Que mientras para ti son las nueve de la noche, para el servidor ya es la una de la madrugada del día siguiente.', duration: 5.0 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'utc-2', emotion: 'shocked', text: '¡¿Por qué el mundo no usa una sola hora y ya?!', speech: '¡¿Por qué el planeta no usa una sola hora y ya?!', duration: 3.2 },
        { speaker: 'gemini', camera: 'screen', screen: 'utc-fix', emotion: 'happy', text: 'Regla de oro: guarda siempre en UTC… pero convierte a zona horaria local al calcular el día.', speech: 'Regla de oro: guarda siempre en U T C, pero convierte a la zona horaria local al mostrar y cerrar el día.', duration: 5.0 },
        { speaker: 'dev', camera: 'wide', screen: 'utc-fix', emotion: 'neutral', text: 'Listo, arreglado. Ya mis ventas son de hoy.', speech: 'Listo, arreglado. Ya mis ventas por fin son de hoy.', duration: 3.2 },
        { speaker: 'gemini', camera: 'gemini', screen: 'utc-fix', emotion: 'happy', text: 'Qué lástima. Yo ya quería viajar al futuro para saltarme el lunes.', speech: 'Qué lástima. Yo ya quería viajar al futuro para saltarme el lunes.', duration: 3.8 },
      ],
    },
  },
  {
    id: 'sitcom-ep08-regex-monstruo',
    number: 8,
    series: 'sitcom_gemini',
    schedule_slot: '19:00',
    pillar: 'sitcom_gemini',
    module: 'Temporada 1 · Producción & DevOps',
    title: 'Escribí un Regex y ya no lo entiendo',
    context: 'Cinco minutos después de escribir un Regex, ni el propio Dev sabe qué valida.',
    cover_title: 'EL HECHIZO REGEX',
    hook: 'Gemini… ¿puedes traducirme este código? Lo escribí yo hace cinco minutos.',
    cta: '¿Tú entiendes tus propios Regex? Comenta 👇',
    caption_tiktok: 'Cuando escribes un Regex a las 2 AM y 5 minutos después parece un conjuro en latín 💀🔮\n¿Quién más le pide a la IA que le explique su propio Regex? 👇',
    hashtags: ['#Programacion', '#Regex', '#GeminiAI', '#DevHumor', '#TechTikTok'],
    sitcom_spec: {
      footer: 'DEV × GEMINI · EP 08',
      screens: [
        {
          id: 'rx-1',
          title: 'validacion.js',
          html: `
            <div class="alert-box info">^(?=.*[a-z])(?=.*\\d)[\\w@.-]{8,}$</div>
            <div class="console-sub">¿Código o conjuro antiguo?</div>
          `,
        },
        {
          id: 'rx-2',
          title: 'Test de Seguridad',
          html: `
            <div class="console-big">validar("   ")</div>
            <div class="alert-box error">→ true 🚨</div>
            <div class="console-sub">Aceptaba 8 espacios como contraseña.</div>
          `,
        },
        {
          id: 'rx-fix',
          title: 'Código Legible',
          html: `
            <div class="alert-box success">Funciones claras + tests ✓</div>
            <div class="console-sub">Tu yo del futuro te lo agradece.</div>
          `,
        },
      ],
      lines: [
        { speaker: 'dev', camera: 'wide', screen: 'rx-1', emotion: 'confused', text: 'Gemini… ayúdame a leer esto. No tengo idea de qué hace.', speech: 'Yéminai, ayúdame a leer esta línea. No tengo idea de qué hace.', duration: 3.6 },
        { speaker: 'gemini', camera: 'gemini', screen: 'rx-1', emotion: 'smug', text: '¿De qué repo antiguo sacaste ese jeroglífico?', speech: '¿De qué repositorio antiguo sacaste ese jeroglífico?', duration: 3.2 },
        { speaker: 'dev', camera: 'dev', screen: 'rx-1', emotion: 'confused', text: 'Lo escribí yo mismo… hace exactamente cinco minutos.', speech: 'Lo escribí yo mismo... hace exactamente cinco minutos.', duration: 3.4 },
        { speaker: 'gemini', camera: 'gemini_high', screen: 'rx-1', emotion: 'smug', text: 'Ah, clásico Regex: solo Dios y tú sabían qué hacía. Ahora solo Dios.', speech: 'Ah, clásico Regex: cuando lo escribiste solo Dios y tú sabían qué hacía. Ahora solo Dios.', duration: 4.8 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'rx-2', emotion: 'shocked', text: '¡Me dio miedo tocarlo! ¿Al menos valida bien las contraseñas?', speech: '¡Me da miedo tocarlo! ¿Al menos valida bien las contraseñas?', duration: 3.6 },
        { speaker: 'gemini', camera: 'screen', screen: 'rx-2', emotion: 'smug', text: 'Acabo de probar con ocho espacios en blanco… y dijo que es una contraseña segura.', speech: 'Acabo de probar metiendo ocho espacios en blanco... y dijo que es una contraseña súper segura.', duration: 4.6 },
        { speaker: 'dev', camera: 'dev_shocked', screen: 'rx-2', emotion: 'shocked', text: '¡¿Ocho espacios?! ¡Bórralo ya!', speech: '¡¿Ocho espacios?! ¡Bórralo ya!', duration: 2.5 },
        { speaker: 'gemini', camera: 'screen', screen: 'rx-fix', emotion: 'happy', text: 'Mejor divide la validación en reglas simples y legibles. Menos ego, menos bugs.', speech: 'Mejor divide la validación en reglas claras y legibles. Menos ego y menos bugs.', duration: 4.3 },
        { speaker: 'dev', camera: 'wide', screen: 'rx-fix', emotion: 'neutral', text: 'Tienes razón. Nunca más escribo Regex sin comentarios.', speech: 'Tienes razón. Nunca más escribo un Regex sin explicarlo.', duration: 3.3 },
        { speaker: 'gemini', camera: 'gemini', screen: 'rx-fix', emotion: 'happy', text: 'Igual aquí estoy cuando vuelvas a invocar un demonio con paréntesis.', speech: 'Igual aquí estoy cuando vuelvas a invocar un demonio con paréntesis y asteriscos.', duration: 4.2 },
      ],
    },
  },
];

export const ALL_SITCOM_EPISODES = [...SITCOM_EPISODES];

export function findSeriesEpisode(id) {
  if (!id) return null;
  return (
    AD_EPISODES.find((e) => e.id === id) ||
    ALL_SITCOM_EPISODES.find((e) => e.id === id) ||
    null
  );
}
