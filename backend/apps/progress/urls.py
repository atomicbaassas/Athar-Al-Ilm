from django.urls import path
from .views import (
    MarkCompleteView, UncompleteLessonView, UserProgressView, EnrollTrackView,
    TrackProgressView, QuizAnswerView, AdminLessonStatsView,
    SetTrackLanguageView, TracksProgressView, QuranPositionView, SavedHadithView,
)

urlpatterns = [
    path('', UserProgressView.as_view(), name='user-progress'),
    path('complete/<slug:slug>/', MarkCompleteView.as_view(), name='mark-complete'),
    path('uncomplete/<slug:slug>/', UncompleteLessonView.as_view(), name='uncomplete-lesson'),
    path('quiz/<slug:slug>/', QuizAnswerView.as_view(), name='save-quiz'),
    path('enroll/<slug:track_slug>/', EnrollTrackView.as_view(), name='enroll-track'),
    path('track-language/<slug:track_slug>/', SetTrackLanguageView.as_view(), name='set-track-language'),
    path('tracks-progress/', TracksProgressView.as_view(), name='tracks-progress'),
    path('track/<slug:track_slug>/', TrackProgressView.as_view(), name='track-progress'),
    path('quran-position/', QuranPositionView.as_view(), name='quran-position'),
    path('saved-hadith/', SavedHadithView.as_view(), name='saved-hadith'),
    path('admin/lesson-stats/', AdminLessonStatsView.as_view(), name='admin-lesson-stats'),
]
