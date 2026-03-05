from django.urls import path
from .views.views import (
    RegisterView,
    upload_file,
    PatientDirectoryEntryListCreateView,
    PatientDirectoryEntryRetrieveUpdateView,
    PatientLookupByUsernameView,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='auth_register'),
    path('upload/', upload_file),
    path('patient-directory/', PatientDirectoryEntryListCreateView.as_view(), name='patient_directory_list_create'),
    path('patient-directory/<int:pk>/', PatientDirectoryEntryRetrieveUpdateView.as_view(), name='patient_directory_detail'),
    path('patients/lookup/<str:username>/', PatientLookupByUsernameView.as_view(), name='patient_lookup_username'),
]