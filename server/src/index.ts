import { config } from 'dotenv';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';

// Load .env — check multiple locations
const __curdir = dirname(fileURLToPath(import.meta.url));
const envCandidates = [
  resolve(__curdir, '..', '..', '.env'),   // server/src → project-root/.env
  resolve(process.cwd(), '..', '.env'),    // if cwd is server/ → project-root/.env
  resolve(process.cwd(), '.env'),          // cwd/.env
];

let envLoaded = false;
for (const envPath of envCandidates) {
  if (existsSync(envPath)) {
    config({ path: envPath });
    console.log(`[env] Loaded from ${envPath}`);
    envLoaded = true;
    break;
  }
}
if (!envLoaded) console.warn('[env] No .env file found!');

import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import { createSocketServer } from './websocket/SocketServer.js';
import { authRouter } from './auth/githubOAuth.js';

const app = express();
const port = process.env.PORT ?? 3001;

app.use(cors({ origin: process.env.CLIENT_URL ?? 'http://localhost:5173' }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// GitHub OAuth routes
app.use('/auth', authRouter);

const httpServer = createServer(app);
createSocketServer(httpServer);

httpServer.listen(port, () => {
  const aiProvider = process.env.AI_PROVIDER
    ?? (process.env.GEMINI_API_KEY ? 'gemini' : process.env.ANTHROPIC_API_KEY ? 'claude' : 'none');
  console.log(`
  ┌────────────────────────────────────────┐
  │   AI Dev Team Simulator - Server       │
  │   http://localhost:${port}               │
  │   AI Provider: ${aiProvider.toUpperCase().padEnd(23)}│
  │   GitHub OAuth: ${process.env.GITHUB_CLIENT_ID ? 'SET ✓' : 'NOT SET ✗'}            │
  └────────────────────────────────────────┘
  `);
});
