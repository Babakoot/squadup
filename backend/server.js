import "dotenv/config";
import express from "express";
import cors from "cors";
import playersRouter from "./src/routes/players.js";
import squadsRouter from "./src/routes/squads.js";
import pusherRouter from "./src/routes/pusher.js";
import webhooksRouter from "./src/routes/webhooks.js";

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL }));

// Webhooks avant express.json() — Svix vérifie la signature sur le body brut
app.use("/webhooks", express.raw({ type: "application/json" }), webhooksRouter);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

app.get("/health", (_req, res) => res.json({ ok: true }));
app.use("/players", playersRouter);
app.use("/squads", squadsRouter);
app.use("/pusher", pusherRouter);

const port = process.env.PORT ?? 3000;
app.listen(port, () => console.log(`Server running on http://localhost:${port}`));
