# PDFusion – All-in-One PDF Toolkit

PDFusion is a modern, full-stack PDF management platform built with React, Vite, Tailwind CSS, FastAPI, PostgreSQL, Redis, and Celery.

## Project Status — All 8 Phases Complete

- **Phase 1 (Initial Project Setup):** Completed — React + Vite + Tailwind CSS frontend, FastAPI backend skeleton, and health endpoint.
- **Phase 2 (Frontend UI and Dashboard):** Completed — Landing page, responsive Navbar & Sidebar, centralized Dashboard with search and category filters, reusable FileUploader, Auth/History pages, and dedicated layouts for all 16 PDF tools using the Sage Green (`#789477`), Warm Cream (`#FAF9F4`), and Forest Green (`#355E46`) light-theme design system.
- **Phase 3 (File Upload and PDF Preview):** Completed — Magic-byte file validation, PDF.js rendering (`usePDF`), `PDFViewer`, `PDFThumbnail`, `PageSelector`, `dnd-kit` drag-and-drop `PageReorder`, `DownloadResult`, and live preview integration across tool pages.
- **Phase 4 (Organize and Edit PDF):** Completed — Merge PDF, Split PDF, Remove Pages, Rotate Pages, Add Page Numbers, and Add Watermark.
- **Phase 5 (Conversion Operations):** Completed — JPG/PNG to PDF, sanitized HTML/Markdown to PDF (`bleach` + `xhtml2pdf` with external resource blocking), Word/Text to PDF (LibreOffice when installed, `python-docx` + ReportLab fallback), PDF to JPG/PNG ZIP (`PyMuPDF`), and Extract Text with scanned PDF detection.
- **Phase 6 (Optimization and Security):** Completed — Compress PDF (Ghostscript when installed, PyMuPDF image/stream optimization fallback with honest size checks), AES-256 Protect PDF, Unlock PDF, Sign PDF (Draw/Type/Upload with drag-to-position preview), and Inspect/Edit Metadata (`GET`/`PUT /api/pdf/metadata/{id}`).
- **Phase 7 (Database, Authentication and Background Processing):** Completed — PostgreSQL + SQLAlchemy ORM (`users`, `processing_jobs`, `stored_files`), Alembic migration, Argon2 password hashing + JWT auth, Redis + Celery background tasks with hourly cleanup schedule, History API & UI, and `docker-compose.yml`.
- **Phase 8 (Testing and Quality Assurance):** Completed — 27/27 automated backend QA checks passed (all 16 PDF tools, 26 REST routes, spoofed/corrupted/empty files, page-range edge cases, password & HTML sanitization guards, auth & cross-user job isolation, temporary file cleanup, zero password logging, and palette/URL audit).

## Local Development Setup

### 1. Start PostgreSQL & Redis (Docker)

```powershell
docker compose up -d
```

### 2. Backend (`server/`)

```powershell
cd server
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

*(If port `8000` is occupied on your machine, run with `--port 8010` and update `VITE_API_BASE_URL` in `client/.env`.)*

### 3. Celery Worker & Beat (separate terminals in `server/`)

On Windows, use `--pool=solo` for Celery:

```powershell
cd server
.\venv\Scripts\Activate.ps1
celery -A app.celery_app.celery_app worker --loglevel=info --pool=solo
```

```powershell
cd server
.\venv\Scripts\Activate.ps1
celery -A app.celery_app.celery_app beat --loglevel=info
```

### 4. Frontend (`client/`)

```powershell
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and connects to the FastAPI backend.
