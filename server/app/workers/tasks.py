import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from sqlalchemy import select

from app.celery_app import celery_app
from app.config import settings
from app.database import SessionLocal
from app.models.processing_job import ProcessingJob, StoredFile
from app.services.compression_service import compress_pdf
from app.services.conversion_service import pdf_to_images_zip
from app.services.merge_service import merge_pdfs
from app.utils.cleanup import cleanup_files, remove_file_silently
from app.utils.file_handler import sanitize_stem


def _mark_job_failed(db, job: ProcessingJob, message: str) -> None:
    job.status = "failed"
    job.error_message = message[:500]
    db.commit()


@celery_app.task(bind=True, name="app.workers.tasks.process_compress_pdf_task")
def process_compress_pdf_task(
    self,
    job_id: str,
    input_path_str: str,
    original_filename: str,
    level: str = "medium",
):
    db = SessionLocal()
    input_path = Path(input_path_str)
    try:
        job = db.get(ProcessingJob, uuid.UUID(job_id))
        if job is None:
            return {"status": "missing_job"}

        job.status = "processing"
        job.celery_task_id = self.request.id
        db.commit()

        stats = compress_pdf(input_path, original_filename, level=level)
        out_path: Path = stats["output_path"]
        stem = sanitize_stem(original_filename, fallback="document")
        download_name = f"{stem}_compressed.pdf"

        job.output_filename = download_name
        job.output_path = str(out_path)
        job.media_type = "application/pdf"
        job.file_size = stats["compressed_size"]
        job.status = "completed"
        job.expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.file_ttl_hours)

        db.add(
            StoredFile(
                user_id=job.user_id,
                file_name=download_name,
                storage_path=str(out_path),
                mime_type="application/pdf",
            )
        )
        db.commit()
        return {
            "status": "completed",
            "job_id": job_id,
            "reduction_pct": stats["reduction_pct"],
            "was_reduced": stats["was_reduced"],
        }
    except Exception as exc:
        job = db.get(ProcessingJob, uuid.UUID(job_id))
        if job is not None:
            _mark_job_failed(db, job, getattr(exc, "detail", str(exc)))
        return {"status": "failed", "error": str(exc)}
    finally:
        remove_file_silently(input_path)
        db.close()


@celery_app.task(bind=True, name="app.workers.tasks.process_pdf_to_images_task")
def process_pdf_to_images_task(
    self,
    job_id: str,
    input_path_str: str,
    original_filename: str,
    image_format: str = "png",
    dpi: int = 200,
):
    db = SessionLocal()
    input_path = Path(input_path_str)
    try:
        job = db.get(ProcessingJob, uuid.UUID(job_id))
        if job is None:
            return {"status": "missing_job"}

        job.status = "processing"
        job.celery_task_id = self.request.id
        db.commit()

        zip_path, download_name, page_count = pdf_to_images_zip(
            input_path=input_path,
            original_name=original_filename,
            image_format=image_format,
            dpi=dpi,
        )

        job.output_filename = download_name
        job.output_path = str(zip_path)
        job.media_type = "application/zip"
        job.file_size = zip_path.stat().st_size
        job.status = "completed"
        job.expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.file_ttl_hours)

        db.add(
            StoredFile(
                user_id=job.user_id,
                file_name=download_name,
                storage_path=str(zip_path),
                mime_type="application/zip",
            )
        )
        db.commit()
        return {"status": "completed", "job_id": job_id, "pages": page_count}
    except Exception as exc:
        job = db.get(ProcessingJob, uuid.UUID(job_id))
        if job is not None:
            _mark_job_failed(db, job, getattr(exc, "detail", str(exc)))
        return {"status": "failed", "error": str(exc)}
    finally:
        remove_file_silently(input_path)
        db.close()


@celery_app.task(bind=True, name="app.workers.tasks.process_merge_pdf_task")
def process_merge_pdf_task(
    self,
    job_id: str,
    file_entries: list[list[str]],
):
    db = SessionLocal()
    temp_paths = [Path(pair[0]) for pair in file_entries]
    try:
        job = db.get(ProcessingJob, uuid.UUID(job_id))
        if job is None:
            return {"status": "missing_job"}

        job.status = "processing"
        job.celery_task_id = self.request.id
        db.commit()

        output_path = merge_pdfs([(Path(p), name) for p, name in file_entries])
        download_name = "PDFusion_merged.pdf"

        job.output_filename = download_name
        job.output_path = str(output_path)
        job.media_type = "application/pdf"
        job.file_size = output_path.stat().st_size
        job.status = "completed"
        job.expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.file_ttl_hours)

        db.add(
            StoredFile(
                user_id=job.user_id,
                file_name=download_name,
                storage_path=str(output_path),
                mime_type="application/pdf",
            )
        )
        db.commit()
        return {"status": "completed", "job_id": job_id}
    except Exception as exc:
        job = db.get(ProcessingJob, uuid.UUID(job_id))
        if job is not None:
            _mark_job_failed(db, job, getattr(exc, "detail", str(exc)))
        return {"status": "failed", "error": str(exc)}
    finally:
        cleanup_files(temp_paths)
        db.close()


@celery_app.task(name="app.workers.tasks.cleanup_expired_jobs_task")
def cleanup_expired_jobs_task():
    """Remove expired processing job output files and clean orphaned temporary metadata files."""
    db = SessionLocal()
    removed_count = 0
    now = datetime.now(timezone.utc)
    try:
        expired_jobs = db.scalars(
            select(ProcessingJob).where(
                ProcessingJob.expires_at.is_not(None),
                ProcessingJob.expires_at < now,
                ProcessingJob.output_path.is_not(None),
            )
        ).all()

        for job in expired_jobs:
            if job.output_path:
                remove_file_silently(Path(job.output_path))
                job.output_path = None
                removed_count += 1
        db.commit()
        return {"cleaned_outputs": removed_count}
    finally:
        db.close()
