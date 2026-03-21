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
    NurseTodoTaskViewSet,
    PatientDirectoryEntryListCreateView,
    PatientDirectoryEntryRetrieveUpdateView,
    PatientLookupByUsernameView,
)
from .views.views import get_current_user, upload_file, get_patient_id, transcribe, process_transcription, apply_transcription_corrections

# Create router and register ViewSets
router = SimpleRouter()
router.register(r'patients', PatientProfileViewSet, basename='patient')
router.register(r'queue', DailyQueueEntryViewSet, basename='queue')
router.register(r'nurse/todos', NurseTodoTaskViewSet, basename='nurse-todos')

urlpatterns = [
    # Auth endpoints
    path('register/', RegisterView.as_view(), name='auth_register'),
    
    # Voice transcription
    path('transcribe/', transcribe),
    path('process-transcription/', process_transcription, name='process_transcription'),
    path('apply-transcription-corrections/', apply_transcription_corrections, name='apply_transcription_corrections'),
    
    # File upload
    path('upload/', upload_file, name='upload_file'),
    
    # Find patient ID by username (for nurse role)
    path('get_patient_id/', get_patient_id, name='get_patient_id'),
    # patient list 
    path('patient-directory/', PatientDirectoryEntryListCreateView.as_view(), name='patient_directory_list_create'),
    path('patient-directory/<int:pk>/', PatientDirectoryEntryRetrieveUpdateView.as_view(), name='patient_directory_detail'),
    path('patients/lookup/<str:username>/', PatientLookupByUsernameView.as_view(), name='patient_lookup_username'),
    
    # User check
    path('me/', get_current_user, name='get_current_user'),
    
    # ViewSet routes (queue, patients, nurse tasks)
    path('', include(router.urls)),
]