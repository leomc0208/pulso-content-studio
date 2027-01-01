// Catálogo oficial de las series diarias activas de TikTok (hora Venezuela VE):
// - 9:00 AM · Explicación Pulso (26 áreas reales de Pulso-POS)
// - 7:00 PM · Sitcom Dev × Gemini (comedia 3D tech con Gemini)
// (2:00 PM · Anuncio Pulso pausado temporalmente — se conserva su catálogo para reactivarlo luego)

export const ALL_TIKTOK_SERIES = [
  {
    id: 'pulso_demo',
    slot: '9:00 AM',
    slotCode: '09:00',
    shortSlot: '9 AM',
    name: 'Explicación Pulso',
    shortName: 'Pulso',
    format: 'Demo iPhone 9:16 · ~30–40s',
    description: 'Recorrido paso a paso de un área real de Pulso-POS con voz y subtítulos.',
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
    format: 'Sitcom 3D Dev × Gemini · ~60s',
    description: 'Mini-episodios de comedia tech protagonizados por el Dev y Gemini en 3D.',
    pillar: 'sitcom_gemini',
    defaultHashtags: ['#Programacion', '#GeminiAI', '#DevHumor', '#JavaScript', '#TechTikTok'],
  },
];

export const TIKTOK_SERIES = ALL_TIKTOK_SERIES.filter((s) => !s.paused);

export const SERIES_BY_ID = Object.fromEntries(ALL_TIKTOK_SERIES.map((s) => [s.id, s]));

export const IDEA_MODULES = [
  'Clientes y Cobranza',
  'Vender / POS',
  'Pagos Venezuela y BCV',
  'Inventario y Productos',
  'Caja, Gastos y Seguridad',
  'Pulsi IA y Configuración',
];

