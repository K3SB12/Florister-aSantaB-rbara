# Fase 4 — Propuesta de migración a backend

Estado: propuesta documental; **no implementada**.

## Opción recomendada

Supabase permite base de datos PostgreSQL, autenticación y almacenamiento de fotos en un solo servicio. Firebase es una alternativa válida si se prefiere Firestore.

## Datos

- `productos`: id, código, nombre, categoría, descripción, precios, stock, activo, destacado e imágenes.
- `categorias`: id, nombre, icono, activa y marcas de papelera.
- `pedidos`: id, cliente, receptor, entrega, productos, totales, pago, estado y fechas.
- `config`: WhatsApp, pagos, tienda, horarios, tarifa, zona y factor de ruta.
- Almacenamiento: carpeta privada de originales y versiones públicas optimizadas de las fotografías.

## Seguridad

- Lectura pública solo de productos activos, categorías activas y configuración no sensible.
- Creación pública de pedidos con validación y protección contra abuso.
- Lectura y modificación de pedidos exclusivamente para la cuenta autenticada de la dueña.
- Escritura de productos, categorías, configuración y fotos solo con sesión administrativa.
- Nunca guardar tokens de GitHub ni credenciales en el navegador.

## Cambios de código

1. Sustituir `localStorage` en `js/admin.js` por un módulo de repositorio remoto.
2. Mantener `js/pedidos.js` como interfaz y cambiar su implementación interna.
3. Cargar el catálogo desde una API con caché local como contingencia.
4. Enviar pedidos directamente al backend y conservar WhatsApp como confirmación opcional.
5. Reemplazar el PIN local por autenticación real, recuperación segura y sesiones de servidor.

Antes de implementarla se deben aprobar proveedor, costo, cuenta propietaria, dominio y política de tratamiento de datos.
