import PlayerCard from "../components/PlayerCard";
import { useSearch } from "../hooks/useSearch";

export default function SearchPage() {
  const { query, setQuery, game, setGame, rank, setRank, players, loading, error } = useSearch();

  return (
    <div className="min-h-screen bg-[#16171d] p-8">
      <h1 className="mb-6 text-2xl font-bold text-white">Rechercher des joueurs</h1>

      <div className="mb-6 flex max-w-xl flex-wrap gap-3">
        <input
          type="text"
          placeholder="Nom..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
        />
        <input
          type="text"
          placeholder="Jeu..."
          value={game}
          onChange={(e) => setGame(e.target.value)}
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
        />
        <input
          type="text"
          placeholder="Rang..."
          value={rank}
          onChange={(e) => setRank(e.target.value)}
          className="flex-1 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
        />
      </div>

      <div className="flex max-w-xl flex-col gap-3">
        {loading && <p className="text-gray-500">Chargement...</p>}
        {error && <p className="text-red-400">Erreur : {error.message}</p>}
        {!loading && !error && players.length === 0 && (
          <p className="text-gray-500">Aucun joueur trouvé.</p>
        )}
        {players.map((p) => (
          <PlayerCard
            key={p.id}
            player={p}
            onInvite={(player) => console.log("Invité :", player)}
          />
        ))}
      </div>
    </div>
  );
}
