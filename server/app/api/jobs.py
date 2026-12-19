import uuid
from datetime import datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import desc, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.processing_job import ProcessingJob
from app.models.user import User
from app.schemas.job_schema import JobAcceptedResponse, JobResponse
from app.utils.auth_utils import get_current_user
from app.utils.cleanup import remove_file_silently
from app.utils.file_handler import save_upload_file
from app.workers.tasks import (
    process_compress_pdf_task,
    process_pdf_to_images_task,
)

router = APIRouter(prefix="/jobs", tags=["Jobs & History"])


def _serialize_job(job: ProcessingJob) -> JobResponse:
    now = datetime.now(timezone.utc)
    expires = job.expires_at
    if expires is not None and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)

    output_exists = bool(job.output_path and Path(job.output_path).exists())
    not_expired = expires is None or expires > now
    return JobResponse(
        id=job.id,
        operation=job.operation,
        original_filename=job.original_filename,
        output_filename=job.output_filename,
        file_size=job.file_size,
        status=job.status,
        error_message=job.error_message,
        celery_task_id=job.celery_task_id,
        created_at=job.created_at,
        expires_at=job.expires_at,
        download_available=bool(job.status == "completed" and output_exists and not_expired),
    )


def _get_owned_job(db: Session, job_id: uuid.UUID, user: User) -> ProcessingJob:
    job = db.get(ProcessingJob, job_id)
    if job is None or job.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Processing job not found.",
        )
    return job


@router.get("", response_model=list[JobResponse])
def list_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jobs = db.scalars(
        select(ProcessingJob)
        .where(ProcessingJob.user_id == current_user.id)
        .order_by(desc(ProcessingJob.created_at))
        .limit(100)
    ).all()
    return [_serialize_job(job) for job in jobs]


@router.get("/{job_id}", response_model=JobResponse)
def get_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = _get_owned_job(db, job_id, current_user)
    return _serialize_job(job)


@router.get("/{job_id}/download")
def download_job_output(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = _get_owned_job(db, job_id, current_user)
    if job.status != "completed" or not job.output_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Output file is not ready for download.",
        )

    out_path = Path(job.output_path)
    if not out_path.exists():
        raise HTTPException(
            status_code=status.HTTP_410_GONE,
            detail="Output file has expired or been removed.",
        )

    return FileResponse(
        path=str(out_path),
        media_type=job.media_type or "application/octet-stream",
        filename=job.output_filename or out_path.name,
    )


@router.delete("/{job_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_job(
    job_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    job = _get_owned_job(db, job_id, current_user)
    if job.output_path:
        remove_file_silently(Path(job.output_path))
    db.delete(job)
    db.commit()
    return None


@router.post("/compress", response_model=JobAcceptedResponse, status_code=status.HTTP_202_ACCEPTED)
async def enqueue_compress_job(
    file: UploadFile = File(...),
    level: str = Form("medium"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))

    job = ProcessingJob(
        user_id=current_user.id,
        operation="Compress PDF",
        original_filename=original_name,
        status="pending",
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    try:
        async_result = process_compress_pdf_task.delay(
            str(job.id),
            str(input_path),
            original_name,
            level,
        )
        job.celery_task_id = async_result.id
        db.commit()
    except Exception as exc:
        remove_file_silently(input_path)
        job.status = "failed"
        job.error_message = "Background worker broker (Redis) is unavailable."
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Background queue (Redis/Celery) is currently unavailable. Start Redis and Celery worker to run async jobs.",
        ) from exc

    return JobAcceptedResponse(
        job_id=job.id,
        task_id=job.celery_task_id,
        status=job.status,
        message="Compression job queued for asynchronous processing.",
    )


@router.post("/pdf-to-images", response_model=JobAcceptedResponse, status_code=status.HTTP_202_ACCEPTED)
async def enqueue_pdf_to_images_job(
    file: UploadFile = File(...),
    format: str = Form("png"),
    dpi: int = Form(200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    input_path, original_name = await save_upload_file(file, allowed_extensions=(".pdf",))

    job = ProcessingJob(
        user_id=current_user.id,
        operation=f"PDF to {format.upper()}",
        original_filename=original_name,
        status="pending",
    )
    db.add(job)
    db.commit()
    db.refresh(job)

    try:
        async_result = process_pdf_to_images_task.delay(
            str(job.id),
            str(input_path),
            original_name,
            format,
            dpi,
        )
        job.celery_task_id = async_result.id
        db.commit()
    except Exception as exc:
        remove_file_silently(input_path)
        job.status = "failed"
        job.error_message = "Background worker broker (Redis) is unavailable."
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Background queue (Redis/Celery) is currently unavailable. Start Redis and Celery worker to run async jobs.",
        ) from exc

    return JobAcceptedResponse(
        job_id=job.id,
        task_id=job.celery_task_id,
        status=job.status,
        message="PDF-to-images conversion job queued for asynchronous processing.",
    )
