// Catálogo cinético oficial para los videos de las 9:00 AM (Pulso-POS)
// Basado en la skill `pulso-9am-demo-style`:
// - Narrativa cotidiana de bodega/comercio en Venezuela
// - UI interactiva en vivo con cursor, escritura, contadores BCV y animaciones fluidas
// - Cierre obligatorio de 7 días gratis en PulsoPOS.web.app

export function makeMandatoryClosingScene(chapterNum, sectionName, areaPhrase) {
  return {
    type: 'outro',
    chapterLine: `CAP ${String(chapterNum).padStart(2, '0')} · SECCIÓN ${String(sectionName).toUpperCase()}`,
    speech: `Así de simple dominas ${areaPhrase} en Pulso. Tienes 7 días de prueba gratis en PulsoPOS.web.app, después eliges si pagas tu plan para seguir usándolo.`,
    sfx: [{ at: 0.25, file: 'chime.mp3', volume: 0.36 }],
    duration: 9.2,
  };
}

export const KINETIC_EPISODES = {
  // EP 01: Abono parcial + Cobranza en vivo (Demo insignia de 9:00 AM)
  'abono-parcial': {
    chapterNum: 1,
    sectionLabel: 'CLIENTES',
    scenes: [
      {
        type: 'intro',
        titleTop: '6:00 PM',
        titleBottom: 'en tu bodega.',
        items: [
          { avatar: 'C', title: 'Carlos Benítez', sub: 'Pago Móvil · Abono parcial', value: '+$15.00', tone: 'green' },
          { avatar: 'R', title: 'Doña Rosa Méndez', sub: '“¿Yo no te había abonado ya?”', value: '¿Saldo?', tone: 'blue' },
          { avatar: 'L', title: 'Lucía Morales', sub: 'Cuenta pendiente por cobrar', value: '$43.00', tone: '' },
        ],
        footerTag: 'Ordenado en la sección Clientes',
        speech: 'Son las seis de la tarde en tu bodega. Carlos te abona por Pago Móvil, Doña Rosa duda de su saldo y se te olvidó cobrarle a Lucía. Mira cómo Pulso lo resuelve en segundos.',
        sfx: [
          { at: 1.4, file: 'pop.mp3', volume: 0.35 },
          { at: 2.8, file: 'pop.mp3', volume: 0.35 },
          { at: 4.3, file: 'pop.mp3', volume: 0.35 },
        ],
        duration: 9.2,
      },
      {
        type: 'summary_filter',
        eyebrow: '01 · RESUMEN EN VIVO',
        headlineTop: 'Todo claro',
        headlineMuted: 'al instante',
        kpiLeftLabel: 'POR COBRAR',
        kpiLeftValue: '$216.50',
        kpiLeftSub: 'Bs. 13.721,77 BCV',
        kpiRightLabel: 'COBRADO HOY',
        kpiRightValue: '+$0.00',
        kpiRightSub: 'Cierre en tiempo real',
        tabs: ['Todos', '• Hoy', '• Vencidos', '• Al día'],
        rows: [
          { avatar: 'R', name: 'Doña Rosa Méndez', meta: '• 4 días vencida', metaTone: 'overdue', amount: '$45.00', tabIndex: 2 },
          { avatar: 'C', name: 'Carlos Benítez', meta: '• Vence hoy', metaTone: 'today', amount: '$32.50', tabIndex: 1 },
          { avatar: 'M', name: 'Mariana López', meta: '• Sin deuda', metaTone: '', amount: '$0.00', amtTone: 'green', tabIndex: 3 },
        ],
        speech: 'Arriba ves al instante cuánto te deben en dólares y bolívares, y cuánto entró hoy. En un toque filtras vencidos, los que vencen hoy o quienes ya están al día.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 3.1, file: 'click-soft.mp3', volume: 0.5 },
          { at: 4.9, file: 'click-soft.mp3', volume: 0.5 },
          { at: 6.7, file: 'click-soft.mp3', volume: 0.5 },
        ],
        duration: 8.6,
      },
      {
        type: 'live_calculator',
        eyebrow: '02 · ABONO PARCIAL · PAGO MÓVIL',
        rate: 63.38,
        rateLabel: '63,38',
        usdTarget: 15.0,
        debtStart: 216.5,
        cardTitle: 'Registrar abono',
        cardSub: 'Carlos Benítez · Saldo actual $32.50',
        methods: ['Efectivo $', 'Pago Móvil', 'Punto'],
        refCode: '#482913 ✓',
        buttonText: 'Registrar abono $15.00',
        speech: 'Cuando Carlos te abona quince dólares por Pago Móvil, solo tocas Más Abonar. Pulso calcula los bolívares exactos a tasa BCV, valida la referencia y suma directo en tu caja.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 5.5, file: 'click-soft.mp3', volume: 0.55 },
          { at: 7.4, file: 'notification.mp3', volume: 0.45 },
        ],
        duration: 9.8,
      },
      {
        type: 'history_list',
        eyebrow: '03 · HISTORIAL CON PRUEBA',
        headlineTop: '“Yo ya te aboné',
        headlineMuted: 'la semana pasada…”',
        clientName: 'Doña Rosa Méndez',
        clientMeta: '+58 412 987 6543 · Historial',
        rows: [
          { date: '28/12/2026', detail: 'Efectivo · Comprobante #104', amount: '+$8.00' },
          { date: '25/12/2026', detail: 'Pago Móvil · Ref #773210', amount: '+$12.00' },
        ],
        totalLabel: 'TOTAL ABONADO (2)',
        totalTarget: 20.0,
        pendingLabel: 'SALDO PENDIENTE',
        pendingValue: '$45.00',
        trustPill: '✓ Cero discusiones · Todo con fecha',
        speech: 'Si Doña Rosa pregunta por su cuenta, abres su historial: cada fecha, cada método y su saldo exacto en un segundo. Cero discusiones.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 1.9, file: 'pop.mp3', volume: 0.35 },
          { at: 3.8, file: 'pop.mp3', volume: 0.35 },
        ],
        duration: 8.2,
      },
      {
        type: 'whatsapp_send',
        eyebrow: '04 · COMPROBANTE WHATSAPP',
        headlineTop: 'Cobra y avisa',
        headlineMuted: 'en un toque',
        cardTitle: 'Recordatorios',
        cardSub: '3 mensajes listos para enviar',
        rows: [
          { name: 'Doña Rosa Méndez', meta: '4 días vencida · +58 412 987 6543', amount: '$45.00' },
          { name: 'Carlos Benítez', meta: 'Abono $15 · Saldo restante', amount: '$17.50' },
          { name: 'Lucía Morales', meta: 'Vence hoy · Cuenta abierta', amount: '$43.00' },
        ],
        buttonText: 'Enviar aviso por WhatsApp',
        waSender: 'Bodega Don Pulso · WhatsApp',
        waMessage: 'Hola Doña Rosa, le recordamos amablemente su saldo pendiente: $45.00 (Bs. 2.852,10) a tasa BCV. ¡Gracias por su compra!',
        speech: 'Y para cobrar sin pena, abres recordatorios, eliges vencidos y mandas el aviso por WhatsApp con el monto exacto en dólares y bolívares en un solo toque.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 4.5, file: 'click-soft.mp3', volume: 0.55 },
          { at: 5.0, file: 'notification.mp3', volume: 0.48 },
        ],
        duration: 9.0,
      },
      makeMandatoryClosingScene(1, 'CLIENTES', 'tus fiados y abonos'),
    ],
  },

  // EP 02: Nuevo Cliente
  'nuevo-cliente': {
    chapterNum: 2,
    sectionLabel: 'CLIENTES',
    scenes: [
      {
        type: 'intro',
        titleTop: 'Cliente nuevo',
        titleBottom: 'en tu negocio.',
        items: [
          { avatar: '?', title: 'Papelito en el mostrador', sub: '“Anota mi número ahí rapidito”', value: 'Se pierde', tone: 'blue' },
          { avatar: 'M', title: 'María Gómez', sub: 'Primera compra fiada · Pago Móvil', value: '$18.00', tone: 'green' },
          { avatar: '✓', title: 'Cartera Pulso-POS', sub: 'Nombre, WhatsApp +58 y cédula', value: 'En 5 seg', tone: 'blue' },
        ],
        footerTag: 'Ordenado en la sección Clientes',
        speech: 'Llega un cliente nuevo, te dicta su número apurado y terminas anotándolo en un papelito que mañana nadie encuentra. Mira cómo se guarda en Pulso en cinco segundos.',
        sfx: [
          { at: 1.5, file: 'pop.mp3', volume: 0.35 },
          { at: 3.1, file: 'pop.mp3', volume: 0.35 },
          { at: 4.8, file: 'pop.mp3', volume: 0.35 },
        ],
        duration: 9.0,
      },
      {
        type: 'form_type',
        eyebrow: '01 · FICHA EN SEGUNDOS',
        headlineTop: 'En segundos,',
        headlineMuted: 'sin papel',
        cardTitle: 'Nuevo Cliente',
        cardSub: 'Fiados, abonos y WhatsApp',
        fields: [
          { label: 'Nombre completo o apodo', value: 'María Gómez' },
          { label: 'WhatsApp', value: '+58 414 555 9988' },
          { label: 'Cédula (opcional)', value: 'V-24.567.890' },
        ],
        buttonText: 'Guardar cliente',
        confirmTitle: 'Cliente guardado',
        confirmSub: 'María Gómez lista en tu cartera con WhatsApp',
        speech: 'Tocas el botón más, escribes su nombre, su WhatsApp con código país y su cédula. Un toque en Guardar cliente y su ficha queda lista para siempre sin perder papeles.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 6.4, file: 'click-soft.mp3', volume: 0.55 },
          { at: 6.9, file: 'notification.mp3', volume: 0.48 },
        ],
        duration: 9.4,
      },
      {
        type: 'summary_filter',
        eyebrow: '02 · CARTERA SIEMPRE LISTA',
        headlineTop: 'Todo en orden',
        headlineMuted: 'desde el primer día',
        kpiLeftLabel: 'CLIENTES ACTIVOS',
        kpiLeftValue: '48',
        kpiLeftSub: 'Con WhatsApp verificado',
        kpiRightLabel: 'AL DÍA',
        kpiRightValue: '100%',
        kpiRightSub: 'Listos para cobrar',
        tabs: ['Todos', '• Hoy', '• Vencidos', '• Al día'],
        rows: [
          { avatar: 'M', name: 'María Gómez', meta: '• Recién registrada · +58 414', metaTone: 'today', amount: '$0.00', amtTone: 'green', tabIndex: 3 },
          { avatar: 'C', name: 'Carlos Benítez', meta: '• Vence hoy', metaTone: 'today', amount: '$32.50', tabIndex: 1 },
          { avatar: 'R', name: 'Doña Rosa Méndez', meta: '• 4 días vencida', metaTone: 'overdue', amount: '$45.00', tabIndex: 2 },
        ],
        speech: 'Desde ese mismo instante aparece en tu cartera organizada, lista para registrarle ventas fiadas, abonos o enviarle su comprobante por WhatsApp en un toque.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 3.0, file: 'click-soft.mp3', volume: 0.5 },
          { at: 5.8, file: 'click-soft.mp3', volume: 0.5 },
        ],
        duration: 8.6,
      },
      makeMandatoryClosingScene(2, 'CLIENTES', 'tu cartera de clientes'),
    ],
  },

  // EP 03: Recordatorios WhatsApp
  'recordatorios-whatsapp': {
    chapterNum: 3,
    sectionLabel: 'COBRANZA WA',
    scenes: [
      {
        type: 'intro',
        titleTop: 'Da pena cobrar',
        titleBottom: 'uno por uno.',
        items: [
          { avatar: 'R', title: 'Doña Rosa Méndez', sub: '4 días vencida · ¿Cómo le escribo?', value: '$45.00', tone: 'blue' },
          { avatar: 'L', title: 'Lucía Morales', sub: 'Vence hoy · Falta calcular Bs.', value: '$43.00', tone: '' },
          { avatar: 'P', title: 'Pedro Castillo', sub: '3 días vencido · Sin mensaje', value: '$28.00', tone: '' },
        ],
        footerTag: 'Cobranza automática en Pulso',
        speech: '¿Te da pena o flojera escribirle uno por uno a los clientes que se vencieron? Y encima tener que calcular cuánto es en bolívares a tasa BCV. Mira cómo lo hace Pulso.',
        sfx: [
          { at: 1.5, file: 'pop.mp3', volume: 0.35 },
          { at: 3.0, file: 'pop.mp3', volume: 0.35 },
          { at: 4.5, file: 'pop.mp3', volume: 0.35 },
        ],
        duration: 9.0,
      },
      {
        type: 'summary_filter',
        eyebrow: '01 · FILTRA EN 1 TOQUE',
        headlineTop: 'Primero los',
        headlineMuted: 'que ya vencieron',
        kpiLeftLabel: 'POR COBRAR',
        kpiLeftValue: '$116.00',
        kpiLeftSub: 'Bs. 7.352,08 BCV',
        kpiRightLabel: 'VENCIDOS',
        kpiRightValue: '3',
        kpiRightSub: 'Listos para avisar',
        tabs: ['Todos', '• Hoy', '• Vencidos', '• Al día'],
        rows: [
          { avatar: 'R', name: 'Doña Rosa Méndez', meta: '• 4 días vencida', metaTone: 'overdue', amount: '$45.00', tabIndex: 2 },
          { avatar: 'L', name: 'Lucía Morales', meta: '• Vence hoy', metaTone: 'today', amount: '$43.00', tabIndex: 1 },
          { avatar: 'P', name: 'Pedro Castillo', meta: '• 3 días vencido', metaTone: 'overdue', amount: '$28.00', tabIndex: 2 },
        ],
        speech: 'Abres Clientes, tocas el filtro Vencidos y al instante ves exactamente quién tiene prioridad de cobro hoy, sin revisar cuadernos.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 3.2, file: 'click-soft.mp3', volume: 0.5 },
          { at: 5.2, file: 'click-soft.mp3', volume: 0.5 },
        ],
        duration: 8.2,
      },
      {
        type: 'whatsapp_send',
        eyebrow: '02 · AVISO REDACTADO SOLO',
        headlineTop: 'Cobra amable',
        headlineMuted: 'en un toque',
        cardTitle: 'Recordatorios WhatsApp',
        cardSub: 'Con monto en $ y Bs. a tasa BCV',
        rows: [
          { name: 'Doña Rosa Méndez', meta: '4 días vencida · +58 412 987 6543', amount: '$45.00' },
          { name: 'Pedro Castillo', meta: '3 días vencido · +58 424 112 3344', amount: '$28.00' },
          { name: 'Lucía Morales', meta: 'Vence hoy · +58 414 880 1200', amount: '$43.00' },
        ],
        buttonText: 'Enviar aviso por WhatsApp',
        waSender: 'Bodega Don Pulso · WhatsApp',
        waMessage: 'Hola Doña Rosa, le recordamos amablemente su saldo pendiente: $45.00 (Bs. 2.852,10) a tasa BCV. ¡Muchas gracias!',
        speech: 'Tocas Enviar aviso por WhatsApp y Pulso redacta el mensaje educado con el monto exacto en dólares y bolívares. Tú solo confirmas y recuperas tu plata más rápido.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 4.5, file: 'click-soft.mp3', volume: 0.55 },
          { at: 5.0, file: 'notification.mp3', volume: 0.48 },
        ],
        duration: 9.2,
      },
      makeMandatoryClosingScene(3, 'COBRANZA', 'los cobros por WhatsApp'),
    ],
  },

  // EP 04: Liquidar Deuda
  'liquidar-deuda': {
    chapterNum: 4,
    sectionLabel: 'LIQUIDACIÓN',
    scenes: [
      {
        type: 'intro',
        titleTop: '¡Te pagaron',
        titleBottom: 'todo el saldo!',
        items: [
          { avatar: 'L', title: 'Lucía Morales', sub: 'Llega a cancelar su cuenta completa', value: '$43.00', tone: 'green' },
          { avatar: '⚡', title: 'Baja Por Cobrar', sub: 'Cero tachones ni cuentas abiertas', value: '-$43.00', tone: 'blue' },
          { avatar: '✓', title: 'Sube en tu Caja', sub: 'Solvencia lista para WhatsApp', value: '+$43.00', tone: 'green' },
        ],
        footerTag: 'Cierre limpio en un toque',
        speech: 'Cuando un cliente llega a pagarte toda su deuda completa, no tienes que tachar hojas ni sumar a mano. Mira cómo liquidas una cuenta en un segundo con Pulso.',
        sfx: [
          { at: 1.5, file: 'pop.mp3', volume: 0.35 },
          { at: 3.1, file: 'pop.mp3', volume: 0.35 },
          { at: 4.6, file: 'pop.mp3', volume: 0.35 },
        ],
        duration: 8.8,
      },
      {
        type: 'liquidate_confirm',
        eyebrow: '01 · LIQUIDAR EN 1 TOQUE',
        headlineTop: 'Lucía salda',
        headlineMuted: 'todo hoy',
        leftKpiLabel: 'POR COBRAR',
        rightKpiLabel: 'COBRADO HOY',
        debtStart: 201.5,
        todayStart: 15.0,
        delta: 43.0,
        clientName: 'Lucía Morales',
        clientSub: 'Saldo total · Bs. 2.725,34 BCV',
        amountLabel: '$43.00',
        buttonText: 'Liquidar cuenta completa',
        doneTitle: 'Cuenta liquidada',
        doneSubPrefix: '+$43.00 directo a caja · ',
        doneSubHighlight: 'Solvencia lista por WhatsApp',
        speech: 'Abres la ficha de Lucía, tocas Liquidar cuenta completa y confirmas. Al instante baja Por Cobrar, sube tu caja real y queda lista su solvencia para enviar por WhatsApp.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 3.4, file: 'click-soft.mp3', volume: 0.55 },
          { at: 4.4, file: 'notification.mp3', volume: 0.5 },
        ],
        duration: 9.8,
      },
      makeMandatoryClosingScene(4, 'CLIENTES', 'la liquidación de cuentas'),
    ],
  },

  // EP 05: Historial de Abonos
  'historial-abonos': {
    chapterNum: 5,
    sectionLabel: 'HISTORIAL',
    scenes: [
      {
        type: 'intro',
        titleTop: '“Yo ya te pagué',
        titleBottom: 'eso la semana pasada…”',
        items: [
          { avatar: 'R', title: 'Doña Rosa Méndez', sub: 'Duda del monto que abonó', value: '¿Cuándo?', tone: 'blue' },
          { avatar: '📅', title: 'Sin cuadernos rotos', sub: 'Cada pago guardado con fecha', value: '100% claro', tone: 'green' },
          { avatar: '✓', title: 'Respaldo al toque', sub: 'Efectivo, Pago Móvil y referencia', value: 'Sin peleas', tone: 'blue' },
        ],
        footerTag: 'Historial transparente en Pulso',
        speech: 'Esa frase clásica en cualquier bodega: “yo ya te aboné la semana pasada”. En vez de discutir o buscar hojas viejas, mira cómo lo resuelves en dos segundos.',
        sfx: [
          { at: 1.5, file: 'pop.mp3', volume: 0.35 },
          { at: 3.2, file: 'pop.mp3', volume: 0.35 },
          { at: 4.7, file: 'pop.mp3', volume: 0.35 },
        ],
        duration: 8.8,
      },
      {
        type: 'history_list',
        eyebrow: '01 · HISTORIAL COMPLETO',
        headlineTop: 'Cada pago,',
        headlineMuted: 'con fecha y ref',
        clientName: 'Doña Rosa Méndez',
        clientMeta: '+58 412 987 6543 · Historial de abonos',
        rows: [
          { date: '28/12/2026', detail: 'Efectivo · Comprobante #104', amount: '+$8.00' },
          { date: '25/12/2026', detail: 'Pago Móvil · Ref #773210', amount: '+$12.00' },
        ],
        totalLabel: 'TOTAL ABONADO (2)',
        totalTarget: 20.0,
        pendingLabel: 'SALDO PENDIENTE',
        pendingValue: '$45.00',
        trustPill: '✓ Cero discusiones · Todo con fecha',
        speech: 'Tocas el nombre del cliente y abres su historial. Ahí aparecen cada fecha, el método exacto, la referencia de Pago Móvil y el saldo pendiente real. Cero discusiones.',
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 2.0, file: 'pop.mp3', volume: 0.35 },
          { at: 4.0, file: 'pop.mp3', volume: 0.35 },
          { at: 6.4, file: 'notification.mp3', volume: 0.4 },
        ],
        duration: 9.2,
      },
      makeMandatoryClosingScene(5, 'HISTORIAL', 'el historial de tus clientes'),
    ],
  },
};

