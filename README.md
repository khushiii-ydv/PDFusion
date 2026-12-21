# PDFusion — All-in-One PDF Toolkit

**PDFusion** is a modern, responsive, full-stack **web application** for managing PDF documents from one centralized dashboard. Built with **React**, **FastAPI**, **PostgreSQL**, **Redis**, and **Celery**, it lets users upload, preview, organize, edit, convert, compress, sign, and secure PDF files directly through a web browser with real server-side document processing.

> **Compatibility:** PDFusion runs in modern **Windows browsers** (Google Chrome, Microsoft Edge, and Mozilla Firefox) during local development, with Windows-friendly PowerShell setup commands and Celery configuration (`--pool=solo`).

---

## Features

PDFusion provides **16 fully functional PDF operations** across four categories, alongside user authentication, a searchable dashboard, and processing history.

### Organize & Edit PDF (6 Operations)
| Operation | Description |
|---|---|
| **Merge PDF** | Combine multiple PDF documents into one file in any drag-and-drop order. |
| **Split PDF** | Extract custom page ranges (e.g., `1-3, 5, 7-9`) or split every page into separate PDFs packaged as a ZIP archive. |
| **Remove Pages** | Visually select unwanted page thumbnails and delete them while preventing removal of all pages. |
| **Rotate Pages** | Rotate selected pages or the entire document by 90°, 180°, or 270° with live orientation previews. |
| **Add Page Numbers** | Insert customizable numbering (starting page, starting value, 6 positions, font size, and format). |
| **Add Watermark** | Apply text or image watermarks with opacity, position, rotation, and all/selected page controls. |

### Convert to PDF (3 Operations)
| Operation | Description |
|---|---|
| **JPG / PNG to PDF** | Upload and reorder multiple JPG/PNG images with page size, orientation, and margin controls. |
| **HTML / Markdown to PDF** | Paste or write HTML or Markdown in the built-in editor and export sanitized, formatted PDFs (unsafe tags and external resources blocked). |
| **Word / Text to PDF** | Convert `.docx` documents (via LibreOffice when installed, or built-in `python-docx` + ReportLab fallback) and `.txt` files into clean PDFs. |

### Convert from PDF (2 Operations)
| Operation | Description |
|---|---|
| **PDF to JPG / PNG** | Render every PDF page as PNG or JPG images at 150, 200, or 300 DPI inside a downloadable ZIP archive. |
| **Extract Text** | Pull selectable text page by page for copying to the clipboard or downloading as `.txt`, with automatic detection for scanned/image-only PDFs. |

### Optimize & Security (5 Operations)
| Operation | Description |
|---|---|
| **Compress PDF** | Optimize file size with Low, Medium, or High presets (Ghostscript when installed, or PyMuPDF fallback). Displays original size, output size, and reduction percentage, and never claims reduction if the output is larger. |
| **Protect PDF** | Encrypt PDFs with AES-256 passwords, confirmation checks, and printing, copying, and editing permission flags. |
| **Unlock PDF** | Decrypt password-protected PDFs when the valid password is supplied (no password cracking or password logging). |
| **Sign PDF** | Draw, type, or upload a signature image, resize it, and drag it onto any PDF page preview (visible signature placement, not cryptographic PKI signing). |
| **Inspect / Edit Metadata** | Read and update PDF Title, Author, Subject, and Keywords, then download the updated document. |

### Platform Capabilities
- Centralized dashboard with live tool search, category filters, and quick file upload suggestions.
- User registration, login, logout, and persistent JWT-based sessions.
- Private processing history with job status tracking, downloads, and record deletion.
- Asynchronous background processing and scheduled hourly cleanup via Redis and Celery.

---

## File Upload, Validation, Preview & Downloads

