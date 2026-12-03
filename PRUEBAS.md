# Pruebas realizadas

## Fase 0

| Prueba | Resultado |
|---|---|
| `node --check` en los cinco archivos de `js/` | Aprobada |
| Recursos externos antes/después de la extracción | Sin pérdidas |
| HTML sin bloques `<style>` ni `<script>` inline | Aprobada |
| Orden de carga: lógica → común → página | Aprobada |
| Totales, fecha local y parser | 5/5 pruebas unitarias aprobadas |
| Catálogo → agregar producto → carrito | Aprobada en navegador |
| Carga del panel administrativo | Aprobada sin errores de consola del sitio |

| Prueba | Resultado |
|---|---|
| Sintaxis JavaScript de `index.html` | Aprobada |
| Sintaxis JavaScript de `carrito.html` | Aprobada |
| Sintaxis JavaScript de `admin.html` | Aprobada |
| Enlaces públicos visibles hacia `admin.html` | No se encontraron |
| Recuperación accesible desde pantalla de PIN | Aprobada por inspección y prueba visual |
| Confirmación exacta `RESTABLECER` | Aprobada por inspección funcional |
| Conservación de catálogo y pedidos al restablecer | Aprobada: la función solo elimina claves de autenticación |
| Reglas de catálogo para 360 × 640 | Aprobadas por inspección de CSS; pendiente confirmar en dispositivo real |
| Reglas de carrito para 390 × 844 | Aprobadas por inspección de CSS; pendiente confirmar en dispositivo real |
| Reglas del panel para tableta | Aprobadas por inspección de CSS; pendiente confirmar en dispositivo real |
| Catálogo, carrito y recuperación en monitor | Aprobados visualmente en navegador |

## Fase 1

| Prueba | Método | Resultado |
|---|---|---|
| Sintaxis de todos los archivos `js/` | `node --check` desde `tools/verify-fase1.mjs` | Aprobada |
| Totales, fechas locales, cierre, domingo y formato | Pruebas unitarias Node | 10/10 aprobadas |
| Escape HTML y URL segura | Pruebas unitarias Node | Aprobada |
| Reglas estáticas C2, C3, C4, C7, I1, I2, I4 e I12 | `node tools/verify-fase1.mjs` | Aprobada |
| Pedido conservado al pulsar enviar | Navegador en servidor local | Aprobada; carrito y formulario permanecieron visibles |
| Recuperación tras recargar | Navegador en servidor local | Aprobada; apareció «Continuar mi pedido» |
| Confirmación y pantalla final | Navegador en servidor local | Aprobada; mostró número de pedido |
| Reinicio para el siguiente cliente | Navegador en servidor local | Aprobada; carrito vacío y Continuar deshabilitado |
| Texto potencialmente peligroso | Navegador en servidor local | Aprobada; se mostró como texto y no se ejecutó |
| Etiquetas legibles de fecha y horario | Navegador en servidor local | Aprobada |
| Acceso inicial del administrador | Navegador en servidor local | Aprobada; pantalla de PIN y recuperación visibles |
| Cambio real de precio/stock durante compra (I4) | No ejecutado con catálogo concurrente | **No confirmado** |
| Referencia + señas + mapa en pedido Express (I2) | No se completó una entrega Express real | **No confirmado** |
| Instantáneas, papelera, Deshacer, Archivo y CSV (C4) | Implementación y verificación automatizada; no se ingresó al panel con credenciales | **No confirmado** |
| Compartir/descargar respaldo en un celular compatible (C4) | No se dispuso de dispositivo físico | **No confirmado** |
| Importar, resumir, restaurar y deshacer un respaldo real (I12) | No se ingresó al panel con credenciales | **No confirmado** |
| Publicación real en GitHub | No autorizada ni ejecutada en esta fase | **No confirmado** |
| Celular y tableta físicos | No disponibles | **No confirmado** |

La verificación automatizada no sustituye las filas marcadas como **No confirmado**; estas requieren credenciales, publicación o un dispositivo real.

## Fase 2

