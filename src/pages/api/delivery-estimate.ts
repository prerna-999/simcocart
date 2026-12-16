import type { NextApiRequest, NextApiResponse } from "next";
import { PINCODE_REGEX } from "@/lib/pincode";
import { getDelivery } from "@/server/delivery";

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).end();
  }
  const { pincode } = req.query;
  if (typeof pincode !== "string" || !PINCODE_REGEX.test(pincode)) {
    return res.status(400).json({ error: "Invalid pincode" });
  }
  const { GOOGLE_MAPS_API_KEY, STORES_API_URL } = process.env;
  if (!GOOGLE_MAPS_API_KEY || !STORES_API_URL) {
    return res.status(503).json({ error: "Delivery service not configured" });
  }
  try {
    return res.status(200).json(await getDelivery(pincode, GOOGLE_MAPS_API_KEY, STORES_API_URL));
  } catch {
    return res.status(502).json({ error: "Could not check delivery" });
  }
}
