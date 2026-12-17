import { listCatalog } from '../../lib/api.mjs';
import catalog from '../../lib/catalog.json';
export const prerender = false;
export const config = { runtime: 'edge' };
export const GET = () => listCatalog(catalog);
