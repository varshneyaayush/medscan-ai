# MedScan AI

MedScan AI is a full-stack medicine-label assistant. It lets authenticated users upload a medicine package image, reads visible text with EasyOCR, retrieves publicly available label information from openFDA, and can optionally use Gemini to present concise answers in English or Hindi.

> **Medical safety:** MedScan AI is informational only. It does not diagnose, prescribe, or replace a doctor or pharmacist. OCR and API results can be incomplete or wrong; users must confirm the exact product, strength, and advice with a qualified professional.

## Features

- Bright, responsive React + Vite interface with light/dark mode
- English and Hindi interface; optional Gemini-generated responses honor the selected language
- Account registration and JWT-protected sessions
- Medicine image upload and EasyOCR extraction
- Medicine lookup with uses, general dosage-label guidance, side effects, warnings, and interactions where available
- openFDA drug-label integration with graceful no-match handling
- Optional Gemini enrichment (works without it)
- Private scan history and saved medicines
- Flask API, SQLAlchemy models, and MySQL-ready database configuration (SQLite fallback for quick local evaluation)

## Architecture

```text
frontend/  React, Vite, Tailwind-ready CSS design system, Axios
backend/   Flask, JWT, SQLAlchemy, EasyOCR, openFDA, optional Gemini
MySQL      User and scan records (via DATABASE_URL)
```

## Quick start

### 1. Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate          # Windows PowerShell
pip install -r requirements.txt
copy .env.example .env
python run.py
```

For MySQL, create the database and set this in `backend/.env`:

```sql
CREATE DATABASE medscan_ai CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```env
DATABASE_URL=mysql+pymysql://YOUR_USER:YOUR_PASSWORD@localhost:3306/medscan_ai
GEMINI_API_KEY=your_key_optional
```

`db.create_all()` creates the tables at startup. For a production deployment, replace this convenience setup with Alembic migrations, a WSGI server, HTTPS, managed secrets, and a configured object store.

### 2. Frontend

```bash
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`. The default API URL is `http://localhost:5000/api`.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current user |
| POST | `/api/medicines/scan` | OCR + label lookup (`image`, `language`) |
| GET | `/api/medicines/search?q=` | Search by name |
| GET | `/api/medicines/history` | Private history |
| PATCH | `/api/medicines/:id/save` | Toggle saved scan |

## Notes on external services

- **openFDA** is free and does not require a key for low-volume drug-label lookups. Coverage depends on the medicine and its market.
- **Gemini** is optional. Put a valid API key in the backend `.env`; the app stays functional without it.
- **EasyOCR** downloads its recognition model the first time it runs. This may take a moment and needs an internet connection on that first run.

## Production checklist

- Set unique long `SECRET_KEY` and `JWT_SECRET_KEY` values.
- Restrict `CORS_ORIGINS` to your deployed frontend URL.
- Set rate limits, upload malware scanning, observability, and database backups.
- Never present the output as a diagnosis or personalized dosage instruction.
