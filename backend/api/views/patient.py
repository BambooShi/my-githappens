"""
Patient Profile Views
Business logic for patient profile viewing and search.
"""

from django.db.models import Q
from django.contrib.auth import get_user_model
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response

from ..models import PatientProfile, DailyQueueEntry
from ..serializers import (
    PatientProfileSerializer,
    PatientSearchSerializer,
    PatientVisitHistorySerializer,
)


User = get_user_model()


class PatientProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for searching and viewing patient profiles.
    Used by nurses to find existing patients during check-in.
    
    Endpoints:
    - GET /api/patients/ - List all patients
    - GET /api/patients/?search=john - Search by name or MRN
    - GET /api/patients/{id}/ - Retrieve patient details
    - POST /api/patients/ - Create new patient profile (linked to authenticated user)
    - PUT /api/patients/{id}/ - Update patient profile (only if authenticated as a nurse or a doctor)
    """
    queryset = PatientProfile.objects.all()
    permission_classes = [IsAuthenticated]
    lookup_field = 'user_id'
    
    def get_serializer_class(self):
        """
        Use PatientSearchSerializer for list/search, full serializer for detail.
        """
        if self.action == 'history':
            return PatientVisitHistorySerializer
        if self.action in ['list']:  # Only use search serializer for list endpoint
            return PatientSearchSerializer
        return PatientProfileSerializer  # else, use full serializer for detail view for given id
    
    def perform_create(self, serializer):
        """
        When a user POSTS a new profile, automatically link it 
        to their authenticated User account.
        """
        request_user = self.request.user

        if request_user.role in ['nurse', 'doctor']:
            # Nurses/doctors can create patient profiles by specifying target user id
            # Accept both "user" and "user_id" keys for compatibility.
            target_user_id = self.request.data.get('user') or self.request.data.get('user_id')
            if not target_user_id:
                raise PermissionDenied("Nurses and doctors must specify a target patient user id.")

            try:
                target_user = User.objects.get(id=target_user_id, role='patient')
            except User.DoesNotExist:
                raise PermissionDenied("Target user must be an existing patient account.")

            serializer.save(user=target_user)
            return

        if request_user.role != 'patient':
            raise PermissionDenied("Only patient, nurse, or doctor users can create patient profiles.")

        serializer.save(user=request_user)
        
    def perform_update(self, serializer):
        """
        Allows updates if the user is authenticated as a nurse or a doctor.
        """
        if self.request.user.role in ['nurse', 'doctor']:
            serializer.save()
        else:
            # if the patient sent that request, they need to send a request to a nurse role to update their profile -- maybe implemented in the future
            raise PermissionDenied("Only nurses or doctors can update patient profiles.")
    
    def get_queryset(self):
        """
        Return patient profiles (not staff/admin users).

        Search behavior (query param: search):
        - name fields: prefix match (first or last name starts with term)
        - MRN: contains match
        - multi-word queries: each word must match at least one supported field
        """
        queryset = PatientProfile.objects.select_related('user').filter(
            user__role='patient'
        )

        search_query = self.request.query_params.get('search', '').strip()
        if not search_query:
            return queryset

        terms = [term for term in search_query.split() if term]
        for term in terms:
            queryset = queryset.filter(
                Q(user__first_name__istartswith=term)
                | Q(user__last_name__istartswith=term)
                | Q(user__username__icontains=term)
                | Q(medical_record_number__icontains=term)
            )

        return queryset
    
    @action(detail=False, methods=['get'], url_path='history')
    def history(self, request):
        """
        Get past visits for the logged-in patient in reverse chronological order.
        Read-only endpoint for patient dashboard history tab.
        """
        if request.user.role != 'patient':
            raise PermissionDenied('Only patient users can view patient history.')

        queryset = DailyQueueEntry.objects.filter(
            patient=request.user,
            status='completed'
        ).select_related(
            'assigned_doctor'
        ).order_by(
            '-visit_date', '-check_in_time'
        )

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    def list(self, request, *args, **kwargs):
        """
        Return patient search results from CustomUser so newly-registered
        patient accounts appear even if their PatientProfile doesn't exist yet.
        """
        users = User.objects.filter(role='patient').select_related('patient_profile')

        # Apply search filtering on the User queryset based on related PatientProfile fields as well as User fields
        search_query = request.query_params.get('search', '').strip()
        if search_query:
            terms = [term for term in search_query.split() if term]
            for term in terms:
                users = users.filter(
                    Q(username__icontains=term)
                    | Q(first_name__istartswith=term)
                    | Q(last_name__istartswith=term)
                    | Q(patient_profile__medical_record_number__icontains=term)
                )

        # Build response data combining User and PatientProfile info for each matched patient user
        data = []
        for user in users:
            profile = getattr(user, 'patient_profile', None)

            first_name = (user.first_name or '').strip()
            last_name = (user.last_name or '').strip()
            patient_name = f"{first_name} {last_name}".strip() or user.username

            data.append({
                'id': profile.id if profile else user.id,
                'user': user.id,
                'patient_name': patient_name,
                'patient_username': user.username,
                'first_name': user.first_name,
                'last_name': user.last_name,
                'medical_record_number': profile.medical_record_number if profile else None,
                'age': profile.age if profile else None,
                'gender': profile.gender if profile else None,
                'date_of_birth': str(profile.date_of_birth) if profile and profile.date_of_birth else None,
                'height_cm': float(profile.height_cm) if profile and profile.height_cm is not None else None,
                'weight_kg': float(profile.weight_kg) if profile and profile.weight_kg is not None else None,
                'has_profile': profile is not None,
            })

        return Response(data)
