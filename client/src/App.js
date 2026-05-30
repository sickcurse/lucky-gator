import React, { useState, useEffect, useCallback } from 'react';
import './App.css';

const SYMBOLS = ['🍒', '🍋', '🍊', '🍇', '⭐', '💎', '7️⃣'];
const spin = () => SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
const API = process.env.REACT_APP_API_URL || 'http://localhost:5001';

function App() {
  const [reels, setReels] = useState(['🍒', '🍒', '🍒']);
  const [credits, setCredits] = useState(0);
  const [bet, setBet] = useState(10);
  const [message, setMessage] = useState('Good luck, sugar...');
  const [spinning, setSpinning] = useState(false);
  const [leverPulled, setLeverPulled] = useState(false);

  // Auth state
  const [token, setToken] = useState(localStorage.getItem('token') || null);
  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('login');
  const [authForm, setAuthForm] = useState({ email: '', password: '', username: '' });
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Daily bonus state
  const [bonusAvailable, setBonusAvailable] = useState(false);
  const [bonusAmount, setBonusAmount] = useState(50);
  const [bonusLoading, setBonusLoading] = useState(false);

  // Fetch user on load if token exists
  useEffect(() => {
    if (!token) return;
    fetch(`${API}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        if (data.user) {
          setUser(data.user);
          setCredits(data.user.credits);
          setBonusAvailable(data.user.bonusAvailable ?? false);
          setBonusAmount(data.user.bonusAmount ?? 50);
        } else {
          handleLogout();
        }
      })
      .catch(() => handleLogout());
  }, [token]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setCredits(0);
    setBonusAvailable(false);
  };

  const handleClaimBonus = async () => {
    if (!bonusAvailable || bonusLoading) return;
    setBonusLoading(true);
    try {
      const res = await fetch(`${API}/game/bonus/claim`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.error || 'Bonus unavailable');
        if (res.status === 409) setBonusAvailable(false);
      } else {
        setCredits(data.credits);
        setBonusAvailable(false);
        setMessage(`🎁 Daily bonus! +${data.bonusAmount} credits, sugar!`);
      }
    } catch {
      setMessage('Could not claim bonus');
    } finally {
      setBonusLoading(false);
    }
  };

  const handleAuth = async () => {
    setAuthError('');
    setAuthLoading(true);
    const endpoint = authMode === 'login' ? '/auth/login' : '/auth/register';
    const body = authMode === 'login'
      ? { email: authForm.email, password: authForm.password }
      : { email: authForm.email, password: authForm.password, username: authForm.username };

    try {
      const res = await fetch(`${API}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'Something went wrong');
      } else {
        localStorage.setItem('token', data.token);
        setToken(data.token);
        setUser(data.user);
        setCredits(data.user.credits);
      }
    } catch {
      setAuthError('Could not connect to server');
    } finally {
      setAuthLoading(false);
    }
  };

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

    setTimeout(async () => {
      const newReels = [spin(), spin(), spin()];
      setReels(newReels);
      setSpinning(false);

      let outcome = -bet;
      let msg = "Swamp took your money, baby.";

      if (newReels[0] === newReels[1] && newReels[1] === newReels[2]) {
        outcome = bet * 10 - bet;
        msg = `🔥 JACKPOT BABY! +${bet * 10} credits 🔥`;
      } else if (
        newReels[0] === newReels[1] ||
        newReels[1] === newReels[2] ||
        newReels[0] === newReels[2]
      ) {
        outcome = bet * 2 - bet;
        msg = `Not bad, darlin'. +${bet * 2} credits`;
      }

      setMessage(msg);

      // Sync with server
      try {
        const res = await fetch(`${API}/game/spin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ reels: newReels, bet, outcome })
        });
        const data = await res.json();
        if (data.credits !== undefined) setCredits(data.credits);
      } catch {
        // fallback to local state if server unreachable
        setCredits(prev => prev + outcome);
      }
    }, 1000);
  }, [spinning, credits, bet, token]);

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

  // Auth screen
  if (!token || !user) {
    return (
      <div className="App">
        <h1>🎰 LUCKY GATOR</h1>
        <p className="subtitle">— est. 1989 — bayou's finest —</p>
        <div className="auth-box">
          <div className="auth-tabs">
            <button
              className={authMode === 'login' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => { setAuthMode('login'); setAuthError(''); }}
            >LOGIN</button>
            <button
              className={authMode === 'register' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => { setAuthMode('register'); setAuthError(''); }}
            >REGISTER</button>
          </div>

          {authMode === 'register' && (
            <input
              className="auth-input"
              placeholder="Username"
              value={authForm.username}
              onChange={e => setAuthForm(f => ({ ...f, username: e.target.value }))}
            />
          )}
          <input
            className="auth-input"
            placeholder="Email"
            type="email"
            value={authForm.email}
            onChange={e => setAuthForm(f => ({ ...f, email: e.target.value }))}
          />
          <input
            className="auth-input"
            placeholder="Password"
            type="password"
            value={authForm.password}
            onChange={e => setAuthForm(f => ({ ...f, password: e.target.value }))}
          />

          {authError && <p className="auth-error">{authError}</p>}

          <button
            className="spin-btn"
            onClick={handleAuth}
            disabled={authLoading}
          >
            {authLoading ? '...' : authMode === 'login' ? 'ENTER THE SWAMP' : 'JOIN THE SWAMP'}
          </button>
        </div>
      </div>
    );
  }

  // Game screen
  return (
    <div className="App">
      <div className="top-bar">
        <span className="welcome">👋 {user.username}</span>
        <button className="logout-btn" onClick={handleLogout}>LOGOUT</button>
      </div>
      <h1>🎰 LUCKY GATOR</h1>
      <p className="subtitle">— est. 1989 — bayou's finest —</p>
      <div className="credits">💵 {credits} CREDITS</div>
      <div className="bonus-section">
        {bonusAvailable ? (
          <button
            className="bonus-btn"
            onClick={handleClaimBonus}
            disabled={bonusLoading}
          >
            {bonusLoading ? '...' : `🎁 CLAIM DAILY BONUS (+${bonusAmount})`}
          </button>
        ) : (
          <p className="bonus-claimed">Daily bonus claimed — come back tomorrow, sugar.</p>
        )}
      </div>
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