const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const Spin = require('../models/Spin');
const requireAuth = require('../middleware/requireAuth');
const { DAILY_BONUS_AMOUNT, isBonusAvailable } = require('../utils/bonus');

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

router.post('/bonus/claim', requireAuth, async (req, res) => {
  const { data: user, error } = await supabase
    .from('users')
    .select('credits, last_bonus_at')
    .eq('id', req.user.id)
    .single();

  if (error || !user)
    return res.status(404).json({ error: 'User not found' });

  if (!isBonusAvailable(user.last_bonus_at))
    return res.status(409).json({ error: 'Daily bonus already claimed' });

  const newCredits = user.credits + DAILY_BONUS_AMOUNT;
  const now = new Date().toISOString();

  const { data: updated, error: updateError } = await supabase
    .from('users')
    .update({ credits: newCredits, last_bonus_at: now })
    .eq('id', req.user.id)
    .select('credits')
    .single();

  if (updateError)
    return res.status(500).json({ error: updateError.message });

  res.json({
    credits: updated.credits,
    bonusAmount: DAILY_BONUS_AMOUNT,
    bonusAvailable: false
  });
});

router.get('/history', requireAuth, async (req, res) => {
  const spins = await Spin.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(20);
  res.json({ spins });
});

module.exports = router;