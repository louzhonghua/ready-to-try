import io
from fastapi.testclient import TestClient
from app.main import app, repo

client = TestClient(app)
HEADERS = {"X-User-Id": "test-user"}


def create_avatar() -> str:
    response = client.post("/avatars", headers=HEADERS, files={"photo": ("person.jpg", io.BytesIO(b"image"), "image/jpeg")})
    assert response.status_code == 201
    return response.json()["id"]


def test_upload_rejects_invalid_format() -> None:
    response = client.post("/avatars", headers=HEADERS, files={"photo": ("person.gif", io.BytesIO(b"image"), "image/gif")})
    assert response.status_code == 422


def test_avatar_to_tryon_lifecycle() -> None:
    avatar_id = create_avatar()
    job = client.post(f"/avatars/{avatar_id}/generate-3d", headers=HEADERS)
    assert job.status_code == 202
    avatar_result = client.get(f"/jobs/{job.json()['id']}", headers=HEADERS)
    assert avatar_result.status_code == 200
    assert avatar_result.json()["status"] == "succeeded"
    try_on = client.post("/try-ons", headers=HEADERS, json={"avatar_id": avatar_id, "garment_id": "linen-shirt"})
    assert try_on.status_code == 202
    assert try_on.json()["kind"] == "try_on"
    try_on_result = client.get(f"/jobs/{try_on.json()['id']}", headers=HEADERS)
    assert try_on_result.json()["status"] == "succeeded"
    assert try_on_result.json()["resultUrl"].startswith("http://localhost:8000/files/")


def test_avatar_cannot_be_read_by_another_user() -> None:
    avatar_id = create_avatar()
    response = client.post(f"/avatars/{avatar_id}/generate-3d", headers={"X-User-Id": "another-user"})
    assert response.status_code == 404


def test_job_cannot_be_read_by_another_user() -> None:
    avatar_id = create_avatar()
    job = client.post(f"/avatars/{avatar_id}/generate-3d", headers=HEADERS).json()
    response = client.get(f"/jobs/{job['id']}", headers={"X-User-Id": "another-user"})
    assert response.status_code == 404
