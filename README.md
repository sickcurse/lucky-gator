# 🎰 Lucky Gator

> *Bayou's finest slot machine — est. 1989*

A full stack slot machine game with user authentication, persistent credits, and spin history logging.

---

## Live Demo

- **Frontend:** https://lucky-gator.vercel.app
- **Backend:** https://lucky-gator-server.onrender.com

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, deployed on Vercel |
| Backend | Node.js, Express, deployed on Render |
| Primary DB | MongoDB Atlas (spin history) |
| SQL DB | Supabase / PostgreSQL (users, credits) |
| Auth | JWT (jsonwebtoken) + bcrypt |

---

## Features

- 🔐 Register, login, and logout with JWT authentication
- 💵 Credits persist across sessions via Supabase
- 🎲 Every spin logged to MongoDB with reels, bet, and outcome
- 🎰 Partial match and jackpot detection
- 🕹️ Lever animation and spacebar support
- 🎁 Daily bonus — 50 free credits once per day (UTC)

---

## Project Structure

```
lucky-gator/
├── client/                   # React frontend
│   ├── src/
│   │   ├── App.js            # Main app, auth + game logic
│   │   └── App.css           # Bayou neon styling
│   └── .env                  # REACT_APP_API_URL
│
└── server/                   # Express backend
    ├── routes/
    │   ├── auth.js           # /auth/register, /auth/login, /auth/me
    │   └── game.js           # /game/spin, /game/history
    ├── models/
    │   └── Spin.js           # Mongoose schema for spin history
    ├── middleware/
    │   └── requireAuth.js    # JWT verification middleware
    └── index.js              # Entry point
```

---

## API Routes

| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ✗ | Create a new account |
| POST | `/auth/login` | ✗ | Login and receive JWT |
| GET | `/auth/me` | ✓ | Get current user |
| POST | `/game/spin` | ✓ | Log spin, sync credits |
| POST | `/game/bonus/claim` | ✓ | Claim daily bonus credits |
| GET | `/game/history` | ✓ | Last 20 spins |

---

## Local Development

### Prerequisites
- Node.js 20+
- MongoDB Atlas account
- Supabase account

### Setup

**1. Clone the repo**
```bash
git clone https://github.com/sickcurse/lucky-gator.git
cd lucky-gator
```

**2. Install server dependencies**
```bash
cd server
npm install
```

**3. Create `server/.env`**
```
MONGO_URI=mongodb+srv://...
SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_KEY=sb_secret_...
JWT_SECRET=your_secret_here
```

**4. Install client dependencies**
```bash
cd ../client
npm install
```

**5. Create `client/.env`**
```
REACT_APP_API_URL=http://localhost:5001
```

**6. Run the server**
```bash
cd server
node index.js
```

**7. Run the client**
```bash
cd client
npm start
```

App runs at `http://localhost:3000`

---

## Database Setup

Run this in the Supabase SQL editor to create the users table:

```sql
create table users (
  id            uuid primary key default gen_random_uuid(),
  email         text unique not null,
  username      text unique not null,
  password_hash text not null,
  credits       integer not null default 100,
  last_bonus_at timestamptz,
  created_at    timestamptz default now()
);
```

Add the daily bonus column (run once on existing databases):

```sql
alter table users add column if not exists last_bonus_at timestamptz;
```

Row Level Security is enabled — the service role key bypasses it on the backend.

---

## Deployment

- **Backend:** Render — set root directory to `server`, add env vars in dashboard
- **Frontend:** Vercel — set root directory to `client`, add `REACT_APP_API_URL` in environment variables

---

## Roadmap

- [ ] Spin history page
- [ ] Leaderboard
- [x] Daily bonus credits
- [ ] Symbol-specific multipliers
- [ ] Jackpot animation

---

*Built with Node.js, React, MongoDB, and Supabase.*
