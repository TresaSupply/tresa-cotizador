CREATE TABLE IF NOT EXISTS solicitudes (
 id TEXT PRIMARY KEY,
 recibido TEXT NOT NULL,
 ciudad TEXT NOT NULL,
 correo TEXT,
 telefono TEXT,
 producto TEXT NOT NULL,
 cantidad REAL NOT NULL,
 detalle TEXT NOT NULL
);
