# Registro de cambios

## Fase 0 — Eficiencia

- Extracción automatizada de los estilos y scripts inline a `css/` y `js/`.
- Creación de recursos compartidos para estilos base, utilidades, configuración y claves de almacenamiento.
- Separación de cálculos, fechas y parser de pedidos en `js/logica.js`, sin acceso al DOM.
- Incorporación de scripts reproducibles de extracción, consolidación y verificación.
- Incorporación de pruebas unitarias y comparación de recursos antes/después.

## Fase 1 — Seguro y sin pérdida

- El pedido queda `por_confirmar`, puede retomarse tras recargar y solo se registra como enviado mediante confirmación explícita.
- El reinicio posterior limpia carrito, formulario, controles, mapa, variables y almacenamiento temporal.
- Fechas locales, cierre y domingos se validan mediante funciones puras; fechas y horarios se presentan con texto legible.
- El carrito se revalida con el catálogo vigente y conserva referencia, señas completas y enlace del mapa.
- El contenido dinámico se escapa, las imágenes se validan y las acciones dinámicas usan delegación de eventos.
- El administrador incorpora instantáneas, papelera con Deshacer, archivo de pedidos, CSV, respaldos compartibles y restauración validada.

## Estado por ID al cierre de Fase 1

| ID | Estado | Cambio / ubicación | Cómo probar |
|---|---|---|---|
| C1 | Hecho | Crear y pegar pedidos, vista previa editable y capa `js/pedidos.js`. | Pegar y crear pedidos en el panel. |
| C2 | Hecho | Pedido pendiente, reintento, copia y confirmación en `js/carrito.js`. | Enviar, recargar y continuar el pedido. |
| C3 | Hecho | Éxito final y reinicio integral en `js/carrito.js`. | Confirmar y pulsar «Hacer otro pedido». |
| C4 | Hecho | Persistencia, versiones, papelera, archivo/CSV y respaldo en `js/admin.js`. | Probar cada operación con sesión admin. |
| C5 | Hecho | Asistente, prueba, vencimiento, hash, verificación y reintento en `js/admin.js`. | Configurar y probar publicación GitHub. |
| C6 | Hecho | PIN único de 6 dígitos con PBKDF2, sal e inactividad. | Restablecer acceso y revisar sesión/inactividad. |
| C7 | Hecho | Fecha local, cierre y días cerrados en `js/logica.js` y carrito. | Simular cierre y domingo. |
| I1 | Hecho | Escape, URL segura y eventos delegados en JS común y vistas. | Ingresar etiquetas HTML como texto. |
| I2 | Hecho | Referencia, señas y mapa se incluyen por separado. | Completar los tres datos y revisar resumen. |
| I3 | Hecho | Etiquetas, bloqueo de agotados y tope de cantidad en catálogo/carrito. | Intentar comprar con stock 0 y con stock limitado. |
| I4 | Hecho | Revalidación antes del paso 3 y del envío. | Cambiar precio/stock entre pasos. |
| I5 | Hecho | Fotos comprimidas al elegir, subidas al guardar, rutas relativas y lista sin uso. | Subir, cancelar y retirar fotografías. |
| I6 | Hecho | Migración de IDs y bloqueo de categorías con productos. | Migrar categorías y revisar huérfanos. |
| I7 | Hecho | Ajustes únicos para contacto, pago, tarifa, zona, horario y ubicación. | Cambiar datos en Ajustes y revisar las vistas. |
| I8 | Hecho | Eliminada la copia ficticia por email y todo uso de `mailto`. | Confirmar que el resumen se copia desde WhatsApp. |
| I9 | Hecho | Compartir, QR, enlace profundo, OG absoluto, favicon y manifest. | Compartir catálogo/producto y validar vista previa. |
| I10 | Hecho | Zona máxima, factor de ruta y costo estimado desde Ajustes. | Probar zona máxima y costo estimado. |
| I11 | Hecho | Indicador de cambios y vista previa `?preview=1`. | Editar, previsualizar, publicar y verificar estado. |
| I12 | Hecho | Validación, resumen, instantánea previa y reversión en `js/admin.js`. | Importar respaldo válido e inválido. |
| I13 | Hecho | Leaflet jsDelivr y Font Awesome cdnjs con versión fija y SRI. | Verificar SRI y alternativa sin mapa. |
| I14 | Hecho | Orden, Hoy/Mañana/Atrasado, búsqueda, impresión y avisos. | Ordenar, imprimir y avisar estados. |
| M1 | Hecho | Año dinámico en el pie. | Revisar año del pie. |
| M2 | Hecho | Solo dos productos iniciales conservan destacado; la dueña puede elegir. | Revisar selección de destacados. |
| M3 | Hecho | El bloque de descripción se omite cuando está vacío. | Revisar tarjetas sin descripción. |
| M4 | Hecho | README técnico y manual sencillo completados. | Revisar manual de la dueña. |
| M5 | No confirmado | Requiere confirmación de la dueña. | Confirmar correo, SINPE e IBAN reales. |
| M6 | Hecho | `noindex`, favicon, manifest y color de tema. | Revisar instalación y metadatos. |
| M7 | Hecho | Foco al abrir, Escape, contornos visibles y botones de 44 px. | Probar foco, Escape y objetivos táctiles. |
| M8 | Hecho | Horario y días cerrados redactados desde `config`. | Cambiar horario y revisar texto público. |

## 2 de diciembre de 2026

### Recuperación de acceso

- Se agregó recuperación visible desde la pantalla del PIN y desde la pantalla de contraseña.
- El restablecimiento exige escribir `RESTABLECER` exactamente.
- Se eliminan únicamente las claves locales de acceso y bloqueo: `admin_hash`, `admin_auth`, `gate_pin_hash` y `gate_attempts`.
- No se eliminan productos, categorías, pedidos, fotografías, configuración ni datos de publicación.
- Se añadió `noindex,nofollow` al panel administrativo.
- Se retiraron los enlaces al panel desde el catálogo público. El panel sigue disponible mediante la dirección directa `admin.html`.

### Diseño responsivo

- Panel administrativo: encabezado adaptable, navegación táctil, Kanban de dos columnas en tableta y una en celular, filas de producto apilables y modales tipo hoja inferior.
- Catálogo: encabezado compacto, botones táctiles, tarjetas en una columna para celular y dos para tableta, pie y menú móvil ajustados.
- Carrito: stepper compacto, artículos apilables, formularios a una columna, botones de ancho completo y modales con altura segura.
- Se añadieron protecciones contra desbordamiento horizontal y compatibilidad con áreas seguras del dispositivo.

