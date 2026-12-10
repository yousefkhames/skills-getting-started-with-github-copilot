from fastapi.testclient import TestClient

from src.app import activities, app


client = TestClient(app)


def test_list_activities():
    response = client.get("/activities")

    assert response.status_code == 200
    assert "Chess Club" in response.json()
    assert "participants" in response.json()["Chess Club"]


def test_signup_adds_student(monkeypatch):
    monkeypatch.setitem(
        activities,
        "Test Activity",
        {
            "description": "Activity used for tests",
            "schedule": "Fridays",
            "max_participants": 10,
            "participants": [],
        },
    )

    response = client.post(
        "/activities/Test Activity/signup",
        params={"email": "student@mergington.edu"},
    )

    assert response.status_code == 200
    assert activities["Test Activity"]["participants"] == ["student@mergington.edu"]


def test_signup_rejects_student_already_registered():
    response = client.post(
        "/activities/Chess Club/signup",
        params={"email": "michael@mergington.edu"},
    )

    assert response.status_code == 400
    assert "already registered" in response.json()["detail"]


def test_six_new_activities_are_available():
    assert {
        "Soccer Club",
        "Basketball Club",
        "Art Club",
        "Drama Club",
        "Debate Club",
        "Robotics Club",
    }.issubset(activities)


def test_unregister_removes_participant(monkeypatch):
    monkeypatch.setitem(
        activities,
        "Test Activity",
        {
            "description": "Activity used for tests",
            "schedule": "Fridays",
            "max_participants": 10,
            "participants": ["student@mergington.edu"],
        },
    )

    response = client.delete(
        "/activities/Test%20Activity/participants",
        params={"email": "student@mergington.edu"},
    )

    assert response.status_code == 200
    assert activities["Test Activity"]["participants"] == []


def test_unregister_rejects_student_not_registered(monkeypatch):
    monkeypatch.setitem(
        activities,
        "Test Activity",
        {
            "description": "Activity used for tests",
            "schedule": "Fridays",
            "max_participants": 10,
            "participants": [],
        },
    )

    response = client.delete(
        "/activities/Test%20Activity/participants",
        params={"email": "student@mergington.edu"},
    )

    assert response.status_code == 404
    assert response.json()["detail"] == "Student is not registered for this activity"
