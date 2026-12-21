/**
 * Vercel Serverless Function Entry Point.
 * All `/api/*` requests are rewritten to this handler via `vercel.json`.
 */
import app from '../server/app.js';
import { ensureInitialized } from '../server/services/dataStore.js';

export default async function handler(req, res) {
  await ensureInitialized();
  return app(req, res);
}
