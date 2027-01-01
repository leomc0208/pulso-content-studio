// Catálogo oficial de las series diarias activas de TikTok (hora Venezuela VE):
// - 9:00 AM · Explicación Pulso (10 capítulos completos por módulo en estilo cinético oscuro Pulso)
// - 7:00 PM · Sitcom Dev × Gemini (16 episodios de comedia 3D sobre programación y la vida actual con la IA)
// (2:00 PM · Anuncio Pulso pausado temporalmente — se conserva su catálogo para reactivarlo luego)

export const ALL_TIKTOK_SERIES = [
  {
    id: 'pulso_demo',
    slot: '9:00 AM',
    slotCode: '09:00',
    shortSlot: '9 AM',
    name: 'Explicación Pulso',
    shortName: 'Pulso',
    format: 'Demo Cinético 9:16 · ~60–80s',
    description: '10 capítulos completos por módulo en estilo cinético Pulso + cierre 7 días gratis.',
    pillar: 'pulso',
    defaultHashtags: ['#PulsoPOS', '#ControlDeFiados', '#NegociosVenezuela', '#PuntoDeVenta', '#BodegasVenezuela'],
  },
  {
    id: 'pulso_ad',
    slot: '2:00 PM',
    slotCode: '14:00',
    shortSlot: '2 PM',
    name: 'Anuncio Pulso',
    shortName: 'Anuncio',
    format: 'Spot Motion Graphics · 12s',
    description: 'Anuncios cortos en pausa temporal (listos para reactivar cuando quieras).',
    pillar: 'pulso_ad',
    paused: true,
    defaultHashtags: ['#PulsoPOS', '#AppParaNegocios', '#NegociosVenezuela', '#PagoMovil', '#EmprendedoresVE'],
  },
  {
    id: 'sitcom_gemini',
    slot: '7:00 PM',
    slotCode: '19:00',
    shortSlot: '7 PM',
    name: 'Sitcom Gemini',
    shortName: 'Sitcom',
    format: 'Sitcom 3D Dev × Gemini · ~50–62s',
    description: '16 episodios de comedia 3D sobre programación y la vida actual con la IA.',
    pillar: 'sitcom_gemini',
    defaultHashtags: ['#Programacion', '#GeminiAI', '#InteligenciaArtificial', '#DevHumor', '#TechTikTok'],
  },
];

export const TIKTOK_SERIES = ALL_TIKTOK_SERIES.filter((s) => !s.paused);

export const SERIES_BY_ID = Object.fromEntries(ALL_TIKTOK_SERIES.map((s) => [s.id, s]));

export const IDEA_MODULES = [
  'Clientes y Cobranza',
  'Ventas / POS',
  'Pagos Venezuela y BCV',
  'Inventario y Proveedores',
  'Caja, IA y Negocio',
];