### Supported File Types & Limits
| Tool / Input | Accepted Formats | Default Max Size |
|---|---|---|
| PDF Operations (Merge, Split, Remove, Rotate, Numbers, Watermark, PDF→Images, Extract Text, Compress, Protect, Unlock, Sign, Metadata) | `.pdf` | 50 MB per file |
| JPG / PNG to PDF | `.jpg`, `.jpeg`, `.png` | 50 MB per image |
| Word / Text to PDF | `.docx`, `.txt` | 50 MB per file |
| Watermark Image / Uploaded Signature | `.png`, `.jpg`, `.jpeg` | 10 MB per image |
| HTML / Markdown to PDF | HTML or Markdown text in editor | Request-based |

> The general upload limit is configurable through `MAX_FILE_SIZE_MB` in `server/.env`.

### Validation & Security Checks
PDFusion validates files on **both the client and server** before processing:
- **Type & Extension Checks:** Only extensions and MIME types supported by each tool are accepted.
- **Magic-Byte Signature Verification:** Leading file bytes are inspected for PDF (`%PDF-`), PNG, JPEG, and DOCX (`PK\x03\x04`) headers to reject renamed or spoofed files.
- **Empty & Oversized File Rejection:** 0-byte files (`400 Bad Request`) and oversized files (`413 Request Entity Too Large`) are blocked immediately.
- **Document Integrity Checks:** Corrupted PDFs, encrypted PDFs on non-unlock tools, invalid page ranges, password mismatches, and delete-all page requests return structured error messages.
- **Sanitization & Privacy:** HTML input is stripped of unsafe elements (such as `<script>`, `<iframe>`, `<object>`, `<embed>`, and `<svg>`) with external resource loading disabled. PDF passwords are processed in memory and are never logged or stored.

### Preview & Visual Interaction
- **Drag-and-Drop Uploading:** Drop files onto any upload zone or click to browse, with clear inline validation feedback.
- **Live PDF.js Preview:** Inspect single pages with pagination and zoom controls, or switch to a thumbnail grid view.
- **Visual Selection & Reordering:** Select page thumbnails for removal/rotation (with live rotated previews), drag-and-drop reorder PDFs or images via `dnd-kit`, and drag/resize signatures directly over the target PDF page.
- **Metadata & Image Previews:** Image thumbnails display before JPG/PNG-to-PDF conversion, and existing PDF metadata auto-populates when uploaded.

### Downloads & Output Files
- **PDF Outputs (`.pdf`):** Merge, single-range Split, Remove Pages, Rotate, Page Numbers, Watermark, JPG/PNG→PDF, HTML/Markdown→PDF, Word/Text→PDF, Compress, Protect, Unlock, Sign, and Metadata updates.
- **ZIP Archives (`.zip`):** Multi-range or every-page Split PDF exports and PDF-to-JPG/PNG page image exports.
- **Plain Text (`.txt`):** Extracted text downloads directly as `.txt` or can be copied to the clipboard.
- **Safe Filenames & Cleanup:** Servers return sanitized download filenames via the `Content-Disposition` header and automatically delete temporary uploads and processed outputs after delivery (or after `FILE_TTL_HOURS` for stored async job outputs).

---

## Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6, JavaScript, Tailwind CSS, React Router, Axios, Lucide React |
| PDF Preview & DnD | PDF.js (`pdfjs-dist`), `dnd-kit` |
| Backend | Python, FastAPI, Uvicorn, Pydantic |
| Database & ORM | PostgreSQL, SQLAlchemy 2.0, Alembic |
| Authentication | JWT (`PyJWT`), Argon2 password hashing (`pwdlib`) |
| Background Processing | Redis, Celery |
| Document Processing | pypdf, PyMuPDF, ReportLab, Pillow, python-docx, Markdown, Bleach, xhtml2pdf |
| Optional Native Tools | LibreOffice (enhanced `.docx` layout), Ghostscript (enhanced PDF compression) |

---

## Prerequisites & Windows Compatibility

PDFusion runs smoothly on **Windows 10 / 11** and is accessed through standard **Windows browsers** (Chrome, Edge, or Firefox).

Install the following before running locally:

- **Python 3.11+** (tested with Python 3.13) and **pip**
- **Node.js 18+** (tested with Node.js 22) and **npm**
- **PostgreSQL** (required for authentication and processing history)
- **Git** and **Visual Studio Code**
- **Redis** or **Docker Desktop** *(optional — required only for asynchronous background jobs via Celery)*

