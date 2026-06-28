# ArmadaMFG — v1 Source

Full-stack web application. React + Vite frontend, Express backend, JSON seed data.

## Stack

- **Frontend**: React 18, Vite, React Router v6, Phaser 3
- **Backend**: Express, Helmet, express-rate-limit, CORS
- **Data**: JSON seed files (v1 — PostgreSQL + Prisma in v2)

## Setup

### 1. Copy these files into your armadamfg folder

Merge this folder with your existing `C:\dev\armadamfg` directory.

### 2. Delete the default Vite files

Inside `client/src/`, delete:
- `App.css`
- `index.css`
- `assets/` folder

### 3. Install dependencies

```bash
# From C:\dev\armadamfg root:
npm install

# From client/:
cd client && npm install

# From server/:
cd ../server && npm install
```

### 4. Run

```bash
# From the root C:\dev\armadamfg:
npm run dev
```

This starts both the Vite dev server (port 5173) and the Express API (port 3001) concurrently.

Open http://localhost:5173

## Project Structure

```
armadamfg/
├── package.json          ← root, runs both with concurrently
├── client/               ← React + Vite
│   ├── index.html
│   ├── vite.config.js    ← proxies /api to :3001
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── styles/globals.css
│       ├── components/
│       │   ├── LoadingScreen.jsx
│       │   ├── Navbar.jsx
│       │   └── Footer.jsx
│       ├── pages/
│       │   ├── Home.jsx
│       │   ├── Shop.jsx
│       │   ├── ProductDetail.jsx
│       │   ├── Magazine.jsx
│       │   ├── Article.jsx
│       │   └── About.jsx
│       └── game/
│           └── FingerboardGame.jsx
└── server/
    ├── index.js          ← Express app (helmet, rate-limit, CORS)
    ├── routes/
    │   ├── products.js
    │   └── articles.js
    └── data/
        ├── products.json
        └── articles.json
```

## Pages

| Route | Page |
|---|---|
| `/` | Landing — hero, game, featured products & articles |
| `/shop` | Product grid with category tabs and search |
| `/shop/:id` | Product detail with related products |
| `/magazine` | Article grid with category filter |
| `/magazine/:slug` | Full article read |
| `/about` | Brand story and capabilities |

## v1 Architecture Notes (for code review)

This is the pre-enhancement version. Deliberate architectural gaps include:
- JSON flat files instead of PostgreSQL
- Linear array search, no relevance scoring
- No auth / user accounts
- No pagination on API responses
- All component CSS inline (no CSS modules)
- No code splitting (Phaser loaded in main bundle)
- Game uses create/destroy pattern instead of object pooling
- Game uses boolean state flags instead of a state machine
