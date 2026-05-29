import PlayerCard from "../components/PlayerCard";

const players = [
  { id: 1, name: "ShadowBlade", game: "Valorant", rank: "Diamond II", avatarUrl: null, status: "online", level: 87, winRate: 62 },
  { id: 2, name: "NightOwl", game: "League of Legends", rank: "Platinum I", avatarUrl: null, status: "away", level: 134, winRate: 55 },
  { id: 3, name: "PixelStorm", game: "Apex Legends", rank: "Gold III", avatarUrl: null, status: "offline", level: 45, winRate: 48 },
];

export default function PlayersPage() {
  return (
    <div className="min-h-screen bg-[#16171d] p-8">
      <h1 className="mb-6 text-2xl font-bold text-white">Joueurs disponibles</h1>
      <div className="mx-auto flex max-w-xl flex-col gap-3">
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
