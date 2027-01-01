from django.urls import path
from .views import AdminOverviewStatsView, AdminTrackStatsView, AdminVitalsView, VitalsView

urlpatterns = [
    path('admin/overview/', AdminOverviewStatsView.as_view(), name='admin-analytics-overview'),
    path('admin/tracks/<slug:track_slug>/', AdminTrackStatsView.as_view(), name='admin-analytics-track'),
    path('vitals/', VitalsView.as_view(), name='analytics-vitals'),
    path('admin/vitals/', AdminVitalsView.as_view(), name='admin-analytics-vitals'),
]
