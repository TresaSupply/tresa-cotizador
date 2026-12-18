const TRESA_SENDER = 'ventas2@tresasupply.com';
const TRESA_ENDPOINT = 'https://www.tresasupply.com/cotizador/api/seguimiento';
const TRESA_STOP_LABEL = 'Tresa Detener seguimiento';

function instalarNutricionTresa() {
  verificarRemitente_();
  if (solicitudTresa_({ action: 'health' })?.ready !== true) {
    throw new Error('El cotizador aún no confirma que el canal esté conectado.');
  }

  const existe = ScriptApp.getProjectTriggers().some(trigger =>
    trigger.getHandlerFunction() === 'procesarSolicitudesTresa'
  );
  if (!existe) ScriptApp.newTrigger('procesarSolicitudesTresa').timeBased().everyMinutes(5).create();
}

function procesarSolicitudesTresa() {
  verificarRemitente_();
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;

  try {
    const limite = Math.min(10, MailApp.getRemainingDailyQuota());
    for (let i = 0; i < limite; i++) {
      const { job } = solicitudTresa_({ action: 'claim' });
      if (!job) return;

      let status;
      try {
        if (job.step > 0 && detenerSeguimiento_(job)) {
          status = 'detenido';
        } else {
          const correo = correoTresa_(job);
          GmailApp.sendEmail(job.email, correo.subject, correo.body, { name: 'Abigail Herrera | Tresa Supply' });
          status = 'enviado';
        }
      } catch {
        status = 'revision';
      }
      solicitudTresa_({ action: 'finish', id: job.id, step: job.step, status });
      if (status === 'revision') throw new Error('Un correo quedó en revisión. Folio: ' + job.id);
    }
  } finally {
    lock.releaseLock();
  }
}

function verificarRemitente_() {
  const remitente = Session.getEffectiveUser().getEmail().toLowerCase();
  if (remitente !== TRESA_SENDER) throw new Error('Instala la automatización desde ventas2@tresasupply.com.');
}

function solicitudTresa_(body) {
  const token = PropertiesService.getScriptProperties().getProperty('TRESA_NUTRITION_TOKEN');
  if (!token || token.length < 32) throw new Error('Falta configurar el acceso privado al cotizador.');
  const response = UrlFetchApp.fetch(TRESA_ENDPOINT, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + token },
    payload: JSON.stringify(body),
    followRedirects: false,
    muteHttpExceptions: true
  });
  const status = response.getResponseCode();
  if (status === 204) return null;
  if (status !== 200) throw new Error('La conexión con el cotizador devolvió HTTP ' + status);
  return JSON.parse(response.getContentText());
}

function detenerSeguimiento_(job) {
  const desde = Math.floor(Date.parse(job.receivedAt) / 1000);
  const hilos = GmailApp.search('after:' + desde + ' "' + job.id + '"', 0, 20);
  return hilos.some(thread =>
    thread.getLabels().some(label => label.getName() === TRESA_STOP_LABEL) ||
    thread.getMessages().some(message => {
      const from = message.getFrom().toLowerCase();
      return from.includes(job.email) || /mailer-daemon|postmaster/.test(from);
    })
  );
}

function correoTresa_(job) {
  const folio = 'Folio: ' + job.id;
  const firma = '\n\nAbigail Herrera\nTresa Supply\n' + folio;
  if (job.step === 0) {
    return {
      subject: 'Recibimos tu solicitud | Tresa ' + job.id,
      body: 'Hola. Ya recibimos tu solicitud de cotización.\n\n' +
        job.product + '\nCantidad: ' + job.quantity + '\nCiudad de entrega: ' + job.city +
        '\n\nPuedes responder a este correo si quieres agregar una medida o una fecha de entrega. ' +
        'Te confirmaremos disponibilidad y plazo por esta vía.' + firma
    };
  }

  const baja = '\n\nSi prefieres dejar de recibir estos correos, responde BAJA a este mensaje.';
  if (job.step === 3) {
    return {
      subject: '¿Revisamos tu solicitud de empaque? | Tresa ' + job.id,
      body: 'Hola, soy Abi de Tresa Supply. Si sigues revisando tu solicitud, responde con ' +
        'la medida, la cantidad y la fecha en que necesitas recibir el material. Con eso te ' +
        'puedo ayudar a confirmar qué presentación podemos cotizar.' + firma + baja
    };
  }

  const detalle = /emplaye|estirable/i.test(job.product)
    ? 'Si buscas emplaye, dime si lo aplicas a mano o con máquina, además del ancho y el calibre.'
    : 'Si buscas polifoam, dime qué pieza vas a proteger, el espesor y la medida de la hoja o el rollo.';
  return {
    subject: 'Disponibilidad y entrega de tu empaque | Tresa ' + job.id,
    body: 'Hola, soy Abi. Si la compra sigue pendiente, ' +
      'podemos revisar el formato y el plazo antes de que programes tu pedido. ' +
      detalle + ' Puedes responder directamente a este correo.' + firma + baja
  };
}
