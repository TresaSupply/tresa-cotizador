# Seguimiento del cotizador de Tresa

Webflow conserva la solicitud y pone los correos en cola. Apps Script se instala desde ventas2@tresasupply.com y consulta la cola cada cinco minutos. El día 0 confirma la solicitud por correo. Los días 3 y 15 requieren la aceptación en el formulario. Se usa la zona horaria America/Monterrey.

## Activar

1. Desplegar la rama revisada en el entorno oficial del cotizador. Comprobar que Webflow aplicó la migración 0002.
2. En Webflow, guardar una cadena aleatoria de al menos 32 caracteres en la variable secreta TRESA_NUTRITION_TOKEN del entorno oficial. Aplicar el cambio mediante un despliegue.
3. Desde ventas2@tresasupply.com, crear un proyecto en Apps Script y copiar Code.gs y el manifiesto. Guardar el mismo valor de TRESA_NUTRITION_TOKEN en las propiedades del script. Usar un proyecto privado.
4. Ejecutar instalarNutricionTresa desde esa cuenta y completar la autorización de Google. La instalación comprueba la migración y el acceso antes de crear el disparador.
5. Enviar desde el formulario una solicitud de prueba a un buzón interno. Confirmar llegada desde ventas2 y registro del estado. Una vez respondido ese correo, validar que la cola detiene el seguimiento posterior. Para una oportunidad atendida por otro canal, aplicar la etiqueta de Gmail Tresa Detener seguimiento al hilo de su folio antes de que venza el siguiente mensaje.

Los correos se encolan al guardar solicitudes nuevas cuando el canal está configurado. No se importa el historial. Si un envío queda en revision o en_proceso tras una interrupción, revisar Enviados antes de reintentar. El proceso deja esas filas en ese estado para evitar volver a enviar automáticamente un mensaje que Gmail pudo haber aceptado. Gmail notifica errores de disparadores al propietario del proyecto. La pausa automática se apoya en respuestas y avisos de rebote con el folio visible en Gmail.
