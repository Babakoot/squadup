import axios from "axios";
import { authHeader } from "./auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
});

export async function searchPlayers({ query = "", game = "", rank = "" } = {}) {
  const { data } = await api.get("/players", {
    params: { q: query, game, rank },
    headers: await authHeader(),
  });
  return data;
}
