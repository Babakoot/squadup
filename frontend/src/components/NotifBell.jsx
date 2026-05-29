import { useEffect, useState } from "react";
import { useNotifs } from "../hooks/useNotifs";
import axios from "axios";

const LABELS = {
  "player-joined": "a rejoint le squad",
  "player-left":   "a quitté le squad",
  "squad-invite":  "vous a invité dans un squad",
};

function useSquadIds(userId) {
  const [squadIds, setSquadIds] = useState([]);

  useEffect(() => {
    if (!userId) return;
    const token = localStorage.getItem("token");
    axios
      .get(`${import.meta.env.VITE_API_URL}/squads`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => setSquadIds(res.data.map((s) => s.id)))
      .catch(() => {});
  }, [userId]);

  return squadIds;
}

export default function NotifBell({ userId }) {
  const [open, setOpen] = useState(false);
  const token = localStorage.getItem("token");
  const squadIds = useSquadIds(userId);
  const { notifs, unreadCount, markAllRead } = useNotifs({ squadIds, token });

  const toggle = () => {
    setOpen((v) => !v);
    if (!open) markAllRead();
  };

  return (
    <div className="relative">
      <button
        onClick={toggle}
        className="relative rounded-xl p-2 text-gray-400 transition hover:bg-white/10 hover:text-white"
        aria-label="Notifications"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 10-12 0v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-purple-500 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-80 rounded-2xl border border-white/10 bg-[#1e1f28] shadow-xl">
          <div className="border-b border-white/10 px-4 py-3">
            <p className="font-semibold text-white">Notifications</p>
          </div>

          {notifs.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-gray-500">Aucune notification</p>
          ) : (
            <ul className="max-h-80 overflow-y-auto">
              {notifs.map((n) => (
                <li
                  key={n.id}
                  className={`flex flex-col gap-0.5 px-4 py-3 text-sm transition hover:bg-white/5 ${!n.read ? "border-l-2 border-purple-500" : ""}`}
                >
                  <span className="text-white">
                    <span className="font-medium text-purple-400">{n.data?.playerName ?? "Quelqu'un"}</span>{" "}
                    {LABELS[n.event] ?? n.event}
                  </span>
                  <span className="text-xs text-gray-500">
                    {new Date(n.at).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
