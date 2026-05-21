const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());

// ── Supabase (PostgreSQL) ─────────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY   // service key — backend only, never expose to client
);

// ── MongoDB ───────────────────────────────────────────────────────
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB error:', err));

const spinSchema = new mongoose.Schema({
  userId:    { type: String, required: true },
  reels:     [String],
  bet:       Number,
  outcome:   Number,        // net credits won/lost
  createdAt: { type: Date, default: Date.now }
});
const Spin = mongoose.model('Spin', spinSchema);

// ── JWT helper ────────────────────────────────────────────────────
const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

// ── Auth middleware ───────────────────────────────────────────────
const requireAuth = (req, res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer '))
    return res.status(401).json({ error: 'No token provided' });

  try {
    req.user = jwt.verify(header.split(' ')[1], process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
};

// ── Routes: Auth ──────────────────────────────────────────────────
app.post('/auth/register', async (req, res) => {
  const { email, password, username } = req.body;
  if (!email || !password || !username)
    return res.status(400).json({ error: 'All fields required' });

  const hash = await bcrypt.hash(password, 12);

  const { data, error } = await supabase
    .from('users')
    .insert([{ email, username, password_hash: hash, credits: 100 }])
    .select()
    .single();

  if (error) {
    if (error.code === '23505')   // unique violation
      return res.status(409).json({ error: 'Email already registered' });
    return res.status(500).json({ error: error.message });
  }

  res.status(201).json({ token: signToken(data), user: { id: data.id, email, username, credits: 100 } });
});

app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;

  const { data: user, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', email)
    .single();

  if (error || !user)
    return res.status(401).json({ error: 'Invalid credentials' });

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid)
    return res.status(401).json({ error: 'Invalid credentials' });

  res.json({ token: signToken(user), user: { id: user.id, email: user.email, username: user.username, credits: user.credits } });
});

app.get('/auth/me', requireAuth, async (req, res) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, username, credits')
    .eq('id', req.user.id)
    .single();

  if (error || !user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

// ── Routes: Game ──────────────────────────────────────────────────
app.post('/game/spin', requireAuth, async (req, res) => {
  const { reels, bet, outcome } = req.body;

  // Update credits in Supabase
  const { data: user } = await supabase
    .from('users')
    .select('credits')
    .eq('id', req.user.id)
    .single();

  const newCredits = user.credits + outcome;   // outcome is negative on loss
  await supabase
    .from('users')
    .update({ credits: newCredits })
    .eq('id', req.user.id);

  // Log spin to MongoDB
  const spin = await Spin.create({ userId: req.user.id, reels, bet, outcome });

  res.json({ credits: newCredits, spin });
});

app.get('/game/history', requireAuth, async (req, res) => {
  const spins = await Spin.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ spins });
});

// ── Health ────────────────────────────────────────────────────────
app.get('/', (req, res) => res.send('Lucky Gator server is running'));

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));