# Progreso de corrección

- Fase completada: 3 — Compartir, presentación y calidad.
- Estado: fases obligatorias 0–3 cerradas; 14/14 pruebas unitarias y cuatro verificadores aprobados.
- Hecho: C2 y C3 conservan el pedido hasta confirmarlo, permiten retomarlo tras recargar y reinician por completo para el siguiente cliente.
- Hecho: C7 usa fecha local, hora de cierre y días cerrados; pantalla y WhatsApp muestran etiquetas legibles.
- Hecho: I1 escapa contenido dinámico, valida imágenes y elimina `onclick` dinámico; I2 conserva referencia, señas y mapa.
- Hecho: I4 revalida precio, disponibilidad y stock antes de confirmar y antes de enviar.
- Hecho: C4 incorpora persistencia, 10 instantáneas, papelera 30 días, Deshacer, archivo/CSV, pedidos sin tope, publicación completa, respaldo compartible y recuperación del catálogo publicado.
- Hecho: I12 valida el respaldo, resume su contenido, crea una versión previa y permite restaurarla.
- Hecho: C1 permite crear pedidos o pegar WhatsApp con vista previa editable, evita duplicados, busca, ordena y separa la capa `js/pedidos.js`.
- Hecho: C5 incorpora asistente GitHub, prueba de conexión, vencimiento, vista previa, indicador de cambios, verificación y reintento 409 sin descarga silenciosa.
- Hecho: C6 usa un único PIN de 6 dígitos con PBKDF2, sal, bloqueo y cierre por 30 minutos de inactividad.
- Hecho: I5 sube fotos al guardar, usa rutas relativas y lista imágenes sin uso; I6 migra IDs y bloquea categorías utilizadas.
- Hecho: I7 centraliza datos del negocio en Ajustes; I8 elimina `mailto`; I11 añade cambios sin publicar y vista previa; I14 mejora Kanban, impresión y avisos.
- Hecho: I3 muestra agotados/stock bajo, deshabilita compra y limita cantidades.
- Hecho: I9 comparte catálogo/productos, enlaces profundos, QR, metadatos absolutos, favicon y manifest.
- Hecho: I10 mantiene zona, factor y costo estimado configurables; I13 fija CDN con SRI y alternativa sin mapa.
- Hecho: M1–M8 cubren año, destacados, descripciones, README/manual, datos por confirmar, PWA, accesibilidad y horario desde config.
- Hecho: `MANUAL-DUENA.md`, `DATOS-POR-CONFIRMAR.md` y `MIGRACION-BACKEND.md` incorporados.
- Pendiente opcional: Fase 4 está documentada, pero no implementada sin aprobación expresa.
- Decisiones: se mantiene JavaScript vanilla y GitHub Pages; publicación real, QR en dispositivo, compartir nativo y acciones con credenciales figuran como `No confirmado` en `PRUEBAS.md`.

## Criterios obligatorios de entrega final

- Entregar el `.zip` actualizado completo.
- Incluir `CHANGELOG.md` con una entrada para cada ID: C1–C7, I1–I14 y M1–M8.
- Cada ID debe indicar su estado: `Hecho`, `Parcial` o `No confirmado`.
- Incluir `PRUEBAS.md` con el resultado real, método aplicado y alcance de cada comprobación.
- Marcar como `No confirmado` todo comportamiento que no se haya podido ejecutar o verificar directamente.
- No presentar como probado un resultado confirmado únicamente mediante lectura del código.


