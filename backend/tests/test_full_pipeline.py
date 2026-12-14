import pytest
import uuid
from fastapi.testclient import TestClient
from app.main import app

@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c

def test_health_check(client):
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "healthy"
    assert "Whisper + RoBERTa + GRU + CatBoost" in data["pipeline"]

def test_benchmark_cache(client):
    r = client.get("/api/v1/ai/benchmark")
    assert r.status_code == 200
    data = r.json()
    assert "models" in data
    assert len(data["models"]) >= 5
    assert "ablations" in data

def test_auth_and_full_interview_journey(client):
    # 1. Register
    unique_email = f"candidate_{uuid.uuid4().hex[:8]}@example.com"
    reg_res = client.post("/api/v1/auth/register", json={
        "email": unique_email,
        "password": "SecurePassword123!",
        "full_name": "Test Candidate"
    })
    assert reg_res.status_code == 200, f"Register failed: {reg_res.text}"
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Get current user
    me_res = client.get("/api/v1/auth/me", headers=headers)
    assert me_res.status_code == 200
    assert me_res.json()["email"] == unique_email

    # 3. Get job roles
    roles_res = client.get("/api/v1/roles", headers=headers)
    assert roles_res.status_code == 200
    roles = roles_res.json()
    assert len(roles) > 0
    role_id = roles[0]["id"]

    # 4. Create interview attempt
    attempt_res = client.post("/api/v1/attempts", json={"job_role_id": role_id}, headers=headers)
    assert attempt_res.status_code == 200
    attempt = attempt_res.json()
    attempt_id = attempt["id"]
    sessions = attempt.get("sessions", [])
    assert len(sessions) > 0
    session_id = sessions[0]["id"]

    # 5. Get questions for session
    q_res = client.get(f"/api/v1/sessions/{session_id}/questions", headers=headers)
    assert q_res.status_code == 200
    questions = q_res.json()
    assert len(questions) > 0

    # 6. Submit answers
    for q in questions[:2]:
        is_mcq = bool(q.get("options"))
        ans_payload = {
            "question_id": q["id"],
            "answer_type": "mcq" if is_mcq else "text",
            "submitted_text": q["options"][0] if (is_mcq and q.get("options")) else "In my previous project, we implemented high-throughput Kafka streaming with Redis cache.",
            "duration_seconds": 30
        }
        ans_res = client.post(f"/api/v1/sessions/{session_id}/answers", json=ans_payload, headers=headers)
        assert ans_res.status_code == 200

    # 7. Test coding execution sandbox on Round 2
    if len(sessions) > 1:
        s2_id = sessions[1]["id"]
        q2_res = client.get(f"/api/v1/sessions/{s2_id}/questions", headers=headers)
        assert q2_res.status_code == 200
        q2_list = q2_res.json()
        coding_q = next((q for q in q2_list if q.get("sample_test_cases")), None)
        if coding_q:
            code_res = client.post(
                f"/api/v1/coding/execute?session_id={s2_id}",
                json={
                    "question_id": coding_q["id"],
                    "source_code": coding_q.get("code_starter") or "def solution(*args):\n    return None\n",
                    "language": "python"
                },
                headers=headers
            )
            assert code_res.status_code == 200
            assert "status" in code_res.json()

    # 8. Submit session
    sub_res = client.post(f"/api/v1/sessions/{session_id}/submit", headers=headers)
    assert sub_res.status_code == 200

    # 9. Trigger ML Pipeline Prediction
    pred_res = client.post(f"/api/v1/ai/predict-attempt/{attempt_id}", headers=headers)
    assert pred_res.status_code == 200
    prediction = pred_res.json()
    assert "predicted_score" in prediction
    assert "predicted_category" in prediction
    assert prediction["predicted_category"] in ["Needs Improvement", "Developing", "Proficient", "Strong"]

    # 10. Fetch Report
    rep_res = client.get(f"/api/v1/attempts/{attempt_id}/report", headers=headers)
    assert rep_res.status_code == 200
    rep_data = rep_res.json()
    assert "overall_score" in rep_data
    assert "strengths" in rep_data
    assert "weaknesses" in rep_data

    # 11. Fetch Progress
    prog_res = client.get("/api/v1/users/me/progress", headers=headers)
    assert prog_res.status_code == 200
    prog_data = prog_res.json()
    assert "historical_trajectory" in prog_data
    assert prog_data["total_attempts"] >= 1

    # 12. Fetch Recommendations
    rec_res = client.get("/api/v1/recommendations", headers=headers)
    assert rec_res.status_code == 200
    recs = rec_res.json()
    assert isinstance(recs, list)