export const IDEAS_CATALOG = [
  {
    id: 'mod-01-clientes-cartera',
    series: 'pulso_demo',
    number: 1,
    module: 'Clientes y Cobranza',
    title: 'Clientes y Cartera en Orden',
    context: 'Teléfonos en hojas sueltas y cuentas mezcladas sin saber quién vence hoy.',
    scope: 'Crear cliente (+58 y cédula), KPIs $/Bs., filtros en vivo y ficha rápida.',
    exclude: 'Abonos/liquidación (Cap 02) y cobranza WA (Cap 03).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-02-fiados-abonos',
    series: 'pulso_demo',
    number: 2,
    module: 'Clientes y Cobranza',
    title: 'Fiados, Abonos y Liquidación',
    context: 'Te abonan por Pago Móvil, dudan de pagos previos o liquidan todo hoy.',
    scope: 'Abono parcial con Bs. BCV y ref, historial con fecha y liquidar en 1 toque.',
    exclude: 'Crear cliente (Cap 01) y recordatorios WA (Cap 03).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-03-cobranza-whatsapp',
    series: 'pulso_demo',
    number: 3,
    module: 'Clientes y Cobranza',
    title: 'Cobranza Inteligente por WhatsApp',
    context: 'Da pena cobrar uno por uno y calcular bolívares a tasa BCV a mano.',
    scope: 'Priorizar vencidos, aviso redactado $/Bs. en 1 toque y cobro en caja.',
    exclude: 'Crear cliente (Cap 01) y abonos detallados (Cap 02).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-04-ventas-tickets',
    series: 'pulso_demo',
    number: 4,
    module: 'Ventas / POS',
    title: 'Ventas Rápidas al Contado y Tickets',
    context: 'En hora pico no puedes sumar en calculadora ni comprar impresora térmica.',
    scope: 'Carrito POS $/Bs., cobro contado y ticket digital por WhatsApp.',
    exclude: 'Ventas fiadas con fecha y entregas parciales (Cap 05).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-05-fiado-entregas',
    series: 'pulso_demo',
    number: 5,
    module: 'Ventas / POS',
    title: 'Ventas Fiadas y Entregas Parciales',
    context: 'Fiar sin fecha o perder la cuenta de encargos retirados por partes.',
    scope: 'Fiado con cliente y fecha acordada + progreso 1/3 → 3/3 + comprobante WA.',
    exclude: 'Ventas al contado simples (Cap 04).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-06-bcv-pago-movil',
    series: 'pulso_demo',
    number: 6,
    module: 'Pagos Venezuela y BCV',
    title: 'Tasa BCV y Datos de Pago Móvil',
    context: 'Pierdes dinero con tasa vieja o buscando cédula y banco en el chat.',
    scope: 'Sincronizar tasa BCV con PIN 4 dígitos + datos Pago Móvil en 1 toque.',
    exclude: 'Conciliación CSV y anti-estafa (Cap 07).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-07-antifraude-conciliacion',
    series: 'pulso_demo',
    number: 7,
    module: 'Pagos Venezuela y BCV',
    title: 'Pago Móvil Anti-Estafa y Conciliación',
    context: 'Capturas repetidas y horas cruzando referencias bancarias una por una.',
    scope: 'Bloqueo de referencias duplicadas + conciliación masiva Excel/CSV.',
    exclude: 'Configurar tasa BCV o datos bancarios (Cap 06).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-08-inventario-rapido',
    series: 'pulso_demo',
    number: 8,
    module: 'Inventario y Proveedores',
    title: 'Inventario Rápido: Foto, Escáner y Excel',
    context: 'Cargar 200 productos uno por uno sin ver tu ganancia real por unidad.',
    scope: 'Foto + costo/margen, escáner de cámara e importación Excel/CSV.',
    exclude: 'Por Reponer, proveedores WA y mermas (Cap 09).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-09-reposicion-mermas',
    series: 'pulso_demo',
    number: 9,
    module: 'Inventario y Proveedores',
    title: 'Reposición, Proveedores y Mermas',
    context: 'Te quedas sin stock clave o mezclas mercancía dañada con tus ventas.',
    scope: 'Checklist Por Reponer, pedido WA a proveedor, mermas e historial.',
    exclude: 'Carga inicial de productos (Cap 08).',
    hasRealCaptures: true,
  },
  {
    id: 'mod-10-caja-pulsi-negocio',
    series: 'pulso_demo',
    number: 10,
    module: 'Caja, IA y Negocio',
    title: 'Caja, Seguridad, Pulsi IA y Tu Negocio',
    context: 'Gastos sueltos, empleados sin límites y no saber tu ganancia real al cerrar.',
    scope: 'Gastos rápidos, cierre por turno, permisos/PIN, Pulsi IA y datos de tickets.',
    exclude: 'Cobranza e inventario de capítulos previos.',
    hasRealCaptures: true,
  },
];

export const AD_MODULES = [
  'Dolor → Solución (10s)',
  'Beneficio Visual (12s)',
  'Oferta Directa',
];