> **Note:** `LibreOffice` and `Ghostscript` are optional. If they are not installed on Windows, PDFusion automatically falls back to `python-docx` + ReportLab (for `.docx` → PDF) and PyMuPDF (for PDF compression).

---

## Project Structure

```text
PDFusion/
│
├── client/                  # React + Vite frontend
│   ├── public/
│   ├── src/
│   ├── .env                 # Local frontend config (ignored by Git)
│   ├── .env.example         # Safe frontend env template
│   ├── package.json
│   └── vite.config.js
│
├── server/                  # FastAPI backend
│   ├── alembic/             # Database migrations
│   ├── app/
│   │   ├── api/             # REST route handlers
│   │   ├── models/          # SQLAlchemy models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── services/        # PDF processing services
│   │   ├── utils/           # Validation, auth, file handling, cleanup
│   │   └── workers/         # Celery background tasks
│   ├── uploads/             # Temporary upload storage (ignored by Git)
│   ├── outputs/             # Temporary output storage (ignored by Git)
│   ├── .env                 # Local backend config (ignored by Git)
│   ├── .env.example         # Safe backend env template
│   ├── alembic.ini
│   └── requirements.txt
│
├── .gitignore
├── docker-compose.yml       # Local PostgreSQL & Redis containers
└── README.md
```

---

## Installation & Local Setup (Separate Terminals)

Clone the repository first:

```powershell
git clone <YOUR_REPOSITORY_URL>
cd PDFusion
```

### Terminal 1 — Backend Setup & Server (`server/`)

1. Navigate to the `server` folder:
   ```powershell
   cd server
   ```

2. Create and activate a Python virtual environment:
   ```powershell
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   ```
   > **Windows PowerShell tip:** If script execution blocks `Activate.ps1`, run this once for the current terminal session:
   > ```powershell
   > Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   > ```
   > Or skip activation and invoke `.\venv\Scripts\python.exe -m ...` directly.

3. Install Python dependencies:
   ```powershell
   pip install -r requirements.txt
   ```

4. Create `server/.env` from the template and replace placeholder values with your own PostgreSQL password and JWT secret:
   ```powershell
   Copy-Item .env.example .env
   ```
   Generate a secure `JWT_SECRET_KEY`:
   ```powershell
   python -c "import secrets; print(secrets.token_urlsafe(32))"
   ```

5. Ensure PostgreSQL is running and create the database (in `psql` / SQL Shell or pgAdmin):
   ```sql
   CREATE DATABASE pdfusion;
   ```

6. Apply database migrations:
   ```powershell
   alembic upgrade head
   ```

7. Start the FastAPI server on port `8010`:
   ```powershell
   uvicorn app.main:app --reload --port 8010
   ```
   - **Backend API:** http://127.0.0.1:8010
   - **Health Check:** http://127.0.0.1:8010/api/health
   - **Swagger API Docs:** http://127.0.0.1:8010/docs

---

### Terminal 2 — Frontend Setup & Server (`client/`)

Open a **second terminal** at the project root (`PDFusion/`):

1. Navigate to the `client` folder:
   ```powershell
   cd client
   ```

2. Install Node.js dependencies:
   ```powershell
   npm install
   ```

3. Create `client/.env` from the template:
   ```powershell
   Copy-Item .env.example .env
   ```

4. Start the Vite development server:
   ```powershell
   npm run dev
   ```
   - **Frontend App (open in your Windows browser):** http://localhost:5173

---

### Optional Terminals — Background Processing (Redis & Celery)

All 16 PDF tools, Login/Register, and History work with just **Terminals 1 and 2**. Use these additional steps only when running asynchronous queued jobs:

- **Terminal 3 — Start Redis (Docker Compose):**
  ```powershell
  docker compose up -d redis
  ```
  *(Use `docker compose up -d` if you also want PostgreSQL running in Docker instead of a native Windows install.)*

