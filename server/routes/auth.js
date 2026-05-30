const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const requireAuth = require('../middleware/requireAuth');
const { DAILY_BONUS_AMOUNT, isBonusAvailable } = require('../utils/bonus');

const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

const signToken = (user) =>
  jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

router.post('/register', async (req, res) => {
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
    if (error.code === '23505')
      return res.status(409).json({ error: 'Email already registered' });
    return res.status(500).json({ error: error.message });
  }

  res.status(201).json({ token: signToken(data), user: { id: data.id, email, username, credits: 100 } });
});

router.post('/login', async (req, res) => {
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

router.get('/me', requireAuth, async (req, res) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('id, email, username, credits, last_bonus_at')
    .eq('id', req.user.id)
    .single();

  if (error || !user) return res.status(404).json({ error: 'User not found' });
  res.json({
    user: {
      id: user.id,
      email: user.email,
      username: user.username,
      credits: user.credits,
      bonusAvailable: isBonusAvailable(user.last_bonus_at),
      bonusAmount: DAILY_BONUS_AMOUNT
    }
  });
});

module.exports = router;