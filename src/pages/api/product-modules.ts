import { promises as fs } from 'fs';
import path from 'path';
import type { NextApiRequest, NextApiResponse } from 'next';
import { DEFAULT_MODULES, type ProductModule } from '@/lib/productModules';

const FILE = path.join(process.cwd(), 'data', 'product-modules.json');
const isText = (v: unknown) => typeof v === 'string';
const isModule = (m: ProductModule) => !!m &&
  [m.id, m.title, m.icon, m.heading, m.description, m.note].every(isText) &&
  Array.isArray(m.rows) && m.rows.every(row => Array.isArray(row) && row.every(isText));

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'no-store');
    try { return res.json(JSON.parse(await fs.readFile(FILE, 'utf8'))); }
    catch { return res.json(DEFAULT_MODULES); }
  }
  if (req.method !== 'PUT') return res.status(405).end();
  if (!process.env.ADMIN_KEY || req.headers['x-admin-key'] !== process.env.ADMIN_KEY) {
    return res.status(401).json({ error: 'Wrong admin key' });
  }
  const modules = req.body;
  if (!Array.isArray(modules) || modules.length !== 5 || !modules.every(isModule)) {
    return res.status(400).json({ error: 'Invalid data' });
  }
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(modules, null, 2));
  return res.json(modules);
}
