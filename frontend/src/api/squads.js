import axios from "axios";
import { authHeader } from "./auth";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:3000",
});

export const getSquads = async () =>
  api.get("/squads", { headers: await authHeader() }).then((r) => r.data);

export const getSquad = async (id) =>
  api.get(`/squads/${id}`, { headers: await authHeader() }).then((r) => r.data);

export const createSquad = async (body) =>
  api.post("/squads", body, { headers: await authHeader() }).then((r) => r.data);

export const invitePlayer = async (squadId, playerId) =>
  api.post(`/squads/${squadId}/invite`, { playerId }, { headers: await authHeader() }).then((r) => r.data);

export const leaveSquad = async (squadId) =>
  api.delete(`/squads/${squadId}/leave`, { headers: await authHeader() }).then((r) => r.data);
