-- Joueurs
create table if not exists players (
  id          uuid primary key,          -- = auth.uid() côté Supabase Auth
  name        text        not null,
  game        text        not null,
  rank        text,
  avatar_url  text,
  status      text        default 'offline' check (status in ('online','away','offline')),
  level       integer     default 1,
  win_rate    numeric(5,2) default 0,
  created_at  timestamptz default now()
);

-- Squads
create table if not exists squads (
  id          uuid primary key default gen_random_uuid(),
  name        text    not null,
  game        text    not null,
  max_size    integer default 5,
  owner_id    uuid    references players(id) on delete cascade,
  created_at  timestamptz default now()
);

-- Membres d'un squad (table de liaison)
create table if not exists squad_members (
  squad_id    uuid references squads(id)  on delete cascade,
  player_id   uuid references players(id) on delete cascade,
  joined_at   timestamptz default now(),
  primary key (squad_id, player_id)
);

-- Index utiles pour la recherche
create index if not exists players_name_idx on players using gin (to_tsvector('simple', name));
create index if not exists players_game_idx on players (game);
create index if not exists squad_members_player_idx on squad_members (player_id);