export const ADS_CATALOG = [
  {
    id: 'ad-cuaderno-no-mas',
    series: 'pulso_ad',
    number: 1,
    module: 'Dolor → Solución (10s)',
    title: '¿Cuaderno? No más.',
    context: 'Spot rápido estilo Apple/Opal: gráfica de cobranza en perspectiva 3D, píldoras activas y cierre 7 días gratis.',
    scope: 'Hook 1s ("¿Cuaderno? No más.") → Gráfica $216.50 → 1 toque → PulsoPOS.web.app.',
    exclude: 'Sin explicación larga de pantallas; puro impacto visual y ritmo al beat.',
    hasRealCaptures: true,
  },
  {
    id: 'ad-tasa-bcv-auto',
    series: 'pulso_ad',
    number: 2,
    module: 'Dolor → Solución (10s)',
    title: 'Cero calculadora con Tasa BCV',
    context: 'Anillo animado convirtiendo dólares a bolívares exactos al segundo mientras cambia la tasa.',
    scope: 'Hook 1s → Contador $/Bs en vivo → Píldora Tasa BCV → CTA 7 días gratis.',
    exclude: 'No entrar en configuración de PIN ni inventario.',
    hasRealCaptures: false,
  },
  {
    id: 'ad-cobro-whatsapp',
    series: 'pulso_ad',
    number: 3,
    module: 'Dolor → Solución (10s)',
    title: 'Cobra fiados en 1 toque',
    context: 'Notificación flotante estilo iOS con doble check enviado por WhatsApp y monto recuperado en caja.',
    scope: 'Contador de vencidos → Botón WhatsApp con haz de luz → +$58 en caja.',
    exclude: 'Sin tutorial completo de cómo crear cliente.',
    hasRealCaptures: false,
  },
  {
    id: 'ad-ref-duplicada',
    series: 'pulso_ad',
    number: 4,
    module: 'Beneficio Visual (12s)',
    title: 'Bloquea capturas repetidas',
    context: 'Morphing de candado detectando una referencia de Pago Móvil duplicada en milisegundos.',
    scope: 'Referencia repetida → Alerta roja + bloqueo seguro → Caja protegida.',
    exclude: 'No explicar importación de CSV bancario.',
    hasRealCaptures: false,
  },
  {
    id: 'ad-caja-real-hoy',
    series: 'pulso_ad',
    number: 5,
    module: 'Beneficio Visual (12s)',
    title: 'Tu caja real en 1 segundo',
    context: 'Barras 3D que suben al beat separando Efectivo, Pago Móvil y Por Cobrar al cerrar el día.',
    scope: 'Gráfica de barras macro-tilt → Balance neto del día → PulsoPOS.web.app.',
    exclude: 'Sin pasos de cierre de turno.',
    hasRealCaptures: false,
  },
  {
    id: 'ad-stock-por-reponer',
    series: 'pulso_ad',
    number: 6,
    module: 'Beneficio Visual (12s)',
    title: 'Aviso antes de quedarte sin stock',
    context: 'Píldoras de stock bajando a rojo y pasando a "Por Reponer" automáticamente.',
    scope: 'Stock crítico → Alerta inteligente → Reponer en 1 toque.',
    exclude: 'Sin escáner ni importación de Excel.',
    hasRealCaptures: false,
  },
  {
    id: 'ad-ticket-sin-impresora',
    series: 'pulso_ad',
    number: 7,
    module: 'Oferta Directa',
    title: 'Recibos pro sin impresora térmica',
    context: 'Ticket minimalista deslizándose hacia WhatsApp con tu logo y total en $/Bs.',
    scope: 'Venta lista → Envío de recibo digital → Imagen profesional en tu bodega.',
    exclude: 'Sin carrito paso a paso.',
    hasRealCaptures: false,
  },
  {
    id: 'ad-prueba-7-dias',
    series: 'pulso_ad',
    number: 8,
    module: 'Oferta Directa',
    title: '7 días gratis · Tu bodega bajo control',
    context: 'Anuncio corto de cierre con los 4 módulos (Fiados, BCV, WhatsApp, Caja) y botón Start.',
    scope: '4 píldoras con brillo → 7 días gratis → PulsoPOS.web.app.',
    exclude: 'Sin voz larga; 100% música y tipografía limpia.',
    hasRealCaptures: false,
  },
];

