# ArmadaMFG — CS 499 Capstone ePortfolio

CS499 Capstone ePortfolio by Caleb Simpson
presenting enhancements to a single full stack application called ArmadaMFG, across three
categories: software design and engineering, algorithms and data structures, and databases.

## Structure

```
/
├── index.html              The ePortfolio site (GitHub Pages serves this)
├── narratives/             The three milestone narratives (DOCX)
│   ├── CS499_Milestone2_Narrative.docx   Software design & engineering
│   ├── CS499_Milestone3_Narrative.docx   Algorithms & data structures
│   └── CS499_Milestone4_Narrative.docx   Databases
└── enhanced/               The enhanced application source code
    ├── client/             React + Vite frontend (shop, magazine, arcade game)
    └── server/             Node + Express + MongoDB (Mongoose) backend
```

## The artifact

ArmadaMFG is a full stack web platform built for a real CNC manufacturing operation.
The three enhancements take it from prototype to production ready:

1. **Software design & engineering** — JWT auth, bcrypt, input validation middleware,
   centralized error handling, React error boundary, and cart state management.
2. **Algorithms & data structures** — a multi factor relevance ranked search algorithm
   with documented complexity and a 27 test suite.
3. **Databases** — migration from in memory JSON to MongoDB with Mongoose schema
   validation, indexed lookups, a seed script, an auth protected admin write API, and
   parameterized queries. The Milestone 3 search algorithm is preserved as a ranking
   layer on top of MongoDB retrieval.

It also includes **Rail Rat**, a Phaser 3 fingerboard endless runner on its own `/arcade`
route — not a graded artifact, but a demonstration of range.

## Running the enhanced application

The server reads its MongoDB connection string from `MONGODB_URI` in a `.env` file
(copy `server/.env.example` to `server/.env`). If `MONGODB_URI` is left blank, an
in memory MongoDB is started automatically for local development. No install needed.

```
cd enhanced/server
npm install
cp .env.example .env        # optionally set MONGODB_URI to a local or Atlas database
npm start                   # auto seeds from JSON on first boot, serves on :3001

cd enhanced/client
npm install
npm run dev                 # serves the frontend on :5173
```

Run the test suites with `npm test` from `enhanced/server` (uses an in memory MongoDB,
no external database required).

## Code review

The code review video is linked from the live site. It walks through the original code,
analyzes it for weaknesses, and lays out the enhancement plan across all three categories.

## AI Assistance

The tools used in this project (and other personal ones), is a development aid tool I built myself. Not an entire generator like many free and paid AI websites. The stack helps reinforce code and simultaneously teaches me why it prompts changes to my work. It walks through the original code, analyzes it for weakness, and lays out the enhancement plan across all of the following models, ran locally on Odysseus. This method ensures that low power and VRAM usage is stretched to my extent of effort, rather than done for me. As well as warms my bedroom and not someone else's backyard. :)

My hardware includes a Ryzen 5600, 16gb ddr4 and a RTX 3060 ti 8GB. This limitation of VRAM allows me to run a few classes of models, though limited compared to massive industry AI: Text and Code, Vision, Image and Audio. The following models were specifically installed and or used during production.

Code:
Meta Llama 3.1 8B, Mistral NeMo 12B, Qwen3 Coder 30B A3B

Vision:
Qwen2-VL 7B, LLaVA 1.5 7B

Image Generation:
FLUX.1 schnell, Stable Diffusion XL

Video:
CorridorKey, RVM, RIFE, Real-ESRGAN, AnimateDiff, Deforum, Wunjo CE

Audio:
Whisper large-v3, Kokoro TTS, MusicGen Medium