| Prueba | Método | Resultado |
|---|---|---|
| Sintaxis de los seis archivos `js/` | `node --check` | Aprobada |
| Suites Fase 0, 1 y 2 | Node Test Runner | 12/12 aprobadas |
| Parser WhatsApp, fecha, productos y total | Prueba unitaria | Aprobada |
| Capa de pedidos: duplicados, búsqueda y orden | Prueba unitaria | Aprobada |
| PIN de 6 dígitos, PBKDF2, sal e inactividad | Verificación automatizada | Aprobada |
| Ausencia de `mailto` | Búsqueda automatizada | Aprobada |
| Crear/pegar pedidos, impresión y búsqueda | Verificación automatizada | Aprobada |
| Asistente, hash, conflicto 409 y no descarga silenciosa | Verificación automatizada | Aprobada |
| Catálogo y vista previa con productos | Navegador local | Aprobada |
| Carrito sin bloque de copia por email | Navegador local | Aprobada |
| Texto de costo estimado por km | Navegador local | Aprobada |
| Acceder con PIN, crear/pegar pedido y cambiar estados | Requiere credencial local del panel | **No confirmado** |
| Imprimir y enviar aviso real por WhatsApp | No se abrieron ventanas o mensajes externos | **No confirmado** |
| Probar token y publicar en el repositorio real | No se suministró ni utilizó token GitHub | **No confirmado** |
| Subir fotografías reales y listar imágenes sin uso | Requiere token/repositorio | **No confirmado** |
| Cierre automático tras 30 minutos reales | No se esperó el intervalo completo | **No confirmado** |
| Uso en celular y tableta físicos | No disponibles | **No confirmado** |

Todo resultado que dependía de credenciales, servicios externos o dispositivos físicos se mantiene como **No confirmado**.

## Fase 3 y cierre

| Prueba | Método | Resultado |
|---|---|---|
| Verificadores Fase 0–3 | Scripts Node | Aprobados sin fallos |
| Pruebas unitarias acumuladas | Node Test Runner | 14/14 aprobadas |
| Límite de cantidad según stock | Prueba unitaria | Aprobada |
| Agotado, stock bajo y botón deshabilitado | Verificación automatizada | Aprobada |
| Compartir producto y enlace profundo | Navegador + verificación automatizada | Aprobada; destino y producto presentes |
| Botones de compartir catálogo y QR | Verificación automatizada | Aprobada |
| OG absoluto, canonical, favicon y manifest | Verificación automatizada | Aprobada |
| Leaflet y Font Awesome con SRI | Verificación automatizada | Aprobada |
| Caché local y botón Reintentar | Verificación automatizada | Aprobada |
| Catálogo completo con rutas relativas | Navegador local | Aprobada; 6 productos y 4 categorías |
| Destacados, descripciones, horario y año | Navegador local | Aprobada |
| Foco inicial del modal | Navegador local | Aprobada; foco en Cerrar |
| Cierre de modal con Escape | Implementación y prueba automatizada; el controlador del navegador no pudo emitir Escape | **No confirmado** |
| Producto agotado y stock bajo en caso real | El catálogo actual tiene stock 10 en los seis productos | **No confirmado** |
| Web Share y descarga del QR en celular | No se dispuso de dispositivo físico compatible | **No confirmado** |
| Instalación como aplicación en Android/iPhone | No se dispuso de dispositivo físico | **No confirmado** |
| Funcionamiento sin internet real | Se verificó la ruta de caché, no se desconectó la red del dispositivo | **No confirmado** |
| Datos comerciales (M5) | Requieren validación de la dueña | **No confirmado** |
| Publicación final en GitHub Pages | No autorizada ni ejecutada | **No confirmado** |

El proyecto está verificado localmente. `DATOS-POR-CONFIRMAR.md` contiene todos los valores comerciales que no deben asumirse como definitivos.

## Prueba recomendada después de publicar

En el dispositivo real de la dueña, descargue primero un respaldo. Luego restablezca el acceso, cree el PIN y la contraseña nuevos y confirme que productos y pedidos continúan visibles.

