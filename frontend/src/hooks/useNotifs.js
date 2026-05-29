import { useEffect, useRef, useState } from "react";
import Pusher from "pusher-js";

const PUSHER_EVENTS = ["player-joined", "player-left", "squad-invite"];

export function useNotifs({ squadIds = [], token }) {
  const [notifs, setNotifs] = useState([]);
  const pusherRef = useRef(null);

  const addNotif = (event, data) =>
    setNotifs((prev) => [
      { id: crypto.randomUUID(), event, data, at: new Date(), read: false },
      ...prev,
    ]);

  useEffect(() => {
    if (!token || squadIds.length === 0) return;

    pusherRef.current = new Pusher(import.meta.env.VITE_PUSHER_KEY, {
      cluster: import.meta.env.VITE_PUSHER_CLUSTER,
      authEndpoint: `${import.meta.env.VITE_API_URL}/pusher/auth`,
      auth: { headers: { Authorization: `Bearer ${token}` } },
    });

    const channels = squadIds.map((id) => {
      const ch = pusherRef.current.subscribe(`private-squad-${id}`);
      PUSHER_EVENTS.forEach((ev) => ch.bind(ev, (data) => addNotif(ev, data)));
      return ch;
    });

    return () => {
      channels.forEach((ch) => ch.unbind_all());
      pusherRef.current?.disconnect();
    };
  }, [token, squadIds.join(",")]);

  const markAllRead = () =>
    setNotifs((prev) => prev.map((n) => ({ ...n, read: true })));

  const unreadCount = notifs.filter((n) => !n.read).length;

  return { notifs, unreadCount, markAllRead };
}
