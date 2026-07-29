from enum import Enum
from pydantic import BaseModel, Field


class JobStatus(str, Enum):
    queued = "queued"
    processing = "processing"
    succeeded = "succeeded"
    failed = "failed"


class JobKind(str, Enum):
    avatar_3d = "avatar_3d"
    try_on = "try_on"


class Garment(BaseModel):
    id: str
    name: str
    category: str
    imageUrl: str
    color: str
    glbUrl: str | None = None


class AvatarCreated(BaseModel):
    id: str
    sourceUrl: str


class Job(BaseModel):
    id: str
    kind: JobKind
    status: JobStatus
    error: str | None = None
    resultUrl: str | None = None
    modelUrl: str | None = None


class TryOnRequest(BaseModel):
    avatar_id: str = Field(min_length=1)
    garment_id: str = Field(min_length=1)
