import { buildQuote } from './quote.mjs';
import { nutritionStatements } from './nutrition.mjs';

function json(data, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control':'no-store','X-Content-Type-Options':'nosniff' } });
}

export function listCatalog(catalog) {
  return json(catalog.map(({sku,family,name,unit,roll})=>({sku,family,name,unit,roll:!!roll})));
}

export async function registerQuote(request, db, catalog, rates, nutritionEnabled = false) {
  if (!request.headers.get('content-type')?.startsWith('application/json')) {
    return json({error:'Formato no admitido.'},415);
  }
  let result;
  let optedIn = false;
  try {
    const reader=request.body?.getReader();
    if (!reader) return json({error:'Faltan los datos.'},400);
    const decoder=new TextDecoder();
    let text='', size=0;
    for (;;) {
      const {value,done}=await reader.read();
      if(done) break;
      size+=value.byteLength;
      if(size>8192){await reader.cancel();return json({error:'Solicitud demasiado larga.'},413);}
      text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
    const input=JSON.parse(text);
    if(!input || typeof input!=='object' || Array.isArray(input)) return json({error:'Solicitud inválida.'},400);
    result=buildQuote(input,catalog,rates);
    optedIn=input.emailFollowup === true;
  } catch(err){return json({error:err instanceof SyntaxError?'Solicitud inválida.':err.message},400);}
  const {contact,notes,attribution,...publicQuote}=result;
  if (!db) return json({error:'El registro de solicitudes no está disponible en este momento.'},503);
  try {
    const insert = db.prepare('INSERT INTO solicitudes (id, recibido, ciudad, correo, telefono, producto, cantidad, detalle) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(result.id,result.createdAt,contact.city,contact.email,contact.phone,result.item,result.quantity,JSON.stringify({ ...result, emailFollowup: !!contact.email && optedIn }));
    const writes = nutritionEnabled && contact.email
      ? await db.batch([insert, ...nutritionStatements(db, result, optedIn)])
      : [await insert.run()];
    if(writes.some(write => !write.success)) return json({error:'La solicitud no se guardó. Intenta de nuevo.'},503);
  } catch {return json({error:'La solicitud no se guardó. Intenta de nuevo.'},503);}
  return json(publicQuote,201);
}
