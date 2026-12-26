# AdScope — Advertising Research & Analysis Platform

**AdScope** is a full-stack competitor advertising intelligence platform designed as a modern SaaS dashboard (and suitable as a final-year B.Sc Computer Science project). It helps researchers collect advertisements from **permitted sources**, organize and search creatives, run **NLP-based marketing message analysis** via a Python microservice, compare competitor brands, separate **measured data** from **AI/NLP interpretations**, and export formatted **PDF reports**.

---

## Architecture Overview

```text
e:\project/
├── client/                  # React 18 + Vite + Tailwind CSS + Chart.js
│   └── src/
│       ├── components/      # Layout, StatCard, Modal, Badge, AdFormModal
│       ├── context/         # AuthContext (JWT), ToastContext
│       ├── pages/           # Auth, Dashboard, Collection, Library, Analysis,
│       │                    # Competitors, Insights, Reports, Settings
│       ├── services/        # Axios API client with JWT interceptor
│       └── utils/           # Chart.js setup & constants
├── server/                  # Node.js + Express + Mongoose + JWT + bcrypt + PDFKit
│   ├── uploads/             # Stored advertisement creative images
│   ├── .env.example         # Environment variable template
│   └── src/
│       ├── config/          # env.js, db.js (MongoDB + optional in-memory fallback)
│       ├── models/          # User, Project, Competitor, Advertisement,
│       │                    # AnalysisActivity, Report
│       ├── middleware/      # JWT auth, Multer upload, validation, error handler
│       ├── services/        # Python NLP client, PDFKit generator, public API importer
│       ├── controllers/     # REST API controllers for all modules
│       ├── routes/          # Modular Express route definitions
│       └── utils/           # CSV parser, activity logger, sample seed data
└── analysis-service/        # Python Flask NLP Analysis Microservice
    ├── app.py               # REST endpoints: /health, /analyze, /analyze/batch, /insights
    ├── analyzer.py          # TF-IDF Multinomial Naive Bayes classifier + extraction pipeline
    ├── requirements.txt     # Flask & flask-cors
    └── sample_ads.csv       # Ready-to-import CSV template
```

### Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React.js (Vite), Tailwind CSS, React Router, Chart.js (`react-chartjs-2`), Lucide Icons, Axios |
| Backend API | Node.js, Express.js, Mongoose, Helmet, CORS, express-validator, Multer, csv-parse |
| Database | MongoDB (local or MongoDB Atlas) + optional embedded `mongodb-memory-server` dev fallback |
| Authentication | JWT (`jsonwebtoken`) & password hashing (`bcryptjs`) |
| Analysis Engine | Python 3 + Flask (`TF-IDF + Multinomial Naive Bayes` classifier, sentiment & entity extractors) |
| PDF Reports | PDFKit (vector bar charts, comparison tables, multi-page footers) |

---

## Key Features & Modules

1. **Authentication & Protected Routes** — Register, login, logout, bcrypt password hashing, JWT middleware.
2. **Dashboard** — KPI cards (ads collected, competitor brands, active research projects, NLP coverage), category & platform Chart.js visualizations, recent ads table, top marketing messages, recent analysis activity, Research Projects CRUD modal, and live DB/Python engine health indicators.
3. **Advertisement Collection (Permitted Sources Only)**
   - Manual entry with creative image upload (PNG, JPG, WEBP, GIF up to 6 MB)
   - Bulk CSV import + downloadable CSV template
   - Official Meta Ad Library API importer (requires your own developer token) & custom permitted JSON REST API importer
   - Manual advertisement URL reference logger
4. **Advertisement Library** — Full-text search, brand/platform/category/date filters, sorting, table & card grid views, detail modal, edit, delete, and one-click NLP analysis.
5. **NLP Advertisement Analysis** — Analyzes headline (clarity score, power words, hooks), main ad copy (readability, length, TF-IDF keywords, sentiment), CTA classification & strength, promotional offers, product benefits, target audience indicators, creative format, and marketing message category with probability scores. Includes both **Saved Ads** and **Live Copy Tester** modes plus **Batch Analysis**.
6. **Competitor Analysis** — Create/edit/delete competitor profiles, auto-link or manually associate ads, compare 2+ brands side-by-side (comparison matrix, message category bar chart, creative format mix, activity over time line chart).
7. **Insights & Analytics** — Clearly distinguishes **Measured Data** (blue badges — exact database counts/frequencies) from **AI / NLP Interpretations** (violet badges — automated insights with evidence & confidence labels).
8. **PDF Reports** — Generate and download *Competitor Analysis*, *Advertisement Summary*, and *Brand Comparison* PDF reports with charts, matrices, and executive notes.
9. **Settings** — Update user profile, change password (bcrypt verified), and persist application preferences in MongoDB.

---

## Prerequisites

- **Node.js** (LTS v18+ recommended; verified with v26)
- **Python 3.10+** (verified with Python 3.14)
- **MongoDB** (either a local MongoDB instance, a free **MongoDB Atlas** cluster URI, **or** use the included `USE_IN_MEMORY_DB=true` fallback for instant local demos)

---

## Setup Instructions

### 1. Configure Environment Variables

Copy the example environment file in `server/`:

```powershell
Copy-Item server\.env.example server\.env
```

Edit `server\.env` and set your values (never commit `.env` to Git):

