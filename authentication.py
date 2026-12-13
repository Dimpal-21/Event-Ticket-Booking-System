
from bson import ObjectId
from rest_framework.authentication import BaseAuthentication
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.authentication import JWTAuthentication

from config.db import db


users_collection = db["users"]


class MongoDBUser(dict):

    @property
    def is_authenticated(self):
        return True


class MongoDBJWTAuthentication(BaseAuthentication):

    def authenticate(self, request):

        header = request.headers.get("Authorization")

        if not header:
            return None

        parts = header.split()

        if len(parts) != 2 or parts[0].lower() != "bearer":
            raise AuthenticationFailed("Invalid authorization header.")

        try:
            jwt_auth = JWTAuthentication()
            token = jwt_auth.get_validated_token(parts[1])

            user_id = token.get("user_id")

            if not user_id:
                raise AuthenticationFailed("Invalid token.")

            try:
                user = users_collection.find_one({
                    "_id": ObjectId(user_id)
                })
            except Exception:
                raise AuthenticationFailed("Invalid user ID.")

            if not user:
                raise AuthenticationFailed("User not found.")

            return (MongoDBUser(user), token)

        except AuthenticationFailed:
            raise

    def authenticate_header(self, request):
        return "Bearer"
