# PDFusion

**PDFusion** is an all-in-one PDF toolkit designed to simplify PDF management. It provides tools to organize, edit, convert, optimize, and secure PDF documents through a clean, modern, and user-friendly interface.

---

## Features

PDFusion provides **16 PDF operations** across four categories:

### Organize & Edit
- Merge PDF
- Split PDF
- Remove Pages
- Rotate Pages
- Add Page Numbers
- Add Watermark

### Convert to PDF
- JPG/PNG to PDF
- HTML/Markdown to PDF
- Word/Text to PDF

### Convert from PDF
- PDF to JPG/PNG
- Extract Text

### Optimize & Security
- Compress PDF
- Protect PDF
- Unlock PDF
- Sign PDF
- Inspect/Edit Metadata

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, Vite, JavaScript |
| Styling | Tailwind CSS |
| Routing | React Router |
| HTTP Client | Axios |
| Backend | Python, FastAPI |
| API Server | Uvicorn |
| Database | PostgreSQL |
| ORM | SQLAlchemy |
| Migrations | Alembic |
| Authentication | JWT |
| Background Processing | Redis, Celery |
| PDF Processing | pypdf, PyMuPDF, ReportLab |
| Image Processing | Pillow |

---

## Prerequisites

Install the following before setting up the project:

- **Python** and **pip**
- **Node.js** and **npm**
- **PostgreSQL**
- **Git**
- **Visual Studio Code**

**Redis** is also required for background-processing features.

---

## Project Structure

```text
PDFusion/
│
├── client/                 # React + Vite frontend
│   ├── public/
│   ├── src/
│   ├── .env
│   └── package.json
│
├── server/                 # FastAPI backend
│   ├── app/
│   ├── alembic/
│   ├── uploads/
│   ├── outputs/
│   ├── .env
│   ├── .env.example
│   ├── requirements.txt
│   └── alembic.ini
│
├── .gitignore
├── docker-compose.yml
└── README.md
```

---

## Local Development Setup

### 1. Clone the Repository

```bash
git clone <YOUR_REPOSITORY_URL>
cd PDFusion
```

### 2. Backend Setup

Navigate to the `server` directory:

```powershell
cd server
```

Create a Python virtual environment:

```powershell
python -m venv venv
```

Activate the environment:

```powershell
.\venv\Scripts\Activate.ps1
```

Install backend dependencies:

```powershell
pip install -r requirements.txt
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `server` directory (you can copy `server/.env.example` as a starting point) and replace the database password and JWT secret with your own values:

```env
APP_NAME=PDFusion
APP_ENV=development
APP_VERSION=0.7.0

API_PREFIX=/api
HOST=127.0.0.1
PORT=8010

CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173

UPLOAD_DIR=uploads
OUTPUT_DIR=outputs
MAX_FILE_SIZE_MB=50
FILE_TTL_HOURS=24

DATABASE_URL=postgresql+psycopg2://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/pdfusion

REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/1

JWT_SECRET_KEY=YOUR_SECRET_KEY
JWT_ALGORITHM=HS256
JWT_EXPIRE_MINUTES=1440
```

Generate a secure JWT secret using:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Replace `YOUR_SECRET_KEY` with the generated value.

> **Important:** Never commit your actual `.env` file or database password to GitHub.

### 4. PostgreSQL Database Setup

Make sure PostgreSQL is installed and running.

Open PostgreSQL using **SQL Shell (psql)** or another PostgreSQL client and create the database:

```sql
CREATE DATABASE pdfusion;
```

Ensure `DATABASE_URL` in `server/.env` uses a PostgreSQL account with permission to access the `pdfusion` database.

### 5. Run Database Migrations

From the `server` directory, with the virtual environment activated:

```powershell
alembic upgrade head
```

This initializes the database schema.

### 6. Start the Backend Server

```powershell
uvicorn app.main:app --reload --port 8010
```

- **Backend API:** http://127.0.0.1:8010
- **Interactive API Docs (Swagger):** http://127.0.0.1:8010/docs

### 7. Frontend Setup

Open a second terminal at the project root and navigate to the `client` directory:

```powershell
cd client
```

Install dependencies:

```powershell
npm install
```

Create a `.env` file inside the `client` directory:

```env
VITE_API_BASE_URL=http://127.0.0.1:8010/api
```

Start the frontend development server:

```powershell
npm run dev
```

- **Frontend App:** http://localhost:5173

---

## Running the Application

For local development, run the backend and frontend in separate terminals:

| Service | Command | Local URL |
|---|---|---|
| Backend | `uvicorn app.main:app --reload --port 8010` | http://127.0.0.1:8010 |
| Frontend | `npm run dev` | http://localhost:5173 |
| API Docs | Automatically provided by FastAPI | http://127.0.0.1:8010/docs |

> Ensure **PostgreSQL** is running before starting the backend. **Redis** must also be running when using background-processing functionality.

### Optional: Background Processing (Redis & Celery)

To run asynchronous background jobs and scheduled cleanup locally:

1. Start Redis (and optionally PostgreSQL) using Docker Compose:
   ```powershell
   docker compose up -d redis
   ```
2. Start the Celery worker from `server/` (use `--pool=solo` on Windows):
   ```powershell
   celery -A app.celery_app.celery_app worker --loglevel=info --pool=solo
   ```
3. *(Optional)* Start Celery Beat for scheduled hourly cleanup:
   ```powershell
   celery -A app.celery_app.celery_app beat --loglevel=info
   ```

---

## Database Migrations

Apply all pending migrations:

```powershell
alembic upgrade head
```

Check migration history:

```powershell
alembic history
```

---

## Security Notes

- Keep `.env` files private.
- Never commit passwords, JWT secrets, or private credentials.
- Use environment variables for sensitive configuration.
- Validate uploaded files before processing.
- Store uploaded PDF files outside the database.

---

## Development Status

PDFusion is under active development. Individual PDF operations and supporting features are being implemented and tested.
