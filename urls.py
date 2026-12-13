
from django.urls import path
from events.views import create_event_view, get_events_view,get_event_detail_view,search_events_view,update_event_view,delete_event_view


urlpatterns = [
    path('', get_events_view, name='get_events'),
    path('create/', create_event_view, name='create_event'),
    path('search/', search_events_view, name='search_events'),
    path('<str:event_id>/update/', update_event_view, name='update_event'),
    path('<str:event_id>/delete/', delete_event_view, name='delete_event'),
    path('<str:event_id>/', get_event_detail_view, name='event_detail'),

]
