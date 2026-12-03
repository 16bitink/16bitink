import type { APIRoute } from 'astro';
import { llmsTxt } from '../lib/llms';

// Rendered per request, like the sitemap: a game dated ahead joins it on its release day.
export const prerender = false;

export const GET: APIRoute = ({ site }) =>
  new Response(llmsTxt(site ?? new URL('https://16bit.ink')), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
