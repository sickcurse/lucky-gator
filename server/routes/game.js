const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const Spin = require('../models/Spin');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

router.post('/spin', requireAuth, async (req, res) => {
  const { reels, bet, outcome } = req.body;

  const { data: user } = await supabase
    .from('users')
    .select('credits')
    .eq('id', req.user.id)
    .single();

  const newCredits = user.credits + outcome;
  await supabase
    .from('users')
    .update({ credits: newCredits })
    .eq('id', req.user.id);

  const spin = await Spin.create({ userId: req.user.id, reels, bet, outcome });

  res.json({ credits: newCredits, spin });
});

router.get('/history', requireAuth, async (req, res) => {
  const spins = await Spin.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ spins });
});

module.exports = router;