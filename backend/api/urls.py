"""
API URL Configuration
Routes for all ViewSets and views (auth, queue, patients, nurse tasks).
"""

from django.urls import path, include
from rest_framework.routers import SimpleRouter
from .views import (
    RegisterView,
    PatientProfileViewSet,
    DailyQueueEntryViewSet,
)
from .views.views import get_current_user, upload_file, get_patient_id

# Create router and register ViewSets
router = SimpleRouter()
router.register(r'patients', PatientProfileViewSet, basename='patient')
router.register(r'queue', DailyQueueEntryViewSet, basename='queue')

urlpatterns = [
    # Auth endpoints
    path('register/', RegisterView.as_view(), name='auth_register'),
    
    # File upload
    path('upload/', upload_file, name='upload_file'),
    
    # Find patient ID by username (for nurse role)
    path('get_patient_id/', get_patient_id, name='get_patient_id'),
    
    # User check
    path('me/', get_current_user, name='get_current_user'),
    
    # ViewSet routes (queue, patients, nurse tasks)
    path('', include(router.urls)),
]