- **Terminal 4 — Start Celery Worker (from `server/` with venv activated):**
  ```powershell
  cd server
  .\venv\Scripts\Activate.ps1
  celery -A app.celery_app.celery_app worker --loglevel=info --pool=solo
  ```
  *(The `--pool=solo` flag is required on Windows.)*

- **Terminal 5 — Start Celery Beat *(optional hourly cleanup)*:**
  ```powershell
  cd server
  .\venv\Scripts\Activate.ps1
  celery -A app.celery_app.celery_app beat --loglevel=info
  ```

---

## Environment Variables

Both `server/.env` and `client/.env` are excluded from Git via `.gitignore`. Always copy from the `.env.example` templates and **never commit real passwords, secrets, or tokens**.

### Backend (`server/.env`) — based on [server/.env.example](server/.env.example)

| Variable | Purpose | Example / Placeholder |
|---|---|---|
| `APP_NAME` | Display name of the FastAPI service | `PDFusion` |
| `APP_ENV` | Runtime environment label | `development` |
| `APP_VERSION` | API version string | `0.7.0` |
| `API_PREFIX` | Base prefix for REST routes | `/api` |
| `HOST` | Bind host for Uvicorn | `127.0.0.1` |
| `PORT` | Backend server port (use `8010` if `8000` is occupied on Windows) | `8010` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `UPLOAD_DIR` | Temporary upload folder relative to `server/` | `uploads` |
| `OUTPUT_DIR` | Temporary output folder relative to `server/` | `outputs` |
| `MAX_FILE_SIZE_MB` | Maximum upload file size in megabytes | `50` |
| `FILE_TTL_HOURS` | Retention hours for async job output files before cleanup | `24` |
| `DATABASE_URL` | SQLAlchemy PostgreSQL connection string | `postgresql+psycopg2://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/pdfusion` |
| `REDIS_URL` | Redis connection URL | `redis://localhost:6379/0` |
| `CELERY_BROKER_URL` | Celery message broker URL | `redis://localhost:6379/0` |
| `CELERY_RESULT_BACKEND` | Celery task result store URL | `redis://localhost:6379/1` |
| `JWT_SECRET_KEY` | Secret key used to sign JWT tokens (generate securely) | `YOUR_SECRET_KEY` |
| `JWT_ALGORITHM` | JWT signing algorithm | `HS256` |
| `JWT_EXPIRE_MINUTES` | Token expiration duration in minutes | `1440` |

### Frontend (`client/.env`) — based on [client/.env.example](client/.env.example)

| Variable | Purpose | Example |
|---|---|---|
| `VITE_API_BASE_URL` | Base URL of the FastAPI backend API (must match backend `PORT` and `API_PREFIX`) | `http://127.0.0.1:8010/api` |

> **Important:** Restart `npm run dev` whenever you edit `client/.env` so Vite loads the updated value. Never place database passwords or JWT secrets inside `client/.env`, because `VITE_*` variables are exposed to the browser bundle.

---

## Quick Reference — Running Services

| Service | Command | Local URL |
|---|---|---|
| Backend API | `uvicorn app.main:app --reload --port 8010` | http://127.0.0.1:8010 |
| Frontend App | `npm run dev` | http://localhost:5173 |
| API Docs (Swagger) | Provided automatically by FastAPI | http://127.0.0.1:8010/docs |

---

## Database Migrations

Apply all pending migrations (from `server/` with venv activated):

```powershell
alembic upgrade head
```

View migration history:

```powershell
alembic history
```

---

## Security Notes

- Keep `server/.env` and `client/.env` private and never commit real credentials to Git.
- Store uploaded and processed PDFs on disk outside PostgreSQL and clean them up automatically.
- Validate uploaded file headers, sizes, and types before processing.
- Hash user passwords with Argon2 and never log user or PDF passwords.
- Sanitize HTML inputs and block external resource fetching during PDF conversion.
- Restrict job history inspection, downloads, and deletion strictly to the owning authenticated user.

---

## Project Status

All **8 development phases** are implemented and locally verified, with all **16 PDF operations**, JWT authentication, PostgreSQL persistence, Alembic migrations, Redis/Celery background tasks, and automated backend/frontend QA checks in place.
