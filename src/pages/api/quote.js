import { registerQuote } from '../../lib/api.mjs';
import catalog from '../../lib/catalog.json';
import rates from '../../lib/descuentos.json';
export const prerender = false;
export const config = { runtime: 'edge' };
export const POST = ({ request, locals }) =>
  registerQuote(request, locals.runtime?.env?.DB, catalog, rates);