export const IDEAS_CATALOG = [
  // 9:00 AM — Explicación de un área de Pulso (26 episodios reales)
  { id: 'abono-parcial', series: 'pulso_demo', number: 1, module: 'Clientes y Cobranza', title: 'Cómo registrar un abono parcial', context: 'Te pagan solo parte del fiado por Pago Móvil y luego no cuadra el papel ni los bolívares.', scope: 'Abono parcial, Bs. automático, Pago Móvil/ref y comprobante.', exclude: 'Crear cliente (#2), cobrar vencidos WA (#3), liquidar total (#4), historial (#5).', hasRealCaptures: true },
  { id: 'nuevo-cliente', series: 'pulso_demo', number: 2, module: 'Clientes y Cobranza', title: 'Cómo registrar un cliente nuevo', context: 'Anotas teléfonos en hojas sueltas y pierdes quién te debe qué.', scope: 'Ficha de cliente con nombre, WhatsApp internacional y cédula.', exclude: 'Abonos (#1), recordatorios WA (#3), venta fiada (#8).', hasRealCaptures: false },
  { id: 'recordatorios-whatsapp', series: 'pulso_demo', number: 3, module: 'Clientes y Cobranza', title: 'Cómo cobrar por WhatsApp según vencimiento', context: 'Da pena o flojera escribirle uno por uno a los que ya se vencieron.', scope: 'Filtrar vencidos o por vencer y enviar aviso redactado en 1 toque.', exclude: 'Crear cliente (#2), abonos (#1), filtros principales (#6).', hasRealCaptures: false },
  { id: 'liquidar-deuda', series: 'pulso_demo', number: 4, module: 'Clientes y Cobranza', title: 'Cómo liquidar una deuda completa en 1 toque', context: 'Un cliente salda todo y quieres que baje de Por Cobrar y sume en Caja.', scope: 'Saldar deuda total con Liquidar y pasar a Al día.', exclude: 'Abonos parciales (#1), historial de pagos (#5).', hasRealCaptures: false },
  { id: 'historial-abonos', series: 'pulso_demo', number: 5, module: 'Clientes y Cobranza', title: 'Cómo ver el historial de abonos de un cliente', context: '"Yo te aboné la semana pasada" — evitar discusiones con prueba clara.', scope: 'Revisar fechas, montos, método y productos de cada compra.', exclude: 'Registrar nuevo abono (#1), liquidar deuda (#4).', hasRealCaptures: false },
  { id: 'filtros-cobranza', series: 'pulso_demo', number: 6, module: 'Clientes y Cobranza', title: 'Priorizar cobros: Vencidos vs. Vencen Hoy', context: 'Empiezas el día sin saber a quién cobrarle primero.', scope: 'Píldoras de filtro: Todos / Vencen Hoy / Vencidos / Sin Deuda.', exclude: 'Mensajes WhatsApp (#3), abonos (#1).', hasRealCaptures: false },
  { id: 'venta-contado', series: 'pulso_demo', number: 7, module: 'Vender / POS', title: 'Cómo hacer una venta rápida al contado', context: 'En hora pico no puedes tardar calculando totales en $ y Bs.', scope: 'Armar carrito rápido y cobrar al contado en $ y Bs.', exclude: 'Ventas fiadas (#8), ticket WA (#9), escáner (#16).', hasRealCaptures: false },
  { id: 'venta-fiada', series: 'pulso_demo', number: 8, module: 'Vender / POS', title: 'Cómo hacer una venta fiada con fecha acordada', context: 'Fías sin fecha y el cliente se olvida cuándo pagar.', scope: 'Cerrar venta fiada eligiendo cliente y fecha de vencimiento.', exclude: 'Crear cliente (#2), abonos (#1), recordatorios WA (#3).', hasRealCaptures: false },
  { id: 'ticket-whatsapp', series: 'pulso_demo', number: 9, module: 'Vender / POS', title: 'Cómo enviar el ticket de venta por WhatsApp', context: 'Sin impresora térmica, igual entregas recibo profesional en el teléfono.', scope: 'Generar y compartir el recibo digital de una venta por WA.', exclude: 'Armar carrito (#7), editar datos del negocio (#26).', hasRealCaptures: false },
  { id: 'entregas-parciales', series: 'pulso_demo', number: 10, module: 'Vender / POS', title: 'Cómo manejar entregas parciales o encargos', context: 'El cliente paga 3 productos, se lleva 1 hoy y 2 mañana sin perder la cuenta.', scope: 'Marcar unidades entregadas vs. pendientes de un encargo.', exclude: 'Venta contado (#7), venta fiada (#8).', hasRealCaptures: false },
  { id: 'conciliar-pago-movil', series: 'pulso_demo', number: 11, module: 'Pagos Venezuela y BCV', title: 'Cómo conciliar Pago Móvil desde Excel/CSV', context: 'Revisar captura por captura en el banco te quita horas al final del día.', scope: 'Subir estado CSV/Excel y verificar referencias en bloque.', exclude: 'Referencias duplicadas (#12), guardar datos banco (#14).', hasRealCaptures: false },
  { id: 'referencias-duplicadas', series: 'pulso_demo', number: 12, module: 'Pagos Venezuela y BCV', title: 'Detector de referencias duplicadas (anti-estafa)', context: 'Un cliente manda la misma captura dos veces sin que te des cuenta.', scope: 'Alerta instantánea que bloquea referencias repetidas.', exclude: 'Conciliación CSV (#11), cierre de caja (#23).', hasRealCaptures: false },
  { id: 'tasa-bcv-pin', series: 'pulso_demo', number: 13, module: 'Pagos Venezuela y BCV', title: 'Actualizar tasa BCV con protección PIN', context: 'Evitas que un empleado cambie la tasa por error o ponga un precio malo.', scope: 'Sincronizar tasa BCV / manual y protegerla con PIN.', exclude: 'Permisos completos (#24), precios de productos (#15).', hasRealCaptures: false },
  { id: 'datos-pago-movil', series: 'pulso_demo', number: 14, module: 'Pagos Venezuela y BCV', title: 'Guardar y compartir tus datos de Pago Móvil', context: 'Dejar de buscar tu cédula, banco y teléfono en el chat al cobrar.', scope: 'Guardar datos bancarios una vez y copiarlos en 1 toque.', exclude: 'Conciliación (#11), referencias duplicadas (#12).', hasRealCaptures: false },
  { id: 'producto-foto', series: 'pulso_demo', number: 15, module: 'Inventario y Productos', title: 'Agregar un producto con foto y precio en $/Bs.', context: 'Cargar tu catálogo rápido viendo tu ganancia real por unidad.', scope: 'Crear producto con foto, costo, precio y margen.', exclude: 'Importar Excel (#18), escáner (#16), Por Reponer (#17).', hasRealCaptures: false },
  { id: 'codigo-barras', series: 'pulso_demo', number: 16, module: 'Inventario y Productos', title: 'Escanear códigos de barras con la cámara', context: 'Cobrar o registrar sin escribir el nombre del producto a mano.', scope: 'Abrir escáner con cámara y ubicar producto al instante.', exclude: 'Crear producto manual (#15), ventas fiadas (#8).', hasRealCaptures: false },
  { id: 'por-reponer', series: 'pulso_demo', number: 17, module: 'Inventario y Productos', title: 'Usar el checklist "Por Reponer"', context: 'No darte cuenta que te quedaste sin aceite cuando ya te lo piden.', scope: 'Reponer stock bajo sumando unidades y egreso automático.', exclude: 'Pedidos a proveedores WA (#19), mermas (#20).', hasRealCaptures: false },
  { id: 'importar-excel', series: 'pulso_demo', number: 18, module: 'Inventario y Productos', title: 'Importar todo tu inventario desde Excel/CSV', context: 'Tienes 200 productos en una hoja y no quieres meterlos uno por uno.', scope: 'Carga masiva de productos desde archivo Excel/CSV.', exclude: 'Producto individual (#15), conciliación bancaria (#11).', hasRealCaptures: false },
  { id: 'proveedores-whatsapp', series: 'pulso_demo', number: 19, module: 'Inventario y Productos', title: 'Pedir mercancía a proveedores por WhatsApp', context: 'Hacer la lista del mercado en papel te hace olvidar artículos.', scope: 'Armar pedido de proveedor y enviarlo por WhatsApp.', exclude: 'Por Reponer interno (#17), gastos rápidos (#22).', hasRealCaptures: false },
  { id: 'mermas', series: 'pulso_demo', number: 20, module: 'Inventario y Productos', title: 'Registrar mermas y productos vencidos', context: 'Mercancía dañada que desaparece sin saber cuánto perdiste.', scope: 'Dar de baja mercancía dañada separada de tus ventas.', exclude: 'Reposición (#17), historial de ventas (#21).', hasRealCaptures: false },
  { id: 'historial-producto', series: 'pulso_demo', number: 21, module: 'Inventario y Productos', title: 'Ver ventas y compras por producto', context: 'Saber qué producto deja más plata y cuál se queda pegado.', scope: 'Revisar historial de ventas y compras de un producto.', exclude: 'Cierre de caja (#23), Pulsi IA (#25).', hasRealCaptures: false },
  { id: 'gastos-ingresos', series: 'pulso_demo', number: 22, module: 'Caja, Gastos y Seguridad', title: 'Anotar gastos e ingresos rápidos', context: 'Sacas dinero de caja para el flete y al cerrar no cuadra nada.', scope: 'Registrar gasto/ingreso fuera de ventas y balancear caja.', exclude: 'Cierre de turno (#23), abonos (#1).', hasRealCaptures: false },
  { id: 'cierre-caja', series: 'pulso_demo', number: 23, module: 'Caja, Gastos y Seguridad', title: 'Hacer el cierre de caja por turno', context: 'Saber cuánto entró en efectivo, Pago Móvil y punto al cerrar.', scope: 'Cerrar turno con resumen separado por método de pago.', exclude: 'Gastos sueltos (#22), conciliación CSV (#11).', hasRealCaptures: false },
  { id: 'permisos-pin', series: 'pulso_demo', number: 24, module: 'Caja, Gastos y Seguridad', title: 'Permisos por empleado + bloqueo con PIN', context: 'Que el encargado pueda vender pero no borrar deudas ni tocar la tasa.', scope: 'Restringir accesos por rol y activar PIN de bloqueo.', exclude: 'Actualizar tasa BCV (#13).', hasRealCaptures: false },
  { id: 'pulsi-ia', series: 'pulso_demo', number: 25, module: 'Pulsi IA y Configuración', title: 'Pregúntale a Pulsi sobre tu negocio real', context: '"¿Quién me debe más?" respondido al toque con tus datos reales.', scope: 'Preguntar en lenguaje natural a Pulsi sobre cifras reales.', exclude: 'Cargar inventario (#15), cierre de caja (#23).', hasRealCaptures: false },
  { id: 'editar-negocio', series: 'pulso_demo', number: 26, module: 'Pulsi IA y Configuración', title: 'Personalizar los datos de tu negocio', context: 'Que cada recibo y mensaje salga con tu nombre comercial y contacto.', scope: 'Editar nombre, dueño, teléfono y dirección del local.', exclude: 'Datos Pago Móvil (#14), enviar ticket (#9).', hasRealCaptures: false },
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
  'Temporada 1 · Bugs Clásicos',
  'Temporada 1 · Producción & DevOps',
];

