export default function PlayerCard({ player, onInvite }) {
  const { name, game, rank, avatarUrl, status, level, winRate } = player;

  const statusColor = {
    online: "bg-green-500",
    away: "bg-yellow-400",
    offline: "bg-gray-400",
  }[status] ?? "bg-gray-400";

  return (
    <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm transition hover:border-white/20 hover:bg-white/10">
      <div className="relative shrink-0">
        <img
          src={avatarUrl ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${name}`}
          alt={name}
          className="h-14 w-14 rounded-full object-cover"
        />
        <span className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#16171d] ${statusColor}`} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-white">{name}</p>
        <p className="truncate text-sm text-gray-400">{game}</p>
        <div className="mt-1 flex gap-3 text-xs text-gray-500">
          <span>Rang : <span className="text-purple-400">{rank}</span></span>
          <span>Niv. {level}</span>
          <span>{winRate}% victoires</span>
        </div>
      </div>

      <button
        onClick={() => onInvite(player)}
        className="shrink-0 rounded-xl bg-purple-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-purple-500 active:scale-95"
      >
        Inviter
      </button>
    </div>
  );
}
