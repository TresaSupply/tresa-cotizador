import { registerQuote } from '../../lib/api.mjs';
import catalog from '../../lib/catalog.json';
import rates from '../../lib/descuentos.json';
export const prerender = false;
export const config = { runtime: 'edge' };
export const POST = ({ request, locals }) => {
  const env = locals.runtime?.env;
  const nutritionEnabled = typeof env?.TRESA_NUTRITION_TOKEN === 'string' && env.TRESA_NUTRITION_TOKEN.length >= 32;
  return registerQuote(request, env?.DB, catalog, rates, nutritionEnabled);
};
