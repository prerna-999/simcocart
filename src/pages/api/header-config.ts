import fs from "fs";
import path from "path";
import type { NextApiRequest, NextApiResponse } from "next";
import { defaultHeaderConfig } from "@/data/HeaderData";

/*
  GET  /api/header-config  -> public, used by the website header
  PUT  /api/header-config  -> admin only (header: x-admin-token = process.env.ADMIN_TOKEN)
  Stored in data/header-config.json. On Vercel/serverless swap readStored/writeStored for your DB.
*/
const FILE = path.join(process.cwd(), "data", "header-config.json");

const readStored = () => {
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    return {};
  }
};

const writeStored = (data: unknown) => {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2));
};

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method === "GET") {
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({ ...defaultHeaderConfig, ...readStored() });
  }

  if (req.method === "PUT") {
    const token = process.env.ADMIN_TOKEN;
    if (!token || req.headers["x-admin-token"] !== token) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    const body = req.body;
    if (!body || !Array.isArray(body.actions) || !Array.isArray(body.drawer?.sections)) {
      return res.status(400).json({ error: "Invalid header config" });
    }
    writeStored(body);
    return res.status(200).json({ ok: true });
  }

  res.setHeader("Allow", "GET, PUT");
  return res.status(405).end();
}
