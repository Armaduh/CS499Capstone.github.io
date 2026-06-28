# ArmadaMFG

The storefront, magazine, and arcade for ArmadaMFG, my CNC fabrication brand. React and Vite on the front, Express and MongoDB on the back. I built this as my CS 499 capstone and kept working on it after, because I actually want to run it.

## What's in here

Three pieces carry the project.

A product catalog and a magazine, both filterable by category with live search. The search is not a plain substring filter. It scores every candidate by where the match lands (a hit in the name beats a hit in the tags, which beats a hit in the body), it rewards matches at the start of a field, and it requires every term in the query to match something before an item shows up at all. The scorer lives in `server/utils/search.js` with its test suite right next to it.

Admin auth with JSON Web Tokens. Logging in returns a signed token, protected routes verify it before doing anything, and the password is bcrypt hashed and compared in constant time so the check does not leak timing. There is one hardcoded admin account for the demo.

A MongoDB data layer through Mongoose, with schema validation on every write. If you do not give it a connection string it starts an in memory database and seeds itself, so a fresh clone runs with nothing installed except the npm packages.

There is also a small Phaser game called Rail Rat on its own `/arcade` route. Endless fingerboard runner, local high score board.

## Stack

Frontend: React 18, Vite, React Router 6, Phaser 3
Backend: Express, Helmet, express rate limit, CORS
Data: MongoDB through Mongoose, with an in memory instance as the local fallback
Auth: JSON Web Tokens, bcrypt

## Running it

From the repo root:

```bash
npm install
cd client && npm install && cd ..
cd server && npm install && cd ..
npm run dev
```

`npm run dev` starts the Vite dev server on port 5173 and the API on port 3001 at the same time. Open http://localhost:5173.

You do not need a database to run this. Leave `MONGODB_URI` unset and the server boots an in memory MongoDB and seeds the catalog on startup. To point it at a real database, local Mongo or an Atlas cluster, copy `server/.env.example` to `server/.env` and fill in `MONGODB_URI`. The `.env` file is gitignored.

The demo admin login is `admin` with the password `armada2025!`.

## Tests

```bash
cd server && npm test
```

That runs the search scoring tests and the database integration tests. Both are self contained and hit no external services.

## Layout

```
client/                 React + Vite
  index.html
  vite.config.js        proxies /api to the server on port 3001
  src/
    main.jsx, App.jsx
    components/          Navbar, Footer, LoadingScreen, ErrorBoundary
    context/            CartContext, cart state for the session
    pages/              Home, Shop, ProductDetail, Magazine, Article, About, Arcade
    game/               FingerboardGame.jsx, the Phaser scene
    styles/

server/
  index.js              Express app: helmet, rate limiting, CORS, route mounting
  db/                   Mongoose connection, models, repositories, seed script
  routes/               products, articles, auth
  middleware/           auth (JWT), validation, error handler
  utils/search.js       relevance scoring
  data/                 products.json and articles.json, the seed data
  tests/                search and database tests
```

## Routes

| Route | What it is |
|---|---|
| `/` | Landing page with featured products and articles |
| `/shop` | Product grid with category tabs and search |
| `/shop/:id` | Product detail with related items |
| `/magazine` | Article grid with category filter |
| `/magazine/:slug` | Full article |
| `/arcade` | The Rail Rat game |
| `/about` | Brand story and capabilities |
