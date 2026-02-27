# ⚽ Soccer Player Profile — Full-Stack Demo

A **modular, production-structured** full-stack application that displays a soccer player's profile page with season stats, career totals, and AI-powered insights.

| Layer | Tech | 
|-------|------|
| Frontend | React 18 + TypeScript, Vite, Tailwind CSS, Axios |
| Backend | FastAPI (Python), Pydantic v2, python-dotenv |
| AI | Generic placeholder service (swap in OpenAI / Gemini / etc.) |

---

## 📂 Project Structure

```
project-root/
├── frontend/                   # React + TypeScript SPA
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── main.tsx            # Entry point
│       ├── App.tsx             # Root component
│       ├── index.css           # Tailwind + base styles
│       ├── pages/
│       │   └── PlayerProfilePage.tsx
│       ├── components/
│       │   ├── PlayerHeader.tsx
│       │   ├── SeasonSelector.tsx
│       │   ├── StatsTable.tsx
│       │   ├── AIInsights.tsx
│       │   ├── LoadingSpinner.tsx
│       │   └── ErrorBox.tsx
│       ├── services/
│       │   └── api.ts          # Axios API client
│       ├── types/
│       │   └── player.ts       # Shared TS interfaces
│       └── utils/
│           └── format.ts       # Pure helper functions
├── backend/                    # FastAPI Python API
│   ├── requirements.txt
│   ├── .env.example
│   ├── app/
│   │   ├── main.py             # FastAPI app + CORS + exception handlers
│   │   ├── api/v1/
│   │   │   ├── api_router.py   # Aggregated v1 router
│   │   │   └── routes/
│   │   │       ├── player.py   # GET /player/{id}
│   │   │       └── process.py  # POST /process
│   │   ├── core/
│   │   │   ├── config.py       # Env-based settings
│   │   │   ├── logging_config.py
│   │   │   └── exceptions.py   # Custom exception classes
│   │   ├── schemas/
│   │   │   ├── player_schema.py
│   │   │   └── process_schema.py
│   │   ├── services/
│   │   │   ├── player_service.py
│   │   │   └── ai_service.py   # Placeholder AI (replaceable)
│   │   └── utils/
│   │       └── helpers.py
│   └── data/
│       └── player_stats.json   # Sample data (2 players, 3 seasons each)
├── .gitignore
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites

- **Python 3.11+**
- **Node.js 18+** (with npm)

### 1. Backend

```bash
# Navigate to backend
cd backend

# Create & activate virtual environment
python -m venv .venv

# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy env file and edit if needed
copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux

# Run the server
uvicorn app.main:app --reload --port 8000
```

The API is now live at **http://localhost:8000**.  
Interactive docs: **http://localhost:8000/docs**

### 2. Frontend

```bash
# Navigate to frontend (new terminal)
cd frontend

# Install dependencies
npm install

# Copy env file
copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux

# Start dev server
npm run dev
```

The app is now live at **http://localhost:5173**.

---

## 🧪 Sample API Requests & Responses

### GET player profile

```bash
curl http://localhost:8000/api/v1/player/1
```

**Response (200):**
```json
{
  "player_id": "1",
  "name": "Marcus Rivera",
  "nationality": "Spain",
  "date_of_birth": "1995-03-12",
  "position": "Forward",
  "current_team_id": "101",
  "current_team_name": "FC Barcelona",
  "headshot_url": "https://this-url-does-not-exist.example.com/broken-headshot.png",
  "seasons": [
    {
      "season": "2022-23",
      "team_id": "101",
      "team_name": "FC Barcelona",
      "appearances": 34,
      "goals": 28,
      "assists": 9,
      "yellow_cards": 5,
      "red_cards": 0,
      "minutes": 2890,
      "shots": 112,
      "xg": 24.3
    },
    ...
  ]
}
```

### GET player not found

```bash
curl http://localhost:8000/api/v1/player/999
```

**Response (404):**
```json
{
  "detail": "Player with id '999' not found"
}
```

### POST process — AI insights

```bash
curl -X POST http://localhost:8000/api/v1/process \
  -H "Content-Type: application/json" \
  -d '{
    "type": "player_insights",
    "payload": {
      "player_id": "1",
      "seasons": [
        {"season":"2022-23","goals":28,"assists":9,"appearances":34,"minutes":2890,"yellow_cards":5,"red_cards":0,"shots":112,"xg":24.3,"team_id":"101","team_name":"FC Barcelona"},
        {"season":"2023-24","goals":22,"assists":11,"appearances":30,"minutes":2610,"yellow_cards":3,"red_cards":1,"shots":95,"xg":20.1,"team_id":"101","team_name":"FC Barcelona"},
        {"season":"2024-25","goals":18,"assists":7,"appearances":25,"minutes":2105,"yellow_cards":4,"red_cards":0,"shots":78,"xg":16.8,"team_id":"101","team_name":"FC Barcelona"}
      ]
    }
  }'
```

**Response (200):**
```json
{
  "type": "player_insights",
  "insights": {
    "career_totals": {
      "appearances": 89,
      "goals": 68,
      "assists": 27,
      "yellow_cards": 12,
      "red_cards": 1,
      "minutes": 7605,
      "shots": 285,
      "xg": 61.2
    },
    "career_best_season": {
      "season": "2022-23",
      "goals": 28,
      "assists": 9,
      "appearances": 34,
      "caveats": []
    },
    "per_90_stats": [
      { "season": "2022-23", "goals_per_90": 0.87, "minutes": 2890 },
      { "season": "2023-24", "goals_per_90": 0.76, "minutes": 2610 },
      { "season": "2024-25", "goals_per_90": 0.77, "minutes": 2105 }
    ]
  },
  "message": "Career best season: 2022-23 — 28 goals. Career totals: 68 goals, 27 assists in 89 appearances."
}
```

---

## 🔑 Environment Variables

### Backend (`backend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `HOST` | `0.0.0.0` | Server bind address |
| `PORT` | `8000` | Server port |
| `DEBUG` | `true` | Enable debug logging |
| `CORS_ORIGINS` | `http://localhost:3000,http://localhost:5173` | Allowed CORS origins |
| `AI_PROVIDER` | `placeholder` | AI provider identifier |
| `AI_API_KEY` | _(empty)_ | API key for AI provider |

### Frontend (`frontend/.env`)

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:8000` | Backend base URL |

---

## 🔮 Future Extensions

- **Real AI Provider** — Swap `ai_service.py` for OpenAI / Gemini / Anthropic by reading `AI_PROVIDER` + `AI_API_KEY` from env vars.
- **Router** — Add `react-router-dom` for multi-page navigation (team pages, player search).
- **Database** — Replace JSON files with PostgreSQL + SQLAlchemy / Prisma.
- **Authentication** — Add JWT-based auth for admin features.
- **Testing** — Add `pytest` for backend, `vitest` for frontend.
- **Docker** — Add `docker-compose.yml` for one-command startup.
- **Advanced Stats** — Heatmaps, pass networks, xG timeline charts.

---

## 📝 Run Checklist

```bash
# Terminal 1 — Backend
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend
cd frontend
npm install
copy .env.example .env
npm run dev

# Test
curl http://localhost:8000/api/v1/player/1
curl http://localhost:8000/health
```

Open **http://localhost:5173** in your browser to see the player profile page.
