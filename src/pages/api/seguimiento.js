import { claimNutritionJob, finishNutritionJob } from '../../lib/nutrition.mjs';

export const prerender = false;
export const config = { runtime: 'edge' };

const headers = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };

async function authorized(provided, secret) {
  if (typeof secret !== 'string' || secret.length < 32 || !provided || provided.length > 1024) {
    return false;
  }

  const encoder = new TextEncoder();
  const [actual, expected] = await Promise.all(
    [provided, `Bearer ${secret}`].map(value =>
      crypto.subtle.digest('SHA-256', encoder.encode(value)).then(hash => new Uint8Array(hash))
    )
  );
  return actual.reduce((difference, byte, index) => difference | (byte ^ expected[index]), 0) === 0;
}

export async function POST({ request, locals }) {
  const env = locals.runtime?.env;
  if (!env?.DB || !(await authorized(request.headers.get('Authorization'), env.TRESA_NUTRITION_TOKEN))) {
    return new Response(null, { status: 404, headers });
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return new Response(null, { status: 400, headers });
  }

  if (data?.action === 'health') {
    await env.DB.prepare('SELECT 1 FROM seguimiento_correos LIMIT 1').all();
    return Response.json({ ready: true }, { headers });
  }

  const now = new Date().toISOString();
  if (data?.action === 'claim') {
    return Response.json({ job: await claimNutritionJob(env.DB, now) ?? null }, { headers });
  }

  if (data?.action !== 'finish' || !/^[0-9a-f-]{36}$/i.test(data.id ?? '') ||
      ![0, 3, 15].includes(data.step) || !['enviado', 'detenido', 'revision'].includes(data.status)) {
    return new Response(null, { status: 400, headers });
  }

  const updated = await finishNutritionJob(env.DB, data.id, data.step, data.status, now);
  return new Response(null, { status: updated ? 204 : 409, headers });
}
