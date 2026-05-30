const DAILY_BONUS_AMOUNT = 50;

function isBonusAvailable(lastBonusAt) {
  if (!lastBonusAt) return true;
  const lastDate = new Date(lastBonusAt).toISOString().slice(0, 10);
  const today = new Date().toISOString().slice(0, 10);
  return lastDate < today;
}

module.exports = { DAILY_BONUS_AMOUNT, isBonusAvailable };
