# PDFusion – All-in-One PDF Toolkit

PDFusion is a modern, full-stack PDF management platform built with React, Vite, Tailwind CSS, FastAPI, PostgreSQL, Redis, and Celery.

## Project Status

- **Phase 1 (Initial Project Setup):** Completed — React + Vite + Tailwind CSS frontend, FastAPI backend skeleton, and health endpoint.
- **Phase 2 (Frontend UI and Dashboard):** Completed — Landing page, responsive Navbar & Sidebar, centralized Dashboard with search and category filters, reusable FileUploader, Auth/History pages, and dedicated layouts for all 16 PDF tools using the Sage Green, Warm Cream, and Forest Green design system.
- **Phase 3 (File Upload and PDF Preview):** Completed — Magic-byte file validation, PDF.js rendering (`usePDF`), `PDFViewer`, `PDFThumbnail`, `PageSelector`, `dnd-kit` drag-and-drop `PageReorder`, `DownloadResult`, and live preview integration across tool pages.
- **Phase 4 (Organize and Edit PDF):** Completed — Full FastAPI backend services, API endpoints, validation, temporary file cleanup, and frontend `pdfService.js` wiring for Merge PDF, Split PDF, Remove Pages, Rotate Pages, Add Page Numbers, and Add Watermark.
- **Phase 5 (Conversion Operations):** Completed — JPG/PNG to PDF, sanitized HTML/Markdown to PDF (`bleach` + `xhtml2pdf` with external resource blocking), Word/Text to PDF (LibreOffice when installed, `python-docx` + ReportLab fallback), PDF to JPG/PNG ZIP (`PyMuPDF`), and Extract Text with scanned PDF detection.

## Directory Structure

- `client/` — React (Vite) + Tailwind CSS frontend application
- `server/` — FastAPI + Python backend application

## Local Development Setup

### 1. Backend (`server/`)

```powershell
cd server
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

*(If port `8000` is in use on your machine, run with `--port 8010` and update `VITE_API_BASE_URL` in `client/.env`.)*

### 2. Frontend (`client/`)

```powershell
cd client
npm install
npm run dev
```

Frontend runs at `http://localhost:5173` and connects to the FastAPI backend.
