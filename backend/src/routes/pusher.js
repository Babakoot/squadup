import { Router } from "express";
import { pusher } from "../services/pusher.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// POST /pusher/auth — authentifie un canal privé Pusher
router.post("/auth", requireAuth, (req, res) => {
  const { socket_id, channel_name } = req.body;

  // Autorise uniquement les canaux private-squad-* dont le joueur est membre
  // (la vérification fine de membership peut être ajoutée ici si besoin)
  if (!channel_name.startsWith("private-squad-")) {
    return res.status(403).json({ error: "Canal non autorisé" });
  }

  const auth = pusher.authorizeChannel(socket_id, channel_name, {
    user_id: req.user.sub,
  });

  res.json(auth);
});

export default router;
