"""
API URL Configuration
Routes for all ViewSets and views (auth, queue, patients, nurse tasks).
"""

from django.urls import path, include
from rest_framework.routers import SimpleRouter
from .views import (
    RegisterView,
    PatientProfileViewSet,
    DoctorProfileViewSet,
    NurseProfileViewSet,
    DailyQueueEntryViewSet,
    NurseTodoTaskViewSet,
    DoctorArchivedSessionListView,
    DoctorSessionRecordDetailView,
    DoctorSessionRecordFinalizeView,
    DoctorAvailabilityViewSet,
    PatientDirectoryEntryListCreateView,
    PatientDirectoryEntryRetrieveUpdateView,
    PatientLookupByUsernameView,
    UserSettingsView,
    NurseTriageNoteDetailView,
    NurseTriageNoteFinalizeView,
    PatientArchivedSessionListView,
)
from .views.views import get_current_user, upload_file, get_patient_id, transcribe, upload_ocr, get_scanned_documents, healthcheck

# Create router and register ViewSets
router = SimpleRouter()
router.register(r'patients', PatientProfileViewSet, basename='patient')
router.register(r'doctor/profile', DoctorProfileViewSet, basename='doctor-profile')
router.register(r'nurse/profile', NurseProfileViewSet, basename='nurse-profile')
router.register(r'queue', DailyQueueEntryViewSet, basename='queue')
router.register(r'nurse/todos', NurseTodoTaskViewSet, basename='nurse-todos')
router.register(r'doctor/availability', DoctorAvailabilityViewSet, basename='doctor-availability')

urlpatterns = [
    # Health check
    path('healthcheck/', healthcheck, name='healthcheck'),
    
    # Auth endpoints
    path('register/', RegisterView.as_view(), name='auth_register'),
    
    # Voice transcription
    path('transcribe/', transcribe),
    
    # OCR upload
    path('upload/ocr/', upload_ocr, name='upload_ocr'),
    # File upload
    path('upload/', upload_file, name='upload_file'),
    # For (OCR Scanned) Records
    path('scanned-documents/', get_scanned_documents, name='get_scanned_documents'),
    
    # Find patient ID by username (for nurse role)
    path('get_patient_id/', get_patient_id, name='get_patient_id'),
    # patient list 
    path('patient-directory/', PatientDirectoryEntryListCreateView.as_view(), name='patient_directory_list_create'),
    path('patient-directory/<int:pk>/', PatientDirectoryEntryRetrieveUpdateView.as_view(), name='patient_directory_detail'),
    path('patients/lookup/<str:username>/', PatientLookupByUsernameView.as_view(), name='patient_lookup_username'),
    
    # User check
    path('me/', get_current_user, name='get_current_user'),
    path('settings/', UserSettingsView.as_view(), name='user_settings'),

    # Nurse triage notes
    path(
        'triage-notes/<int:queue_entry_id>/',
        NurseTriageNoteDetailView.as_view(),
        name='nurse_triage_note_detail',
    ),
    path(
        'triage-notes/<int:queue_entry_id>/finalize/',
        NurseTriageNoteFinalizeView.as_view(),
        name='nurse_triage_note_finalize',
    ),

    # Doctor session records (consultation + diagnosis)
    path(
        'session-records/<int:queue_entry_id>/',
        DoctorSessionRecordDetailView.as_view(),
        name='doctor_session_record_detail',
    ),
    path(
        'session-records/<int:queue_entry_id>/finalize/',
        DoctorSessionRecordFinalizeView.as_view(),
        name='doctor_session_record_finalize',
    ),
    path(
        'doctor-patient-sessions/',
        DoctorArchivedSessionListView.as_view(),
        name='doctor_archived_sessions_list',
    ),
    path(
        'patient-doctor-sessions/',
        PatientArchivedSessionListView.as_view(),
        name='patient_archived_sessions_list',
    ),
    
    # ViewSet routes (queue, patients, nurse tasks)
    path('', include(router.urls)),
]