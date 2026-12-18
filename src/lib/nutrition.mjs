export function nutritionStatements(db, quote, optedIn) {
  const email = quote.contact.email.toLowerCase();
  const receipt = db.prepare(`
    INSERT INTO seguimiento_correos (solicitud, paso, correo, vence, actualizado)
    VALUES (?, 0, ?, ?, ?)
  `).bind(quote.id, email, quote.createdAt, quote.createdAt);

  if (!optedIn) return [receipt];

  const followups = db.prepare(`
    INSERT INTO seguimiento_correos (solicitud, paso, correo, vence, actualizado)
    SELECT ?, pasos.paso, ?,
           strftime('%Y-%m-%dT%H:%M:%fZ', ?, '+' || pasos.paso || ' days'), ?
    FROM (SELECT 3 AS paso UNION ALL SELECT 15) AS pasos
    WHERE NOT EXISTS (
      SELECT 1 FROM seguimiento_correos
      WHERE correo = ? AND paso > 0 AND estado IN ('pendiente', 'en_proceso', 'revision')
    )
  `).bind(quote.id, email, quote.createdAt, quote.createdAt, email);

  return [receipt, followups];
}

export async function claimNutritionJob(db, now) {
  return db.prepare(`
    UPDATE seguimiento_correos
    SET estado = 'en_proceso', actualizado = ?
    WHERE (solicitud, paso) = (
      SELECT j.solicitud, j.paso
      FROM seguimiento_correos AS j
      WHERE j.estado = 'pendiente' AND j.vence <= ?
        AND NOT EXISTS (
          SELECT 1 FROM seguimiento_correos AS anterior
          WHERE anterior.solicitud = j.solicitud AND anterior.paso < j.paso
            AND anterior.estado <> 'enviado'
        )
      ORDER BY j.vence, j.paso
      LIMIT 1
    )
    RETURNING solicitud AS id, paso AS step, correo AS email,
      (SELECT producto FROM solicitudes WHERE id = seguimiento_correos.solicitud) AS product,
      (SELECT ciudad FROM solicitudes WHERE id = seguimiento_correos.solicitud) AS city,
      (SELECT cantidad FROM solicitudes WHERE id = seguimiento_correos.solicitud) AS quantity,
      (SELECT recibido FROM solicitudes WHERE id = seguimiento_correos.solicitud) AS receivedAt
  `).bind(now, now).first();
}

export async function finishNutritionJob(db, id, step, status, now) {
  if (status === 'detenido') {
    const result = await db.prepare(`
      UPDATE seguimiento_correos SET estado = 'detenido', actualizado = ?
      WHERE solicitud = ? AND estado IN ('pendiente', 'en_proceso')
    `).bind(now, id).run();
    return result.meta.changes > 0;
  }

  const result = await db.prepare(`
    UPDATE seguimiento_correos SET estado = ?, actualizado = ?
    WHERE solicitud = ? AND paso = ? AND estado = 'en_proceso'
  `).bind(status, now, id, step).run();
  return result.meta.changes > 0;
}
