from celery import Celery
from celery.schedules import crontab

from app.config import settings

celery_app = Celery(
    "pdfusion",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
    include=["app.workers.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_track_started=True,
    result_expires=3600,
    beat_schedule={
        "cleanup-expired-jobs-hourly": {
            "task": "app.workers.tasks.cleanup_expired_jobs_task",
            "schedule": crontab(minute=0),
        }
    },
)
