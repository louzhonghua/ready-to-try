from pathlib import Path
from uuid import uuid4
from fastapi import BackgroundTasks, FastAPI, File, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from .config import settings
from .providers.factory import create_avatar_provider, create_tryon_provider
from .repository import GARMENTS, MemoryRepository
from .schemas import AvatarCreated, Garment, Job, JobKind, JobStatus, TryOnRequest
from .storage import create_storage

app = FastAPI(title="Ready to Try API", version="0.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:3000"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
settings.upload_dir.mkdir(parents=True, exist_ok=True)
app.mount("/files", StaticFiles(directory=settings.upload_dir), name="files")

repo = MemoryRepository()
storage = create_storage(settings)
avatar_provider = create_avatar_provider(settings.avatar_provider)
tryon_provider = create_tryon_provider(settings.tryon_provider)
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp"}


def user_id(value: str | None) -> str:
    if not value:
        raise HTTPException(status_code=401, detail="缺少用户身份。请完成登录后重试。")
    return value


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/garments", response_model=list[Garment])
async def list_garments() -> list[Garment]:
    return GARMENTS


@app.post("/avatars", response_model=AvatarCreated, status_code=201)
async def create_avatar(photo: UploadFile = File(...), x_user_id: str | None = Header(default=None)) -> AvatarCreated:
    owner = user_id(x_user_id)
    if photo.content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=422, detail="仅支持 JPG、PNG 或 WebP 格式。")
    payload = await photo.read()
    if not payload or len(payload) > settings.max_upload_bytes:
        raise HTTPException(status_code=422, detail="图片不能为空且不能超过 10 MB。")
    extension = Path(photo.filename or "portrait.jpg").suffix.lower() or ".jpg"
    filename = f"{uuid4()}{extension}"
    source_url = storage.save(filename, payload, photo.content_type)
    avatar = repo.create_avatar(owner, source_url)
    return AvatarCreated(id=avatar.id, sourceUrl=source_url)


async def run_avatar_job(job_id: str, source_url: str) -> None:
    repo.update_job(job_id, status=JobStatus.processing)
    try:
        model_url = await avatar_provider.generate(source_url)
        repo.update_job(job_id, status=JobStatus.succeeded, modelUrl=model_url)
    except Exception as exc:  # provider errors are intentionally normalized for clients
        repo.update_job(job_id, status=JobStatus.failed, error=str(exc))


@app.post("/avatars/{avatar_id}/generate-3d", response_model=Job, status_code=202)
async def generate_avatar(avatar_id: str, background_tasks: BackgroundTasks, x_user_id: str | None = Header(default=None)) -> Job:
    avatar = repo.get_avatar(avatar_id, user_id(x_user_id))
    if not avatar:
        raise HTTPException(status_code=404, detail="未找到该数字人。")
    job = repo.create_job(JobKind.avatar_3d, avatar.user_id)
    background_tasks.add_task(run_avatar_job, job.id, avatar.source_url)
    return job


async def run_tryon_job(job_id: str, source_url: str, garment_url: str) -> None:
    repo.update_job(job_id, status=JobStatus.processing)
    try:
        result_url = await tryon_provider.generate(source_url, garment_url)
        repo.update_job(job_id, status=JobStatus.succeeded, resultUrl=result_url)
    except Exception as exc:
        repo.update_job(job_id, status=JobStatus.failed, error=str(exc))


@app.post("/try-ons", response_model=Job, status_code=202)
async def create_try_on(payload: TryOnRequest, background_tasks: BackgroundTasks, x_user_id: str | None = Header(default=None)) -> Job:
    avatar = repo.get_avatar(payload.avatar_id, user_id(x_user_id))
    if not avatar:
        raise HTTPException(status_code=404, detail="未找到该数字人。")
    garment = next((item for item in GARMENTS if item.id == payload.garment_id), None)
    if not garment:
        raise HTTPException(status_code=404, detail="未找到该服装。")
    job = repo.create_job(JobKind.try_on, avatar.user_id)
    background_tasks.add_task(run_tryon_job, job.id, avatar.source_url, garment.imageUrl)
    return job


@app.get("/jobs/{job_id}", response_model=Job)
async def get_job(job_id: str, x_user_id: str | None = Header(default=None)) -> Job:
    job = repo.get_job(job_id, user_id(x_user_id))
    if not job:
        raise HTTPException(status_code=404, detail="未找到该任务。")
    return job
