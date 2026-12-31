from django.urls import path

from .views import OverviewView, SurahView

urlpatterns = [
    path('', OverviewView.as_view(), name='memorise'),
    path('<int:surah>/', SurahView.as_view(), name='memorise-surah'),
]
