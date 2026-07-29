from dataclasses import dataclass, field
from uuid import uuid4
from .schemas import Garment, Job, JobKind, JobStatus


GARMENTS = [
    Garment(id="linen-shirt", name="云雾亚麻衬衫", category="tops", imageUrl="", color="#efe6d6"),
    Garment(id="midnight-dress", name="午夜丝绒连衣裙", category="dresses", imageUrl="", color="#342645"),
    Garment(id="cobalt-jacket", name="钴蓝短款夹克", category="outerwear", imageUrl="", color="#225cc8"),
]


@dataclass
class AvatarRecord:
    id: str
    user_id: str
    source_url: str


@dataclass
class MemoryRepository:
    avatars: dict[str, AvatarRecord] = field(default_factory=dict)
    jobs: dict[str, Job] = field(default_factory=dict)
    job_owners: dict[str, str] = field(default_factory=dict)

    def create_avatar(self, user_id: str, source_url: str) -> AvatarRecord:
        avatar = AvatarRecord(id=str(uuid4()), user_id=user_id, source_url=source_url)
        self.avatars[avatar.id] = avatar
        return avatar

    def get_avatar(self, avatar_id: str, user_id: str) -> AvatarRecord | None:
        avatar = self.avatars.get(avatar_id)
        return avatar if avatar and avatar.user_id == user_id else None

    def create_job(self, kind: JobKind, user_id: str) -> Job:
        job = Job(id=str(uuid4()), kind=kind, status=JobStatus.queued)
        self.jobs[job.id] = job
        self.job_owners[job.id] = user_id
        return job

    def get_job(self, job_id: str, user_id: str) -> Job | None:
        return self.jobs.get(job_id) if self.job_owners.get(job_id) == user_id else None

    def update_job(self, job_id: str, **changes: object) -> Job:
        job = self.jobs[job_id]
        for key, value in changes.items():
            setattr(job, key, value)
        return job
