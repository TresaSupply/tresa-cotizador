
export function buildQuote(input, catalog, rates, now = new Date()) {
  const invalid = message => { throw new Error(message); };
  const string = (value, max) => typeof value === 'string' ? value.trim().slice(0,max) : '';
  const item = catalog.find(entry => entry.sku === input.sku);
  if (!item) invalid('Selecciona una presentación.');
  const email = string(input.email,254);
  const phone = string(input.phone,32);
  const digits = phone.replace(/\D/g,'');
  const city = string(input.city,100);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) invalid('Revisa el correo.');
  if (phone && (!/^\+?[\d\s().-]+$/.test(phone) || digits.length < 10 || digits.length > 15)) invalid('Revisa el teléfono.');
  if (!email && !phone) invalid('Escribe un teléfono o un correo.');
  if (!city) invalid('Indica tu ciudad.');
  const mode = input.mode === 'sheets' ? 'sheets' : 'direct';
  const quantity = Number(input.quantity);
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity > 10000000 || ((mode === 'sheets' || item.unit !== 'kg') && !Number.isSafeInteger(quantity))) invalid('Revisa la cantidad solicitada.');
  let billedQuantity = quantity, yieldPerRoll = null, width = null, length = null;
  if (mode === 'sheets') {
    if (!item.roll) invalid('Selecciona un rollo de foam para calcular hojas.');
    width = Number(input.width);
    length = Number(input.length);
    const widthMm = Math.round(width*10), lengthMm = Math.round(length*10);
    if (![widthMm,lengthMm].every(x => Number.isSafeInteger(x) && x > 0)) invalid('Indica el ancho y largo de la hoja en centímetros.');
    const [rollWidth,rollLength] = item.roll;
    yieldPerRoll = Math.max(Math.floor(rollWidth/widthMm)*Math.floor(rollLength/lengthMm),Math.floor(rollWidth/lengthMm)*Math.floor(rollLength/widthMm));
    if (!yieldPerRoll) invalid('La hoja no cabe en el rollo seleccionado.');
    billedQuantity = Math.ceil(quantity/yieldPerRoll);
  }
  const base = item.cents === null ? null : Math.round(item.cents*billedQuantity);
  const tier = item.unit === 'rollo' ? [...(rates[item.family]??[])].sort((a,b)=>b.min-a.min).find(t=>Number.isInteger(t.min) && t.min>=21 && t.min<=billedQuantity && Number.isFinite(t.percent) && t.percent>0 && t.percent<100) : undefined;
  const subtotal = base === null ? null : Math.round(base*(100-(tier?.percent??0))/100);
  const validUntil = new Date(now);
  validUntil.setUTCDate(validUntil.getUTCDate()+15);
  const attribution=Object.fromEntries(['utm_source','utm_medium','utm_campaign','utm_content','utm_term'].map(key=>[key,string(input.attribution?.[key],120)]));
  return {attribution,id:globalThis.crypto.randomUUID(),createdAt:now.toISOString(),validUntil:subtotal===null?null:validUntil.toISOString(),item:item.name,mode,quantity,billedQuantity,unit:item.unit,yieldPerRoll,width,length,subtotal,eligibleVolume:item.unit==='rollo'&&billedQuantity>=21,discountPercent:tier?.percent??null,contact:{email,phone,city},notes:string(input.notes,1000)};
}
