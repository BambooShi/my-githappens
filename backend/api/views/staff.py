"""
Staff Profile Views
Role-specific API endpoints for doctor and nurse profiles.
"""

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from ..models import DoctorProfile, NurseProfile
from ..serializers import DoctorProfileSerializer, NurseProfileSerializer


class DoctorProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for doctor profile management.

    Endpoints:
    - GET /api/doctor/profile/ -> List profiles visible to doctor (self only)
    - POST /api/doctor/profile/ -> Create own doctor profile
    - GET /api/doctor/profile/{user_id}/ -> Retrieve own profile by user_id
    - PATCH /api/doctor/profile/{user_id}/ -> Partially update own profile
    - PUT /api/doctor/profile/{user_id}/ -> Fully update own profile
    - DELETE /api/doctor/profile/{user_id}/ -> Delete own profile
    - GET /api/doctor/profile/me/ -> Retrieve own profile convenience endpoint
    """
    queryset = DoctorProfile.objects.select_related('user').all()
    serializer_class = DoctorProfileSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'user_id'

    def get_queryset(self):
        user = self.request.user
        if user.role != 'doctor':
            return DoctorProfile.objects.none()
        return DoctorProfile.objects.select_related('user').filter(user=user)

    def perform_create(self, serializer):
        if self.request.user.role != 'doctor':
            raise PermissionDenied('Only doctor users can create doctor profiles.')
        serializer.save(user=self.request.user)

    def perform_update(self, serializer):
        if self.request.user.role != 'doctor' or serializer.instance.user_id != self.request.user.id:
            raise PermissionDenied('You can only update your own doctor profile.')
        serializer.save()

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        profile = self.get_queryset().first()
        if not profile:
            return Response(status=404)
        serializer = self.get_serializer(profile)
        return Response(serializer.data)


class NurseProfileViewSet(viewsets.ModelViewSet):
    """
    ViewSet for nurse profile management.

    Endpoints:
    - GET /api/nurse/profile/ -> List profiles visible to nurse (self only)
    - POST /api/nurse/profile/ -> Create own nurse profile
    - GET /api/nurse/profile/{user_id}/ -> Retrieve own profile by user_id
    - PATCH /api/nurse/profile/{user_id}/ -> Partially update own profile
    - PUT /api/nurse/profile/{user_id}/ -> Fully update own profile
    - DELETE /api/nurse/profile/{user_id}/ -> Delete own profile
    - GET /api/nurse/profile/me/ -> Retrieve own profile convenience endpoint
    """
    queryset = NurseProfile.objects.select_related('user').all()
    serializer_class = NurseProfileSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'user_id'

    def get_queryset(self):
        user = self.request.user
        if user.role != 'nurse':
            return NurseProfile.objects.none()
        return NurseProfile.objects.select_related('user').filter(user=user)

    def perform_create(self, serializer):
        if self.request.user.role != 'nurse':
            raise PermissionDenied('Only nurse users can create nurse profiles.')
        serializer.save(user=self.request.user)

    def perform_update(self, serializer):
        if self.request.user.role != 'nurse' or serializer.instance.user_id != self.request.user.id:
            raise PermissionDenied('You can only update your own nurse profile.')
        serializer.save()

    @action(detail=False, methods=['get'], url_path='me')
    def me(self, request):
        profile = self.get_queryset().first()
        if not profile:
            return Response(status=404)
        serializer = self.get_serializer(profile)
        return Response(serializer.data)
