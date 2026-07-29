import asyncio
from dataclasses import dataclass

import httpx

from .base import AvatarProvider, TryOnProvider


def _raise_provider_error(response: httpx.Response) -> None:
    if response.is_success:
        return
    try:
        payload = response.json()
        message = payload.get("message") or payload.get("error") or payload.get("detail")
    except Exception:
        message = response.text
    raise RuntimeError(str(message or f"Provider HTTP {response.status_code}"))


@dataclass
class PollingOptions:
    interval: float = 2.0
    attempts: int = 90


class MeshyAvatarProvider(AvatarProvider):
    def __init__(self, api_key: str, model: str = "latest", polling: PollingOptions | None = None) -> None:
        self.api_key = api_key
        self.model = model
        self.polling = polling or PollingOptions()
        self.base_url = "https://api.meshy.ai/openapi/v1"

    async def generate(self, source_url: str) -> str:
        headers = {"Authorization": f"Bearer {self.api_key}"}
        async with httpx.AsyncClient(timeout=90) as client:
            response = await client.post(
                f"{self.base_url}/image-to-3d",
                headers=headers,
                json={
                    "image_url": source_url,
                    "model_type": "standard",
                    "ai_model": self.model,
                    "pose_mode": "a-pose",
                    "target_formats": ["glb"],
                    "enable_pbr": True,
                    "should_texture": True,
                },
            )
            _raise_provider_error(response)
            task_id = response.json()["result"]
            for _ in range(self.polling.attempts):
                status = await client.get(f"{self.base_url}/image-to-3d/{task_id}", headers=headers)
                _raise_provider_error(status)
                payload = status.json()
                if payload.get("status") == "SUCCEEDED" and payload.get("model_urls", {}).get("glb"):
                    return payload["model_urls"]["glb"]
                if payload.get("status") in {"FAILED", "CANCELED"}:
                    raise RuntimeError(payload.get("task_error", {}).get("message") or "Meshy 生成失败")
                await asyncio.sleep(self.polling.interval)
        raise RuntimeError("Meshy 生成超时")


class TripoAvatarProvider(AvatarProvider):
    def __init__(self, api_key: str, model: str, polling: PollingOptions | None = None) -> None:
        self.api_key = api_key
        self.model = model
        self.polling = polling or PollingOptions()
        self.base_url = "https://openapi.tripo3d.ai/v3"

    async def generate(self, source_url: str) -> str:
        headers = {"Authorization": f"Bearer {self.api_key}"}
        async with httpx.AsyncClient(timeout=90, follow_redirects=True) as client:
            source = await client.get(source_url)
            _raise_provider_error(source)
            upload = await client.post(
                f"{self.base_url}/files/upload",
                headers=headers,
                files={"file": ("portrait.jpg", source.content, source.headers.get("content-type", "image/jpeg"))},
            )
            _raise_provider_error(upload)
            upload_payload = upload.json()
            token = upload_payload.get("data", {}).get("file_token") or upload_payload.get("file_token")
            if not token:
                raise RuntimeError("Tripo 未返回文件令牌")
            task = await client.post(
                f"{self.base_url}/generation/image-to-model",
                headers={**headers, "Content-Type": "application/json"},
                json={"input": token, "model": self.model, "texture": True, "pbr": True},
            )
            _raise_provider_error(task)
            task_id = task.json()["data"]["task_id"]
            for _ in range(self.polling.attempts):
                status = await client.get(f"{self.base_url}/tasks/{task_id}", headers=headers)
                _raise_provider_error(status)
                payload = status.json()["data"]
                if payload.get("status") == "success" and payload.get("output", {}).get("model_url"):
                    return payload["output"]["model_url"]
                if payload.get("status") in {"failed", "cancelled", "banned"}:
                    raise RuntimeError(payload.get("message") or "Tripo 生成失败")
                await asyncio.sleep(self.polling.interval)
        raise RuntimeError("Tripo 生成超时")


class FashnTryOnProvider(TryOnProvider):
    def __init__(self, api_key: str, model: str = "tryon-max", polling: PollingOptions | None = None) -> None:
        self.api_key = api_key
        self.model = model
        self.polling = polling or PollingOptions()
        self.base_url = "https://api.fashn.ai/v1"

    async def generate(self, person_url: str, garment_image_url: str) -> str:
        headers = {"Authorization": f"Bearer {self.api_key}"}
        async with httpx.AsyncClient(timeout=90) as client:
            response = await client.post(
                f"{self.base_url}/run",
                headers={**headers, "Content-Type": "application/json"},
                json={
                    "model_name": self.model,
                    "inputs": {
                        "model_image": person_url,
                        "product_image": garment_image_url,
                        "resolution": "1k",
                        "generation_mode": "balanced",
                        "output_format": "png",
                    },
                },
            )
            _raise_provider_error(response)
            prediction_id = response.json()["id"]
            for _ in range(self.polling.attempts):
                status = await client.get(f"{self.base_url}/status/{prediction_id}", headers=headers)
                _raise_provider_error(status)
                payload = status.json()
                if payload.get("status") == "completed" and payload.get("output"):
                    return payload["output"][0]
                if payload.get("status") == "failed":
                    error = payload.get("error")
                    raise RuntimeError(error.get("message") if isinstance(error, dict) else str(error or "FASHN 生成失败"))
                await asyncio.sleep(self.polling.interval)
        raise RuntimeError("FASHN 生成超时")


class OpenAITryOnProvider(TryOnProvider):
    def __init__(self, api_key: str, model: str = "gpt-image-1.5") -> None:
        self.api_key = api_key
        self.model = model
        self.base_url = "https://api.openai.com/v1"

    async def generate(self, person_url: str, garment_image_url: str) -> str:
        prompt = (
            "Create a photorealistic virtual try-on. Preserve the person's identity, pose, body shape "
            "and background. Dress them in the exact referenced garment, preserving color, texture, "
            "logos and construction. Return one natural full-body fashion photo."
        )
        headers = {"Authorization": f"Bearer {self.api_key}"}
        async with httpx.AsyncClient(timeout=180, follow_redirects=True) as client:
            person, garment = await asyncio.gather(client.get(person_url), client.get(garment_image_url))
            _raise_provider_error(person)
            _raise_provider_error(garment)
            response = await client.post(
                f"{self.base_url}/images/edits",
                headers=headers,
                data={
                    "model": self.model,
                    "prompt": prompt,
                    "quality": "high",
                    "size": "1024x1536",
                    "output_format": "png",
                },
                files=[
                    ("image[]", ("person.png", person.content, person.headers.get("content-type", "image/png"))),
                    ("image[]", ("garment.png", garment.content, garment.headers.get("content-type", "image/png"))),
                ],
            )
            _raise_provider_error(response)
            encoded = response.json().get("data", [{}])[0].get("b64_json")
            if not encoded:
                raise RuntimeError("OpenAI 未返回图像结果")
            return f"data:image/png;base64,{encoded}"