export const SITCOM_CATALOG = [
  {
    id: 'sitcom-ep01-ieee754',
    series: 'sitcom_gemini',
    number: 1,
    module: 'Temporada 1 · Bugs Clásicos',
    title: '0.1 + 0.2 = 0.30000000000000004',
    context: 'El Dev cree que su calculadora le roba y Gemini le explica IEEE 754 y por qué los seniors guardan dinero en centavos.',
    scope: 'Consola JS → Binario infinito → Solución en centavos → Remate del café.',
    exclude: 'Sin mención a Pulso-POS; 100% comedia tech con Gemini en sus colores reales.',
    hasRealCaptures: true,
  },
  {
    id: 'sitcom-ep02-funciona-en-mi-pc',
    series: 'sitcom_gemini',
    number: 2,
    module: 'Temporada 1 · Bugs Clásicos',
    title: 'En mi máquina sí funciona',
    context: 'Todo corre perfecto en local pero explota en el servidor; Gemini descubre el .env faltante.',
    scope: 'Confianza del Dev → Error 500 → .env olvidado → Remate sobre enviar la laptop a producción.',
    exclude: 'Sin tutorial largo de Docker; humor ágil en 55s.',
    hasRealCaptures: false,
  },
  {
    id: 'sitcom-ep03-null-undefined-nan',
    series: 'sitcom_gemini',
    number: 3,
    module: 'Temporada 1 · Bugs Clásicos',
    title: 'typeof NaN === "number"',
    context: 'El Dev enloquece cuando "Not a Number" dice ser un número y Gemini intenta defender a JavaScript.',
    scope: 'Consola JS → typeof NaN → [] + {} → Remate existencial de Gemini.',
    exclude: 'Mantener 1 solo chiste central bien rematado.',
    hasRealCaptures: false,
  },
  {
    id: 'sitcom-ep04-cache-css',
    series: 'sitcom_gemini',
    number: 4,
    module: 'Temporada 1 · Bugs Clásicos',
    title: '2 horas arreglando un botón (era caché)',
    context: 'El Dev reescribe medio frontend porque el botón no cambia de azul, hasta que Gemini pulsa Cmd+Shift+R.',
    scope: 'Frustración creciente → Código perfecto → Hard refresh → Silencio incómodo.',
    exclude: 'Sin explicar HTTP headers en detalle.',
    hasRealCaptures: false,
  },
  {
    id: 'sitcom-ep05-deploy-viernes',
    series: 'sitcom_gemini',
    number: 5,
    module: 'Temporada 1 · Producción & DevOps',
    title: 'Deploy el viernes a las 5:59 PM',
    context: '"Es solo un cambio de una línea" — Gemini activa las alarmas de emergencia mientras cae producción.',
    scope: 'Cambio "inofensivo" → Alertas rojas → Rollback express → Regla de oro.',
    exclude: 'Sin herramientas específicas de CI/CD.',
    hasRealCaptures: false,
  },
  {
    id: 'sitcom-ep06-git-force-push',
    series: 'sitcom_gemini',
    number: 6,
    module: 'Temporada 1 · Producción & DevOps',
    title: 'git push --force en main',
    context: 'El Dev borra el trabajo del equipo por error y Gemini saca el comando salvavidas git reflog.',
    scope: 'Pánico total → Consola roja → git reflog al rescate → Cobro en café.',
    exclude: 'No entrar en rebase interactivo.',
    hasRealCaptures: false,
  },
  {
    id: 'sitcom-ep07-zonas-horarias',
    series: 'sitcom_gemini',
    number: 7,
    module: 'Temporada 1 · Producción & DevOps',
    title: 'El bug de medianoche y UTC',
    context: 'Las ventas de hoy aparecen en "mañana" porque el servidor vive en otro continente.',
    scope: 'Fecha adelantada → UTC vs hora local → ISO-8601 → Remate de viajes en el tiempo.',
    exclude: 'Sin librería pesada; puro diálogo rápido.',
    hasRealCaptures: false,
  },
  {
    id: 'sitcom-ep08-regex-monstruo',
    series: 'sitcom_gemini',
    number: 8,
    module: 'Temporada 1 · Producción & DevOps',
    title: 'Escribí un Regex y ya no lo entiendo',
    context: 'Cinco minutos después de escribir una expresión regular, ni el propio Dev sabe qué valida.',
    scope: 'Regex gigante en pantalla → Lectura imposible → Gemini lo traduce → Remate.',
    exclude: 'No explicar toda la sintaxis regex.',
    hasRealCaptures: false,
  },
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
