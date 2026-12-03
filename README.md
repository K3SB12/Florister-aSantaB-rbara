# Floristería Santa Bárbara

Sitio estático para GitHub Pages, compuesto por:

- `index.html`: catálogo público.
- `carrito.html`: carrito, datos de entrega y envío del pedido por WhatsApp.
- `admin.html`: administración local de productos, categorías y pedidos.
- `catalogo.json`: catálogo publicado.
- `img/productos/`: fotografías del catálogo.
- `css/`: estilos comunes y por pantalla.
- `js/comun.js`: configuración, almacenamiento y utilidades seguras.
- `js/logica.js`: totales, fechas y parser puro.
- `js/pedidos.js`: capa de pedidos preparada para un backend.

## Acceso al panel

Abra directamente `admin.html`. El acceso se guarda únicamente en el navegador del dispositivo utilizado.

Si se olvida el PIN, pulse **“Olvidé el PIN”**, escriba `RESTABLECER` y cree un PIN nuevo de seis dígitos. Este procedimiento conserva productos, categorías, pedidos, fotografías y ajustes.

> Esta protección es local. No sustituye una autenticación con servidor.

## Publicación en GitHub Pages

1. Reemplace los archivos del repositorio por los de esta carpeta.
2. Confirme que GitHub Pages publica desde la rama `main` y la carpeta raíz.
3. Espere la actualización y recargue el sitio sin caché.
4. Pruebe `index.html`, `carrito.html` y `admin.html` en monitor, tableta y celular.

La configuración del negocio vive en `catalogo.json > config` y se edita en **Ajustes**. Incluye WhatsApp, SINPE, banco, IBAN, correo, tienda, coordenadas, tarifa, factor de ruta, zona máxima, cierre y días cerrados.

## Pruebas

Ejecute `node tools/verify-fase0.mjs`, `verify-fase1.mjs`, `verify-fase2.mjs` y `verify-fase3.mjs`. Los scripts comprueban sintaxis, recursos, seguridad, pedidos, stock, compartir, accesibilidad y documentación.

## Fase 4

Un backend futuro debe mover productos, categorías, pedidos y configuración a Supabase o Firebase; lectura pública solo para el catálogo, escritura autenticada para la dueña, pedidos legibles solo por ella y fotografías en almacenamiento administrado. La capa `js/pedidos.js` reduce el cambio necesario.

## Compatibilidad

La interfaz incluye puntos de adaptación para monitor, tableta y celulares desde 360 px. Los controles principales mantienen un área táctil mínima cercana a 44 px y los formularios evitan el zoom automático de iOS.

