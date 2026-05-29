import { createClerkClient } from "@clerk/clerk-sdk-node";

const clerk = createClerkClient({ secretKey: process.env.CLERK_SECRET_KEY });

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Token manquant" });
  }

  try {
    const token = header.slice(7);
    const { sub } = await clerk.verifyToken(token);
    req.user = { sub };
    next();
  } catch {
    res.status(401).json({ error: "Token invalide ou expiré" });
  }
}
