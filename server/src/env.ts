// env.ts — MUST be the first import in server.ts
// This ensures .env is loaded before any service module reads process.env
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Prefer server/.env relative to src/ or dist/, falling back to cwd/.env
const envAdjacent = path.resolve(__dirname, '..', '.env');
const envPath = fs.existsSync(envAdjacent) ? envAdjacent : path.join(process.cwd(), '.env');
dotenv.config({ path: envPath });

