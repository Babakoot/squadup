import { Router } from "express";
import { supabase } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// GET /players?q=&game=&rank=
router.get("/", requireAuth, async (req, res) => {
  const { q, game, rank } = req.query;

  let query = supabase.from("players").select("*");

  if (q)    query = query.ilike("name", `%${q}%`);
  if (game) query = query.ilike("game", `%${game}%`);
  if (rank) query = query.ilike("rank", `%${rank}%`);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });

  res.json(data);
});

// GET /players/:id
router.get("/:id", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("players")
    .select("*")
    .eq("id", req.params.id)
    .single();

  if (error) return res.status(404).json({ error: "Joueur introuvable" });
  res.json(data);
});

// POST /players  — crée le profil du joueur connecté
router.post("/", requireAuth, async (req, res) => {
  const { name, game, rank, avatarUrl, status, level, winRate } = req.body;

  const { data, error } = await supabase
    .from("players")
    .insert({ id: req.user.sub, name, game, rank, avatarUrl, status, level, winRate })
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json(data);
});

// PATCH /players/:id
router.patch("/:id", requireAuth, async (req, res) => {
  if (req.user.sub !== req.params.id) {
    return res.status(403).json({ error: "Action non autorisée" });
  }

  const { data, error } = await supabase
    .from("players")
    .update(req.body)
    .eq("id", req.params.id)
    .select()
    .single();

  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

export default router;
