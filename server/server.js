require('dotenv').config();
const express    = require('express');
const http       = require('http');
const WebSocket  = require('ws');
const jwt        = require('jsonwebtoken');
const bcrypt     = require('bcryptjs');
const cors       = require('cors');
const helmet     = require('helmet');
const compression= require('compression');
const rateLimit  = require('express-rate-limit');
const path       = require('path');
const db         = require('./db');

const app    = express();
const server = http.createServer(app);
const wss    = new WebSocket.Server({ server });
const PORT   = process.env.PORT || 3001;
const SECRET = process.env.JWT_SECRET || 'squadup-dev-secret-change-in-prod';
const PROD   = process.env.NODE_ENV === 'production';

// ── MIDDLEWARE ────────────────────────────────────────────
app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false }));
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.set('trust proxy', 1);

const authLimiter = rateLimit({ windowMs: 15*60*1000, max: 30, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Trop de tentatives. Réessaie dans 15 minutes.' } });
const apiLimiter  = rateLimit({ windowMs: 60*1000, max: 200, standardHeaders: true, legacyHeaders: false,
  message: { error: 'Limite d\'API atteinte. Réessaie dans une minute.' } });

app.use(express.static(path.join(__dirname, '..'), { maxAge: PROD ? '2h' : 0, index: 'index.html' }));

// ── HEALTH ────────────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok', ts: new Date().toISOString() }));

// ── AUTH MIDDLEWARE ───────────────────────────────────────
function auth(req, res, next) {
  const token = (req.headers.authorization || '').replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Token requis.' });
  try { req.user = jwt.verify(token, SECRET); next(); }
  catch { res.status(401).json({ error: 'Session expirée, reconnecte-toi.' }); }
}

// ── MATCHING ENGINE ───────────────────────────────────────
const RANK_PTS = {
  'Iron':0,'Bronze 1':5,'Bronze 2':8,'Bronze 3':11,
  'Silver 1':15,'Silver 2':18,'Silver 3':21,
  'Gold 1':25,'Gold 2':28,'Gold 3':31,'Gold Nova 3':31,
  'Platinum 1':35,'Platinum 2':38,'Platinum 3':41,
  'Diamond 1':45,'Diamond 2':48,'Diamond 3':51,
  'Ascendant 1':55,'Ascendant 2':58,'Ascendant 3':61,
  'Immortal 1':65,'Immortal 2':68,'Immortal 3':71,
  'Master':72,'Grandmaster':80,'Challenger':85,'Radiant':100
};

function matchScore(me, other) {
  let s = 0;
  if (other.game === me.game) s += 40;
  s += Math.max(0, 25 - Math.abs((RANK_PTS[me.rank]||30) - (RANK_PTS[other.rank]||30)));
  s += Math.max(0, 20 - Math.abs((me.style||50) - (other.style||50)) / 5);
  if ((other.availability||'') === (me.availability||'')) s += 10;
  s += (other.reliability||70) / 20;
  return Math.min(99, Math.round(s));
}

// ── SEED ─────────────────────────────────────────────────
async function seed() {
  if (await db.count('users') > 0) return;
  const demos = [
    { username:'Axel_GG',   email:'axel@demo.com',  game:'Valorant',          rank:'Diamond 2',  style:65, availability:'Soir · week-end', reliability:94, city:'Paris',     bio:'IGL Diamond depuis 2 ans.',              squads_played:47 },
    { username:'Luna_fps',  email:'luna@demo.com',  game:'CS2',               rank:'Platinum 3', style:30, availability:'Week-end',        reliability:88, city:'Lyon',      bio:'Support main, communication ++.',        squads_played:29 },
    { username:"K'tro",     email:'ktro@demo.com',  game:'League of Legends', rank:'Master',     style:90, availability:'Soir 21h+',       reliability:79, city:'Paris',     bio:'Carry jungle, très agressif.',          squads_played:63 },
    { username:'Vex_5',     email:'vex@demo.com',   game:'Valorant',          rank:'Immortal 1', style:40, availability:'Tous les soirs',  reliability:97, city:'Bordeaux',  bio:'Top fraggeur, 1000+ heures.',           squads_played:112 },
    { username:'ZyphirGG',  email:'zyphir@demo.com',game:'Valorant',          rank:'Diamond 1',  style:55, availability:'Soir',            reliability:85, city:'Marseille', bio:'Flex player, très adaptable.',          squads_played:34 },
    { username:'NightOwl',  email:'night@demo.com', game:'CS2',               rank:'Gold Nova 3',style:70, availability:'Nuit',            reliability:72, city:'Lille',     bio:'Awpeur passionné, dispo la nuit.',      squads_played:18 },
    { username:'Stormzy',   email:'storm@demo.com', game:'Valorant',          rank:'Ascendant 2',style:80, availability:'Soir · week-end', reliability:91, city:'Nantes',    bio:'Entry fragger, grande ambition.',       squads_played:55 },
    { username:'PixelKing', email:'pixel@demo.com', game:'CS2',               rank:'Diamond 1',  style:45, availability:'Soir',            reliability:83, city:'Toulouse',  bio:'Rifler agressif, IGL occasionnel.',     squads_played:41 },
  ];
  for (const d of demos)
    await db.insert('users', { ...d, password: bcrypt.hashSync('demo123', 10) });

  const squad = await db.insert('squads', { name:'Les Immortels', game:'Valorant', captain_id:1, max_members:5, session:'Ce soir 21h' });
  await db.insert('members', { squad_id: squad.id, user_id: 1, role:'Capitaine' });
  await db.insert('members', { squad_id: squad.id, user_id: 2, role:'Membre' });
  await db.insert('invitations', { from_user_id:3, to_user_id:1, squad_id: squad.id, status:'pending' });

  for (const n of [
    { type:'invite',      message:"K'tro veut rejoindre ton squad",           read:false },
    { type:'rating',      message:"Luna_fps t'a évalué 5★ après la session",  read:false },
    { type:'tournament',  message:'Tournoi CS2 · Inscriptions ouvertes',      read:false },
    { type:'score',       message:'Ton score de fiabilité a augmenté à 94',   read:true  },
  ]) await db.insert('notifications', { user_id:1, ...n });

  console.log('✅  Données démo initialisées.');
}

// ═══════════════════════════════════════════════════════════
//  ROUTES AUTH
// ═══════════════════════════════════════════════════════════
app.post('/api/register', authLimiter, async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username?.trim() || !email?.trim() || !password)
      return res.status(400).json({ error: 'Tous les champs sont requis.' });
    if (password.length < 6)
      return res.status(400).json({ error: 'Mot de passe trop court (6 caractères min).' });
    if (!/^[a-zA-Z0-9_\-'\.]{3,30}$/.test(username.trim()))
      return res.status(400).json({ error: 'Pseudo invalide (3–30 caractères alphanumériques).' });
    if (await db.findOne('users', { email: email.toLowerCase().trim() }))
      return res.status(400).json({ error: 'Email déjà utilisé.' });
    if (await db.findOne('users', { username: username.trim() }))
      return res.status(400).json({ error: 'Pseudo déjà pris.' });
    const user = await db.insert('users', {
      username: username.trim(), email: email.toLowerCase().trim(),
      password: bcrypt.hashSync(password, 10),
      game:'Valorant', rank:'Gold 1', style:50, availability:'Soir',
      reliability:70, city:'', bio:'', squads_played:0
    });
    const { password:_, ...safe } = user;
    res.json({ token: jwt.sign({ id:user.id, username:user.username }, SECRET, { expiresIn:'7d' }), user: safe });
  } catch (e) { console.error(e); res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.post('/api/login', authLimiter, async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Champs manquants.' });
    const user = await db.findOne('users', { email: email.toLowerCase().trim() });
    if (!user || !bcrypt.compareSync(password, user.password))
      return res.status(401).json({ error: 'Email ou mot de passe incorrect.' });
    const { password:_, ...safe } = user;
    res.json({ token: jwt.sign({ id:user.id, username:user.username }, SECRET, { expiresIn:'7d' }), user: safe });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

// ═══════════════════════════════════════════════════════════
//  ROUTES PROFIL
// ═══════════════════════════════════════════════════════════
app.get('/api/me', auth, async (req, res) => {
  const u = await db.findOne('users', { id: req.user.id });
  if (!u) return res.status(404).json({ error: 'Utilisateur non trouvé.' });
  const { password:_, ...safe } = u;
  res.json(safe);
});

app.put('/api/me', auth, async (req, res) => {
  try {
    const { game, rank, style, availability, city, bio } = req.body;
    await db.update('users', { id: req.user.id }, {
      game, rank, style: Number(style)||50, availability,
      city: (city||'').slice(0,100), bio: (bio||'').slice(0,500)
    });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.post('/api/me/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) return res.status(400).json({ error: 'Champs manquants.' });
    if (newPassword.length < 6) return res.status(400).json({ error: 'Nouveau mot de passe trop court.' });
    const u = await db.findOne('users', { id: req.user.id });
    if (!bcrypt.compareSync(currentPassword, u.password))
      return res.status(401).json({ error: 'Mot de passe actuel incorrect.' });
    await db.update('users', { id: req.user.id }, { password: bcrypt.hashSync(newPassword, 10) });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.delete('/api/me', auth, async (req, res) => {
  try {
    const { password } = req.body;
    const u = await db.findOne('users', { id: req.user.id });
    if (!bcrypt.compareSync(password, u.password))
      return res.status(401).json({ error: 'Mot de passe incorrect.' });
    // Delete owned squads + their members
    const mySquads = await db.find('squads', { captain_id: req.user.id });
    for (const s of mySquads) await db.remove('members', { squad_id: s.id });
    await db.remove('squads',        { captain_id:   req.user.id });
    await db.remove('members',       { user_id:      req.user.id });
    await db.remove('invitations',   { from_user_id: req.user.id });
    await db.remove('invitations',   { to_user_id:   req.user.id });
    await db.remove('notifications', { user_id:      req.user.id });
    await db.remove('ratings',       { from_user_id: req.user.id });
    await db.remove('users',         { id:           req.user.id });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

// Public profile (by username)
app.get('/api/users/:username', auth, async (req, res) => {
  const u = await db.findOne('users', { username: req.params.username });
  if (!u) return res.status(404).json({ error: 'Joueur non trouvé.' });
  const { password:_, email:__, ...safe } = u;
  res.json(safe);
});

// ═══════════════════════════════════════════════════════════
//  MATCHING
// ═══════════════════════════════════════════════════════════
app.get('/api/match', auth, apiLimiter, async (req, res) => {
  try {
    const me  = await db.findOne('users', { id: req.user.id });
    const { q } = req.query;
    let players = (await db.find('users')).filter(p => p.id !== req.user.id);
    if (q) {
      const qq = q.toLowerCase();
      players = players.filter(p =>
        p.username.toLowerCase().includes(qq) || p.game.toLowerCase().includes(qq) ||
        p.rank.toLowerCase().includes(qq)     || (p.city||'').toLowerCase().includes(qq)
      );
    }
    const result = players.map(p => {
      const { password:_, email:__, ...safe } = p;
      return { ...safe, matchScore: matchScore(me, p) };
    }).sort((a, b) => b.matchScore - a.matchScore);
    res.json(result);
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

// ═══════════════════════════════════════════════════════════
//  SQUADS
// ═══════════════════════════════════════════════════════════
app.get('/api/squads/mine', auth, async (req, res) => {
  try {
    const memberships = await db.find('members', { user_id: req.user.id });
    const squads = [];
    for (const m of memberships) {
      const sq = await db.findOne('squads', { id: m.squad_id });
      if (!sq) continue;
      const memberRows = await db.find('members', { squad_id: sq.id });
      const members = [];
      for (const mr of memberRows) {
        const u = await db.findOne('users', { id: mr.user_id });
        if (u) members.push({ id:u.id, username:u.username, rank:u.rank, reliability:u.reliability, role:mr.role });
      }
      squads.push({ ...sq, myRole: m.role, members });
    }
    res.json(squads);
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.get('/api/squads/search', auth, async (req, res) => {
  try {
    const { game, q } = req.query;
    let squads = await db.find('squads');
    if (game) squads = squads.filter(s => s.game === game);
    if (q)    squads = squads.filter(s => s.name.toLowerCase().includes(q.toLowerCase()));
    const result = [];
    for (const s of squads.slice(0, 20)) {
      const n = await db.count('members', { squad_id: s.id });
      result.push({ ...s, memberCount: n });
    }
    res.json(result);
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.post('/api/squads', auth, async (req, res) => {
  try {
    const { name, game, max_members, session } = req.body;
    if (!name?.trim() || !game) return res.status(400).json({ error: 'Nom et jeu requis.' });
    const sq = await db.insert('squads', { name:name.trim(), game, captain_id:req.user.id, max_members:max_members||5, session:session||'' });
    await db.insert('members', { squad_id:sq.id, user_id:req.user.id, role:'Capitaine' });
    res.json(sq);
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.delete('/api/squads/:id', auth, async (req, res) => {
  try {
    const sq = await db.findOne('squads', { id: Number(req.params.id) });
    if (!sq) return res.status(404).json({ error: 'Squad non trouvé.' });
    if (sq.captain_id !== req.user.id) return res.status(403).json({ error: 'Non autorisé.' });
    await db.remove('members', { squad_id: sq.id });
    await db.remove('squads',  { id: sq.id });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.delete('/api/squads/:id/leave', auth, async (req, res) => {
  try {
    await db.remove('members', { squad_id: Number(req.params.id), user_id: req.user.id });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

// ═══════════════════════════════════════════════════════════
//  INVITATIONS
// ═══════════════════════════════════════════════════════════
app.post('/api/invite', auth, async (req, res) => {
  try {
    const { to_user_id, squad_id } = req.body;
    if (!to_user_id) return res.status(400).json({ error: 'Destinataire requis.' });
    if (Number(to_user_id) === req.user.id) return res.status(400).json({ error: 'Tu ne peux pas t\'inviter toi-même.' });
    const ex = await db.findOne('invitations', { from_user_id: req.user.id, to_user_id: Number(to_user_id), status:'pending' });
    if (ex) return res.status(400).json({ error: 'Invitation déjà envoyée.' });
    await db.insert('invitations', { from_user_id:req.user.id, to_user_id:Number(to_user_id), squad_id:squad_id||null, status:'pending' });
    const me = await db.findOne('users', { id: req.user.id });
    const notif = await db.insert('notifications', { user_id:Number(to_user_id), type:'invite', message:`${me.username} veut te recruter dans son squad`, read:false });
    broadcast(Number(to_user_id), { type:'notification', notif });
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.get('/api/invitations', auth, async (req, res) => {
  try {
    const invites = await db.find('invitations', { to_user_id: req.user.id, status:'pending' });
    const result  = [];
    for (const inv of invites) {
      const from  = await db.findOne('users',  { id: inv.from_user_id });
      const squad = inv.squad_id ? await db.findOne('squads', { id: inv.squad_id }) : null;
      result.push({ ...inv, from_username: from?.username, squad_name: squad?.name });
    }
    res.json(result);
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.put('/api/invitations/:id', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const inv = await db.findOne('invitations', { id: Number(req.params.id), to_user_id: req.user.id });
    if (!inv) return res.status(404).json({ error: 'Invitation non trouvée.' });
    await db.update('invitations', { id: inv.id }, { status });
    if (status === 'accepted' && inv.squad_id) {
      const already = await db.findOne('members', { squad_id: inv.squad_id, user_id: req.user.id });
      if (!already) await db.insert('members', { squad_id: inv.squad_id, user_id: req.user.id, role:'Membre' });
      const u = await db.findOne('users', { id: req.user.id });
      await db.update('users', { id: req.user.id }, { squads_played: (u.squads_played||0) + 1 });
    }
    res.json({ success: true });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

// ═══════════════════════════════════════════════════════════
//  NOTIFICATIONS
// ═══════════════════════════════════════════════════════════
app.get('/api/notifications', auth, async (req, res) => {
  try {
    const all = await db.find('notifications', { user_id: req.user.id });
    res.json(all.sort((a,b) => new Date(b.created_at) - new Date(a.created_at)).slice(0, 25));
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.put('/api/notifications/read-all', auth, async (req, res) => {
  try { await db.update('notifications', { user_id: req.user.id }, { read: true }); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

app.put('/api/notifications/:id/read', auth, async (req, res) => {
  try { await db.update('notifications', { id: Number(req.params.id), user_id: req.user.id }, { read: true }); res.json({ success: true }); }
  catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

// ═══════════════════════════════════════════════════════════
//  RATINGS
// ═══════════════════════════════════════════════════════════
app.post('/api/rate', auth, async (req, res) => {
  try {
    const { to_user_id, score } = req.body;
    if (!to_user_id || !score || score < 1 || score > 5) return res.status(400).json({ error: 'Données invalides.' });
    await db.insert('ratings', { from_user_id: req.user.id, to_user_id: Number(to_user_id), score: Number(score) });
    const ratings = await db.find('ratings', { to_user_id: Number(to_user_id) });
    const avg     = ratings.reduce((s, r) => s + r.score, 0) / ratings.length;
    const rel     = Math.min(99, Math.round(avg * 20));
    await db.update('users', { id: Number(to_user_id) }, { reliability: rel });
    const me    = await db.findOne('users', { id: req.user.id });
    const notif = await db.insert('notifications', { user_id: Number(to_user_id), type:'rating', message:`${me.username} t'a évalué ${score}★ après la session`, read:false });
    broadcast(Number(to_user_id), { type:'notification', notif });
    res.json({ success: true, newReliability: rel });
  } catch (e) { res.status(500).json({ error: 'Erreur serveur.' }); }
});

// ═══════════════════════════════════════════════════════════
//  FALLBACK & ERRORS
// ═══════════════════════════════════════════════════════════
app.use('/api', (req, res) => res.status(404).json({ error: 'Route introuvable.' }));

// SPA fallback — serve 404.html for unknown paths
app.use((req, res) => {
  if (req.accepts('html')) return res.status(404).sendFile(path.join(__dirname, '..', '404.html'));
  res.status(404).json({ error: 'Not found.' });
});

// ═══════════════════════════════════════════════════════════
//  WEBSOCKET
// ═══════════════════════════════════════════════════════════
const clients = new Map();

wss.on('connection', ws => {
  const ping = setInterval(() => ws.readyState === WebSocket.OPEN && ws.ping(), 30000);
  ws.on('message', raw => {
    try {
      const msg = JSON.parse(raw);
      if (msg.type === 'auth') {
        const p = jwt.verify(msg.token, SECRET);
        ws.userId = p.id;
        clients.set(p.id, ws);
      }
    } catch {}
  });
  ws.on('close', () => { clearInterval(ping); if (ws.userId) clients.delete(ws.userId); });
});

function broadcast(userId, data) {
  const ws = clients.get(userId);
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}

// ═══════════════════════════════════════════════════════════
//  START
// ═══════════════════════════════════════════════════════════
seed().then(() => {
  server.listen(PORT, () => {
    console.log(`\n  🎮  SquadUp MVP — ${PROD ? 'PRODUCTION' : 'développement'}`);
    console.log(`  🌐  http://localhost:${PORT}`);
    if (!PROD) console.log(`  🔑  Démo : axel@demo.com / demo123\n`);
  });
}).catch(err => { console.error('Erreur démarrage :', err.message); process.exit(1); });
