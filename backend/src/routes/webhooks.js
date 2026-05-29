import { Router } from "express";
import { Webhook } from "svix";
import { supabase } from "../db.js";

const router = Router();

router.post("/clerk", async (req, res) => {
  const wh = new Webhook(process.env.CLERK_WEBHOOK_SECRET);

  let event;
  try {
    event = wh.verify(req.body, {
      "svix-id":        req.headers["svix-id"],
      "svix-timestamp": req.headers["svix-timestamp"],
      "svix-signature": req.headers["svix-signature"],
    });
  } catch {
    return res.status(400).json({ error: "Signature invalide" });
  }

  if (event.type === "user.created") {
    const { id, username, image_url } = event.data;
    await supabase.from("players").upsert({
      id,
      name:       username ?? `user_${id.slice(-6)}`,
      game:       "Non renseigné",
      avatar_url: image_url,
      status:     "online",
    });
  }

  res.json({ ok: true });
});

export default router;