// Construye un guion cinético completo automáticamente para CUALQUIERA de los 26 episodios
export function buildKineticSpecForEpisode(episode, script = null) {
  const epId = episode?.id || script?.episode_id || 'abono-parcial';
  if (KINETIC_EPISODES[epId]) {
    return structuredClone(KINETIC_EPISODES[epId]);
  }

  const num = Number(episode?.number || script?.episode_number || 1);
  const modShort = String(episode?.module || 'PULSO-POS').split(' ')[0].toUpperCase();
  const title = episode?.title || script?.topic || 'Control total en Pulso-POS';
  const context = episode?.context || script?.hook || 'Organiza tu negocio sin cuadernos ni enredos.';

  // Plantilla cinética adaptativa para episodios #6-#26 (siempre con intro + pasos interactivos + cierre 7 días gratis)
  return {
    chapterNum: num,
    sectionLabel: modShort,
    scenes: [
      {
        type: 'intro',
        titleTop: `Cap ${String(num).padStart(2, '0')}`,
        titleBottom: title,
        items: [
          { avatar: '1', title: 'El problema diario', sub: context.slice(0, 56), value: 'Hoy', tone: 'blue' },
          { avatar: '⚡', title: 'Flujo en Pulso-POS', sub: String(episode?.scope || 'Todo automatizado en 1 toque').slice(0, 56), value: 'Rápido', tone: 'green' },
          { avatar: '✓', title: 'Balance en tiempo real', sub: 'Dólares y bolívares a tasa BCV', value: '100% claro', tone: 'blue' },
        ],
        footerTag: `Ordenado en ${episode?.module || 'Pulso-POS'}`,
        speech: script?.hook || `${context} Mira qué fácil se resuelve esto en Pulso.`,
        sfx: [{ at: 1.4, file: 'pop.mp3', volume: 0.35 }, { at: 3.0, file: 'pop.mp3', volume: 0.35 }],
        duration: 8.5,
      },
      {
        type: 'summary_filter',
        eyebrow: `01 · ${modShort} EN VIVO`,
        headlineTop: 'Todo claro',
        headlineMuted: 'en tu celular',
        kpiLeftLabel: 'BALANCE REAL',
        kpiLeftValue: '$216.50',
        kpiLeftSub: 'Tasa BCV automática',
        kpiRightLabel: 'HOY',
        kpiRightValue: '+$58.00',
        kpiRightSub: 'Actualizado al segundo',
        tabs: ['Todos', '• Hoy', '• Alerta', '• Al día'],
        rows: [
          { avatar: 'A', name: title.slice(0, 28), meta: '• Prioridad activa', metaTone: 'today', amount: 'Activo', tabIndex: 1 },
          { avatar: 'B', name: 'Control en $ y Bs.', meta: '• Cálculo automático BCV', metaTone: '', amount: 'Exacto', amtTone: 'green', tabIndex: 3 },
          { avatar: 'C', name: 'Respaldo en caja', meta: '• Cero cuentas perdidas', metaTone: 'overdue', amount: '100%', tabIndex: 2 },
        ],
        speech: script?.steps?.[0]?.speech || `Entras a ${episode?.module || 'Pulso'}, ves todo el panorama en dólares y bolívares y filtras lo importante en un solo toque.`,
        sfx: [{ at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 }, { at: 3.2, file: 'click-soft.mp3', volume: 0.5 }],
        duration: 8.4,
      },
      {
        type: 'stepper_delivery',
        eyebrow: '02 · PASO A PASO',
        headlineTop: 'En un toque,',
        headlineMuted: 'sin errores',
        steps: ['ABRIR', 'CONFIRMAR', 'LISTO'],
        cardTitle: title.slice(0, 30),
        cardSub: String(episode?.scope || 'Actualización en vivo en Pulso-POS').slice(0, 48),
        startFrac: '1 / 3',
        endFrac: '3 / 3 ✓',
        startStatus: 'Listo para confirmar',
        endStatus: 'Guardado y sincronizado',
        buttonText: 'Confirmar ahora',
        bottomLabel: 'PULSO-POS · VENEZUELA',
        bottomValue: 'Dólares · Bolívares BCV · WhatsApp',
        bottomAction: 'Listo ✓',
        speech: script?.steps?.[1]?.speech || `Confirmas la operación en un toque y Pulso actualiza tus números y tu caja automáticamente, sin calculadora ni papeles.`,
        sfx: [
          { at: 0.1, file: 'whoosh-short.mp3', volume: 0.35 },
          { at: 3.2, file: 'click-soft.mp3', volume: 0.5 },
          { at: 5.2, file: 'notification.mp3', volume: 0.45 },
        ],
        duration: 8.8,
      },
      makeMandatoryClosingScene(num, modShort, String(episode?.module || 'tu negocio').toLowerCase()),
    ],
  };
}
