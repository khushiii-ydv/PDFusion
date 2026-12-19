import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    operation: str
    original_filename: str
    output_filename: str | None = None
    file_size: int | None = None
    status: str
    error_message: str | None = None
    celery_task_id: str | None = None
    created_at: datetime
    expires_at: datetime | None = None
    download_available: bool = False


class JobAcceptedResponse(BaseModel):
    job_id: uuid.UUID
    task_id: str | None = None
    status: str
    message: str
