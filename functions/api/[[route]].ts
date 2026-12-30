import { handle } from 'hono/cloudflare-pages';
import { apiApp } from './app';

export const onRequest = handle(apiApp);
