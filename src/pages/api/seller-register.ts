import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (process.env.NODE_ENV === "production") return res.status(404).end();
  if (req.method === "GET") return res.status(200).json({ status: "pending" });
  if (req.method !== "POST") return res.status(405).end();
  console.log("Seller request received, fields:", Object.keys(req.body ?? {}).join(", "));
  return res.status(201).json({ status: "pending" });
}
