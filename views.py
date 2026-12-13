
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status

from accounts.permissions import IsAdminUser

from events.services import (
    create_event,
    get_all_events,
    get_event_by_id,
    search_events,
    update_event,
    delete_event
)


# Create Event - Admin Only
@api_view(["POST"])
@permission_classes([IsAdminUser])
def create_event_view(request):
    success, message = create_event(request.data)

    if success:
        return Response(
            {"message": message},
            status=status.HTTP_201_CREATED
        )

    return Response(
        {"error": message},
        status=status.HTTP_400_BAD_REQUEST
    )


# Get All Events - Public
@api_view(["GET"])
def get_events_view(request):
    events = get_all_events()

    return Response(
        {"events": events},
        status=status.HTTP_200_OK
    )


# Get Event Details - Public
@api_view(["GET"])
def get_event_detail_view(request, event_id):
    event = get_event_by_id(event_id)

    if not event:
        return Response(
            {"error": "Event not found."},
            status=status.HTTP_404_NOT_FOUND
        )

    return Response(
        event,
        status=status.HTTP_200_OK
    )


# Search Events - Public
@api_view(["GET"])
def search_events_view(request):
    query = request.query_params.get("q", "")

    events = search_events(query)

    return Response(
        {"events": events},
        status=status.HTTP_200_OK
    )


# Update Event - Admin Only
@api_view(["PUT", "PATCH"])
@permission_classes([IsAdminUser])
def update_event_view(request, event_id):
    success, message = update_event(event_id, request.data)

    if success:
        return Response(
            {"message": message},
            status=status.HTTP_200_OK
        )

    return Response(
        {"error": message},
        status=status.HTTP_400_BAD_REQUEST
    )


# Delete Event - Admin Only
@api_view(["DELETE"])
@permission_classes([IsAdminUser])
def delete_event_view(request, event_id):
    success, message = delete_event(event_id)

    if success:
        return Response(
            {"message": message},
            status=status.HTTP_200_OK
        )

    return Response(
        {"error": message},
        status=status.HTTP_404_NOT_FOUND
    )
