import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣'];
const spin = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];

function App() {
  const [reels, setReels] = useState(['🍒', '🍒', '🍒']);
  const [credits, setCredits] = useState(100);
  const [bet, setBet] = useState(10);
  const [message, setMessage] = useState('Good luck, sugar...');
  const [spinning, setSpinning] = useState(false);
  const [leverPulled, setLeverPulled] = useState(false);

  const handleSpin = useCallback(() => {
    if (spinning) return;
    if (credits < bet) {
      setMessage("You're broke, honey.");
      return;
    }
    setLeverPulled(true);
    setTimeout(() => setLeverPulled(false), 600);
    setSpinning(true);
    setMessage('...');
    setCredits(prev => prev - bet);
    setTimeout(() => {
      const newReels = [spin(), spin(), spin()];
      setReels(newReels);
      setSpinning(false);
      if (newReels[0] === newReels[1] && newReels[1] === newReels[2]) {
        const winAmount = bet * 10;
        setCredits(prev => prev + winAmount);
        setMessage(`🔥 JACKPOT BABY! +${winAmount} credits 🔥`);
      } else if (
        newReels[0] === newReels[1] ||
        newReels[1] === newReels[2] ||
        newReels[0] === newReels[2]
      ) {
        const winAmount = bet * 2;
        setCredits(prev => prev + winAmount);
        setMessage(`Not bad, darlin'. +${winAmount} credits`);
      } else {
        setMessage("Swamp took your money, baby.");
      }
    }, 1000);
  }, [spinning, credits, bet]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        handleSpin();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleSpin]);

  return (
    <div className="App">
      <h1>🎰 LUCKY GATOR</h1>
      <p className="subtitle">— est. 1989 — bayou's finest —</p>
      <div className="credits">💵 {credits} CREDITS</div>
      <div className="machine-wrapper">
        <div className="machine">
          <div className="reels">
            {reels.map((symbol, i) => (
              <div key={i} className={`reel ${spinning ? 'spinning' : ''}`}>
                {symbol}
              </div>
            ))}
          </div>
        </div>
        <div className="lever-wrapper">
          <div className="lever-ball" onClick={handleSpin} />
          <div className={`lever-arm ${leverPulled ? 'pulled' : ''}`} />
          <div className="lever-base" />
        </div>
      </div>
      <div className="message">{message}</div>
      <div className="bet-controls">
        <button onClick={() => setBet(prev => Math.max(5, prev - 5))}>−</button>
        <span>BET: {bet}</span>
        <button onClick={() => setBet(prev => Math.min(50, prev + 5))}>+</button>
      </div>
      <button
        className="spin-btn"
        onClick={handleSpin}
        disabled={spinning}
      >
        {spinning ? 'SPINNING...' : 'PULL & SPIN'}
      </button>
      <p className="spacebar-hint">[ SPACEBAR TO SPIN ]</p>
    </div>
  );
}

export default App;