import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getSquad, leaveSquad, invitePlayer } from "../api/squads";
import PlayerCard from "../components/PlayerCard";

export default function SquadPage({ currentUserId }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [squad, setSquad] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inviteId, setInviteId] = useState("");
  const [inviting, setInviting] = useState(false);

  useEffect(() => {
    getSquad(id)
      .then(setSquad)
      .catch(() => setError("Squad introuvable"))
      .finally(() => setLoading(false));
  }, [id]);

  const handleLeave = async () => {
    await leaveSquad(id);
    navigate("/search");
  };

  const handleInvite = async () => {
    if (!inviteId.trim()) return;
    setInviting(true);
    try {
      await invitePlayer(id, inviteId.trim());
      setInviteId("");
      const updated = await getSquad(id);
      setSquad(updated);
    } catch {
      alert("Impossible d'inviter ce joueur.");
    } finally {
      setInviting(false);
    }
  };

  if (loading) return <div className="min-h-screen bg-[#16171d] p-8 text-gray-500">Chargement...</div>;
  if (error)   return <div className="min-h-screen bg-[#16171d] p-8 text-red-400">{error}</div>;

  const isOwner = squad.owner_id === currentUserId;
  const members = squad.members?.map((m) => m.player) ?? [];

  return (
    <div className="min-h-screen bg-[#16171d] p-8">
      <div className="mx-auto max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-white">{squad.name}</h1>
            <p className="text-sm text-gray-400">{squad.game} · {members.length}/{squad.max_size} membres</p>
          </div>
          <button
            onClick={handleLeave}
            className="rounded-xl border border-red-500/30 px-4 py-2 text-sm text-red-400 hover:bg-red-500/10"
          >
            Quitter
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {members.map((p) => (
            <PlayerCard
              key={p.id}
              player={p}
              onInvite={null}
            />
          ))}
        </div>

        {isOwner && members.length < squad.max_size && (
          <div className="mt-6 flex gap-2">
            <input
              type="text"
              placeholder="ID du joueur à inviter"
              value={inviteId}
              onChange={(e) => setInviteId(e.target.value)}
              className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-purple-500"
            />
            <button
              onClick={handleInvite}
              disabled={inviting}
              className="rounded-xl bg-purple-600 px-5 py-3 text-sm font-medium text-white hover:bg-purple-500 disabled:opacity-50"
            >
              {inviting ? "..." : "Inviter"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
