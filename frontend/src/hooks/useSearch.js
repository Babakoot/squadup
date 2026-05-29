import { useState, useEffect } from "react";
import { searchPlayers } from "../api/players";

export function useSearch() {
  const [query, setQuery] = useState("");
  const [game, setGame] = useState("");
  const [rank, setRank] = useState("");

  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const results = await searchPlayers({ query, game, rank });
        setPlayers(results);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query, game, rank]);

  return { query, setQuery, game, setGame, rank, setRank, players, loading, error };
}
