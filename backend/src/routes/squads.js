import { Router } from "express";
import { supabase } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import { notifySquad } from "../services/pusher.js";

const router = Router();

// GET /squads — squads dont le joueur est membre
router.get("/", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("squad_members")
    .select("squad:squads(*)")
    .eq("player_id", req.user.sub);

  if (error) return res.status(500).json({ error: error.message });
  res.json(data.map((r) => r.squad));
});

// GET /squads/:id
router.get("/:id", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("squads")
    .select("*, members:squad_members(player:players(*))")
    .eq("id", req.params.id)
    .single();

  if (error) return res.status(404).json({ error: "Squad introuvable" });
  res.json(data);
});

// POST /squads — créer un squad
router.post("/", requireAuth, async (req, res) => {
  const { name, game, maxSize = 5 } = req.body;

  const { data: squad, error } = await supabase
    .from("squads")
    .insert({ name, game, max_size: maxSize, owner_id: req.user.sub })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });

  await supabase.from("squad_members").insert({ squad_id: squad.id, player_id: req.user.sub });

  res.status(201).json(squad);
});

// POST /squads/:id/invite — inviter un joueur
router.post("/:id/invite", requireAuth, async (req, res) => {
  const { playerId } = req.body;

  const { data: squad } = await supabase
    .from("squads")
    .select("owner_id, max_size")
    .eq("id", req.params.id)
    .single();

  if (!squad) return res.status(404).json({ error: "Squad introuvable" });
  if (squad.owner_id !== req.user.sub) return res.status(403).json({ error: "Réservé au chef de squad" });

  const { count } = await supabase
    .from("squad_members")
    .select("*", { count: "exact", head: true })
    .eq("squad_id", req.params.id);

  if (count >= squad.max_size) return res.status(400).json({ error: "Squad complet" });

  const { error } = await supabase
    .from("squad_members")
    .insert({ squad_id: req.params.id, player_id: playerId });

  if (error) return res.status(400).json({ error: error.message });

  await notifySquad(req.params.id, "player-joined", { playerId });

  res.json({ ok: true });
});

// DELETE /squads/:id/leave — quitter un squad
router.delete("/:id/leave", requireAuth, async (req, res) => {
  const { error } = await supabase
    .from("squad_members")
    .delete()
    .eq("squad_id", req.params.id)
    .eq("player_id", req.user.sub);

  if (error) return res.status(400).json({ error: error.message });

  await notifySquad(req.params.id, "player-left", { playerId: req.user.sub });

  res.json({ ok: true });
});

export default router;