```env
PORT=5000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/adscope
USE_IN_MEMORY_DB=true
JWT_SECRET=<generate-a-long-random-hex-secret>
JWT_EXPIRES_IN=7d
PYTHON_SERVICE_URL=http://127.0.0.1:8000
META_AD_LIBRARY_ACCESS_TOKEN=
```

> **Note:** When `USE_IN_MEMORY_DB=true`, if no local MongoDB server is reachable at `MONGODB_URI`, the backend automatically boots an embedded in-memory MongoDB instance so you can test immediately. Data in memory resets when the server stops — for persistent storage, connect local MongoDB or MongoDB Atlas and set `USE_IN_MEMORY_DB=false`.

### 2. Install Dependencies

```powershell
# Backend
cd e:\project\server
npm install

# Frontend
cd e:\project\client
npm install

# Python NLP Service
cd e:\project\analysis-service
python -m pip install -r requirements.txt
```

### 3. Run All Three Services

Open **three terminals**:

**Terminal 1 — Python NLP Analysis Service (`http://127.0.0.1:8000`)**
```powershell
cd e:\project\analysis-service
python app.py
```

**Terminal 2 — Backend REST API (`http://localhost:5000`)**
```powershell
cd e:\project\server
npm run dev
```

**Terminal 3 — Frontend React App (`http://localhost:5173`)**
```powershell
cd e:\project\client
npm run dev
```

Open **http://localhost:5173** in your browser!

### 4. Loading Sample Data (Optional for Demo/Viva)

You have two options:
- **In the UI:** Register an account, then click **"Load Sample Dataset"** on the empty Dashboard to populate 4 sample competitor brands, 2 research projects, and 16 realistic advertisements automatically analyzed by the Python NLP engine.
- **Via CLI (persistent MongoDB):**
  ```powershell
  cd e:\project\server
  npm run seed
  ```
  (Creates/uses `demo@adscope.app` — override with `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` env vars.)

You can also test CSV import directly using [`analysis-service/sample_ads.csv`](analysis-service/sample_ads.csv).

---

## REST API Overview

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register new researcher account |
| `POST` | `/api/auth/login` | Login & receive JWT token |
| `GET` | `/api/auth/me` | Get authenticated user profile |
| `POST` | `/api/auth/logout` | Confirm logout |
| `GET` | `/api/dashboard/overview` | KPIs, distributions, recent ads, activity & engine health |
| `GET/POST/PUT/DELETE` | `/api/projects` | Manage active research projects |
| `GET/POST/PUT/DELETE` | `/api/ads` | Full CRUD + search, filter, sort, pagination, image upload |
| `GET` | `/api/ads/csv-template` | Download sample CSV import template |
| `POST` | `/api/ads/import/csv` | Bulk import advertisements from CSV |
| `POST` | `/api/ads/import/public-api` | Import from Meta Ad Library API or permitted JSON API |
| `GET` | `/api/analysis/status` | Check Python NLP microservice health |
| `POST` | `/api/analysis/preview` | Live NLP analysis without saving |
| `POST` | `/api/analysis/batch` | Batch analyze stored ads |
| `POST` | `/api/analysis/:id` | Analyze a single stored advertisement |
| `GET/POST/PUT/DELETE` | `/api/competitors` | Manage competitor brand profiles |
| `POST` | `/api/competitors/:id/associate` | Link advertisements to a competitor profile |
| `GET` | `/api/competitors/compare?brands=A,B` | Compare 2+ brands across metrics & timeline |
| `GET` | `/api/insights` | Measured dataset stats + AI/NLP interpretations |
| `GET/POST/DELETE` | `/api/reports` | Create and list saved research reports |
| `GET` | `/api/reports/:id/pdf` | Generate & download formatted PDF report |
| `PUT` | `/api/settings/profile` | Update profile details |
| `PUT` | `/api/settings/password` | Change password (verifies current password) |
| `PUT` | `/api/settings/preferences` | Save user application preferences |

---

## Python NLP Analysis Engine Details

Located in `analysis-service/analyzer.py`, the engine runs as an independent Flask microservice using pure Python (zero heavy binary compilation issues on Python 3.14):

1. **Marketing Message Classifier:** Custom **TF-IDF weighted Multinomial Naive Bayes** classifier with unigram/bigram tokenization, stopword filtering, Laplace smoothing, and temperature-scaled softmax probabilities across 8 categories:
   - *Promotional / Discount*
   - *Product Launch / Innovation*
   - *Social Proof / Trust*
   - *Urgency / Scarcity*
   - *Educational / Value-Driven*
   - *Brand Storytelling*
   - *Comparison / Competitive*
   - *Seasonal / Event*
2. **Sentiment Analysis:** Lexicon polarity scoring with negation window inversion and intensifier weighting.
3. **Structured Extraction:** Regex + semantic pattern detectors for headline hooks/power words, CTA intent & urgency, discounts/free trials/BOGO/bundles, product benefits, target audience indicators, and creative formats.
4. **Measured vs. Interpreted Separation:** The `/insights` endpoint returns exact database aggregations (`measuredData`) separately from automated narrative interpretations (`aiInterpretations`), each citing its evidence count and confidence level.

---

## Ethical & Compliance Notice

AdScope strictly avoids unauthorized web scraping, CAPTCHA bypassing, or violating platform terms of service. Data ingestion is limited to:
- Official public APIs with user-supplied credentials (e.g., Meta Ad Library API)
- Authorized public JSON feeds
- User-uploaded CSV datasets
- Manually curated ad entries and URLs

---

## License

Built for educational and research purposes (Final-Year B.Sc Computer Science Project).
