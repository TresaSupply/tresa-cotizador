# Cotizador Tresa para Webflow Cloud

Aplicación Astro 5 para montar junto al sitio de Tresa. Conectar un repositorio GitHub que contenga este directorio, usar el entorno de prueba y vincular la base SQLite administrada de Webflow a DB. Usar la configuración de almacenamiento generada por Webflow si asigna otro database_id. La migración está en drizzle/0001_solicitudes.sql. Revisar el registro de prueba en el entorno de Cloud antes de activar la página pública.

El app conserva el catálogo y la lógica del cotizador en el servidor. El frontend recibe referencias sin precios y el estimado sólo se devuelve después de guardar la solicitud. Respeta la familia preseleccionada y guarda la atribución UTM. Consulta las solicitudes desde la base privada, sin una ruta pública de listado. El archivo webflow-embed.txt documenta la conexión a la landing.

El paquete no incluye credenciales, datos de clientes ni descuentos sin confirmar. El archivo descuentos.json admite tramos por familia con min y percent. Antes de producción verificar precios, vigencia, descuento, aviso de privacidad y una solicitud registrada desde la landing.
