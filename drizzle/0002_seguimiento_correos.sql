CREATE TABLE IF NOT EXISTS seguimiento_correos (
  solicitud TEXT NOT NULL REFERENCES solicitudes(id),
  paso INTEGER NOT NULL CHECK (paso IN (0, 3, 15)),
  correo TEXT NOT NULL,
  vence TEXT NOT NULL,
  estado TEXT NOT NULL DEFAULT 'pendiente'
    CHECK (estado IN ('pendiente', 'en_proceso', 'enviado', 'detenido', 'revision')),
  actualizado TEXT NOT NULL,
  PRIMARY KEY (solicitud, paso)
);

CREATE INDEX IF NOT EXISTS seguimiento_correos_pendientes
ON seguimiento_correos (estado, vence);

CREATE INDEX IF NOT EXISTS seguimiento_correos_contacto
ON seguimiento_correos (correo, estado);
