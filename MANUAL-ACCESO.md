# Recuperar el acceso al panel

1. Abra la dirección del panel agregando `/admin.html` al enlace del sitio.
2. Pulse **Olvidé el PIN**.
3. Escriba la palabra `RESTABLECER` en mayúsculas.
4. Confirme el mensaje.
5. Escriba un PIN nuevo de seis dígitos y guárdelo en un lugar seguro.

El restablecimiento no borra productos, pedidos, categorías, fotografías ni ajustes. El acceso se protege mediante PBKDF2 y se cierra después de 30 minutos sin actividad.

Esta protección es local al dispositivo: evita accesos casuales, pero no sustituye una autenticación de servidor. La seguridad real entre varios dispositivos requerirá el backend previsto para la Fase 4. Cada teléfono o computadora mantiene su propio acceso y sus datos locales.

## Recomendación

Después de recuperar el acceso, descargue un respaldo desde la sección **Backup** y guárdelo fuera del navegador.

