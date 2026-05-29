import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
const authHeader = () => ({ Authorization: `Bearer ${localStorage.getItem("token")}` });

export default function ProfilePage({ currentUserId }) {
  const { id } = useParams();
  const playerId = id ?? currentUserId;
  const isOwn = playerId === currentUserId;

  const [player, setPlayer] = useState(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get(`/players/${playerId}`, { headers: authHeader() })
      .then((r) => { setPlayer(r.data); setForm(r.data); })
      .catch(() => {});
  }, [playerId]);

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await api.patch(`/players/${playerId}`, form, { headers: authHeader() });
      setPlayer(data);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  if (!player) return <div className="min-h-screen bg-[#16171d] p-8 text-gray-500">Chargement...</div>;

  const statusColor = { online: "bg-green-500", away: "bg-yellow-400", offline: "bg-gray-400" }[player.status];

  return (
    <div className="min-h-screen bg-[#16171d] p-8">
      <div className="mx-auto max-w-lg rounded-2xl border border-white/10 bg-white/5 p-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <img
              src={player.avatarUrl ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${player.name}`}
              alt={player.name}
              className="h-20 w-20 rounded-full object-cover"
            />
            <span className={`absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#16171d] ${statusColor}`} />
          </div>

          <div className="flex-1">
            {editing ? (
              <input
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-white outline-none focus:border-purple-500"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            ) : (
              <h2 className="text-xl font-bold text-white">{player.name}</h2>
            )}
            <p className="text-sm text-gray-400">{player.game} · {player.rank}</p>
          </div>

          {isOwn && !editing && (
            <button onClick={() => setEditing(true)} className="rounded-xl border border-white/10 px-3 py-1.5 text-sm text-gray-400 hover:border-purple-500 hover:text-white">
              Modifier
            </button>
          )}
        </div>

        {editing && (
          <div className="mt-4 flex flex-col gap-3">
            {[["game", "Jeu"], ["rank", "Rang"]].map(([key, label]) => (
              <label key={key} className="flex flex-col gap-1 text-sm text-gray-400">
                {label}
                <input
                  className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-white outline-none focus:border-purple-500"
                  value={form[key] ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                />
              </label>
            ))}
            <select
              className="rounded-lg border border-white/10 bg-[#16171d] px-3 py-2 text-white outline-none focus:border-purple-500"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="online">En ligne</option>
              <option value="away">Absent</option>
              <option value="offline">Hors ligne</option>
            </select>
            <div className="flex gap-2">
              <button onClick={save} disabled={saving} className="flex-1 rounded-xl bg-purple-600 py-2 text-sm font-medium text-white hover:bg-purple-500 disabled:opacity-50">
                {saving ? "Enregistrement..." : "Sauvegarder"}
              </button>
              <button onClick={() => setEditing(false)} className="rounded-xl border border-white/10 px-4 py-2 text-sm text-gray-400 hover:text-white">
                Annuler
              </button>
            </div>
          </div>
        )}

        {!editing && (
          <div className="mt-4 flex gap-6 border-t border-white/10 pt-4 text-center">
            <div className="flex-1">
              <p className="text-xl font-bold text-white">{player.level}</p>
              <p className="text-xs text-gray-500">Niveau</p>
            </div>
            <div className="flex-1">
              <p className="text-xl font-bold text-purple-400">{player.winRate}%</p>
              <p className="text-xs text-gray-500">Victoires</p>
            </div>
            <div className="flex-1">
              <p className="text-xl font-bold text-white capitalize">{player.status}</p>
              <p className="text-xs text-gray-500">Statut</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
