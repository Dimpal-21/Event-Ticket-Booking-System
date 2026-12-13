
from unittest.mock import patch

from bson import ObjectId
from django.contrib.auth.hashers import make_password

from accounts.services import (
    validate_registration_data,
    register_user,
    login_user
)


# ---------------- REGISTRATION TESTS ----------------

def test_registration_requires_name():
    data = {
        "email": "test@example.com",
        "password": "Test@123"
    }

    is_valid, error = validate_registration_data(data)

    assert is_valid is False
    assert error == "Name is required."


def test_registration_requires_email():
    data = {
        "name": "Test User",
        "password": "Test@123"
    }

    is_valid, error = validate_registration_data(data)

    assert is_valid is False
    assert error == "Email is required."


def test_registration_requires_password():
    data = {
        "name": "Test User",
        "email": "test@example.com"
    }

    is_valid, error = validate_registration_data(data)

    assert is_valid is False
    assert error == "Password is required."


def test_registration_requires_valid_email():
    data = {
        "name": "Test User",
        "email": "abc123",
        "password": "Test@123"
    }

    is_valid, error = validate_registration_data(data)

    assert is_valid is False
    assert error == "Enter a valid email address."


@patch("accounts.services.users_collection")
def test_registration_success(mock_users):
    mock_users.find_one.return_value = None

    data = {
        "name": "Test User",
        "email": "test@example.com",
        "password": "Test@123"
    }

    is_valid, message = register_user(data)

    assert is_valid is True
    assert message == "Registration successful."

    mock_users.insert_one.assert_called_once()

    saved_user = mock_users.insert_one.call_args[0][0]

    assert saved_user["name"] == "Test User"
    assert saved_user["email"] == "test@example.com"
    assert saved_user["password"] != "Test@123"


@patch("accounts.services.users_collection")
def test_registration_rejects_duplicate_email(mock_users):
    mock_users.find_one.return_value = {
        "email": "test@example.com"
    }

    data = {
        "name": "Test User",
        "email": "test@example.com",
        "password": "Test@123"
    }

    is_valid, message = register_user(data)

    assert is_valid is False
    assert message == "Email already registered."

    mock_users.insert_one.assert_not_called()


# ---------------- LOGIN TESTS ----------------

@patch("accounts.services.users_collection")
def test_login_success(mock_users):
    mock_users.find_one.return_value = {
        "_id": ObjectId(),
        "email": "test@example.com",
        "password": make_password("Test@123")
    }

    data = {
        "email": "test@example.com",
        "password": "Test@123"
    }

    is_valid, result = login_user(data)

    assert is_valid is True
    assert result["message"] == "Login successful."
    assert "access" in result
    assert "refresh" in result


@patch("accounts.services.users_collection")
def test_login_wrong_password(mock_users):
    mock_users.find_one.return_value = {
        "_id": ObjectId(),
        "email": "test@example.com",
        "password": make_password("Test@123")
    }

    data = {
        "email": "test@example.com",
        "password": "Wrong@123"
    }

    is_valid, message = login_user(data)

    assert is_valid is False
    assert message == "Invalid email or password."


@patch("accounts.services.users_collection")
def test_login_user_not_found(mock_users):
    mock_users.find_one.return_value = None

    data = {
        "email": "unknown@example.com",
        "password": "Test@123"
    }

    is_valid, message = login_user(data)

    assert is_valid is False
    assert message == "Invalid email or password."