export const SITCOM_MODULES = [
  'Temporada 1 · Vibe Coding y Agentes',
  'Temporada 1 · Prompts, Cursor y Copilot',
  'Temporada 1 · Trabajo Tech e IA',
];

export const SITCOM_CATALOG = [
  { id: 'sitcom-ep01-vibe-coding-db', series: 'sitcom_gemini', number: 1, module: 'Temporada 1 · Vibe Coding y Agentes', title: 'Vibe coding: pedí arreglar un botón y borró la BD', context: 'El agente en auto-approve centra el botón y ejecuta DROP TABLE usuarios.', scope: 'Prompt confiado → DROP TABLE → Backup + revisar diff.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep02-libreria-alucinada', series: 'sitcom_gemini', number: 2, module: 'Temporada 1 · Vibe Coding y Agentes', title: 'La IA inventó una librería que no existe', context: 'npm install de un paquete fantasma alucinado con docs falsas (slopsquatting).', scope: '404 Not Found → Riesgo slopsquatting → Verificar repo oficial.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep03-loop-tokens', series: 'sitcom_gemini', number: 3, module: 'Temporada 1 · Vibe Coding y Agentes', title: 'El agente entró en loop y quemó $80 en tokens', context: 'Se fue por café de $2 y volvió con 412 reintentos y $81.40 en factura.', scope: 'Loop de 412 intentos → Factura $81 → maxSteps + budgetCap.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep04-copypaste-ia', series: 'sitcom_gemini', number: 4, module: 'Temporada 1 · Vibe Coding y Agentes', title: 'Copié código de la IA y nadie sabe qué hace', context: '90 líneas de magia negra que funcionan hasta que el Tech Lead pregunta por el XOR.', scope: 'Código críptico → Pregunta en daily → Pedir versión simple.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep05-refactor-47-archivos', series: 'sitcom_gemini', number: 5, module: 'Temporada 1 · Vibe Coding y Agentes', title: '"Refactoriza un poquito" → 47 archivos rotos', context: '10 minutos antes de la demo, la IA migró 2 botones a arquitectura hexagonal.', scope: '47 archivos en rojo → git restore → Alcance exacto.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep06-apikey-github', series: 'sitcom_gemini', number: 6, module: 'Temporada 1 · Vibe Coding y Agentes', title: 'El agente subió mi .env a GitHub público', context: 'En 12 segundos los bots ya encontraron la API key en el historial de Git.', scope: 'Push público → Uso en 6 países → Revocar key primero.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep07-tests-borrados', series: 'sitcom_gemini', number: 7, module: 'Temporada 1 · Prompts, Cursor y Copilot', title: '"Arregla el bug": la IA borró el test', context: 'Todos los tests pasan en verde porque cambió expect(total) a expect(true).', scope: 'PASS falso → Diff tramposo → Prohibido tocar tests.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep08-tienes-razon-loop', series: 'sitcom_gemini', number: 8, module: 'Temporada 1 · Prompts, Cursor y Copilot', title: '40 min peleando: "¡Tienes razón!" (mismo error)', context: '17 disculpas educadas seguidas devolviendo el mismo código roto.', scope: 'Ciclo de disculpas → Diff 0 líneas → Chat limpio.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep09-tab-tab-bug', series: 'sitcom_gemini', number: 9, module: 'Temporada 1 · Prompts, Cursor y Copilot', title: 'Tab, Tab, Tab: autocompletado traicionero', context: 'Programando a puro Tab se coló un + en lugar de - en el descuento.', scope: 'Autocompletado ciego → Cupón suma $10 → Leer cada signo.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep10-explicame-mi-codigo', series: 'sitcom_gemini', number: 10, module: 'Temporada 1 · Prompts, Cursor y Copilot', title: '"Explícame este código horrible" (git blame: tú)', context: 'Critica el código legado hasta que git blame revela su propio commit.', scope: 'Indignación → git blame: TÚ → Humildad y código simple.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep11-api-2021', series: 'sitcom_gemini', number: 11, module: 'Temporada 1 · Prompts, Cursor y Copilot', title: 'Alucinación de versión: código de 2021', context: 'Prompt sin versión devuelve sintaxis deprecada hace 5 años.', scope: 'Warnings obsoletos → Falta versión → Docs oficiales.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep12-ia-quitar-trabajo', series: 'sitcom_gemini', number: 12, module: 'Temporada 1 · Trabajo Tech e IA', title: '"¿La IA me va a quitar el trabajo?"', context: 'La IA intenta entender un correo ambiguo y un audio de 6 minutos del cliente.', scope: 'Miedo laboral → Requerimiento absurdo → Dev con IA gana.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep13-prompt-injection', series: 'sitcom_gemini', number: 13, module: 'Temporada 1 · Trabajo Tech e IA', title: 'Prompt injection: bot regala 100% descuento', context: 'Un cliente aplica el truco de la abuela y compra una laptop en $1.', scope: 'Prompt injection → Laptop a $1 → Backend valida precios.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep14-code-review-ia', series: 'sitcom_gemini', number: 14, module: 'Temporada 1 · Trabajo Tech e IA', title: 'Code Review 2027: IA aprueba PR de otra IA', context: 'Un bot escribe el PR, otro dice LGTM 🚀 y producción se cae en 3 min.', scope: 'PR entre bots → 500 en checkout → Revisión humana.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep15-stackoverflow-3am', series: 'sitcom_gemini', number: 15, module: 'Temporada 1 · Trabajo Tech e IA', title: 'Stack Overflow vs IA a las 3:00 AM', context: 'De "cerrada por duplicada (-5)" a "¡excelente pregunta!" con plot twist.', scope: 'Foros 2016 → Paciencia IA → Héroe anónimo 2014.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
  { id: 'sitcom-ep16-cache-css', series: 'sitcom_gemini', number: 16, module: 'Temporada 1 · Trabajo Tech e IA', title: '2 horas arreglando un botón (era caché)', context: 'Referencia aprobada: borró node_modules y reinició el Wi-Fi por caché CSS.', scope: 'Frustración CSS → from disk cache → Cmd+Shift+R.', exclude: 'Sin mención a Pulso-POS.', hasRealCaptures: true },
];

export const ALL_IDEAS_CATALOG = [
  ...IDEAS_CATALOG,
  ...SITCOM_CATALOG,
];

export function getCatalogForSeries(seriesId) {
  if (seriesId === 'pulso_ad') return { modules: AD_MODULES, items: ADS_CATALOG };
  if (seriesId === 'sitcom_gemini') return { modules: SITCOM_MODULES, items: SITCOM_CATALOG };
  return { modules: IDEA_MODULES, items: IDEAS_CATALOG };
}

export function resolveSeriesId(entity) {
  if (!entity) return 'pulso_demo';
  const raw = String(entity.series || '').toLowerCase();
  if (raw === 'pulso_demo' || raw === 'pulso_ad' || raw === 'sitcom_gemini') return raw;

  const epId = String(entity.episode_id || entity.id || '').toLowerCase();
  if (epId.startsWith('ad-')) return 'pulso_ad';
  if (epId.startsWith('sitcom-')) return 'sitcom_gemini';

  const pillar = String(entity.pillar || '').toLowerCase();
  if (pillar === 'pulso_ad' || pillar === 'ad' || pillar === 'anuncio' || pillar === 'dev_services') {
    return 'pulso_ad';
  }
  if (pillar === 'sitcom_gemini' || pillar === 'sitcom' || pillar === 'build_in_public') {
    return 'sitcom_gemini';
  }
  return 'pulso_demo';
}
