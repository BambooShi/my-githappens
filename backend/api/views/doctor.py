"""
Doctor-Specific Views
Business logic for doctor operations: availability check-in, status updates, and shift management.

Planned endpoints (TODO: implement):
  GET  /doctor/availability/today/    - Load today's availability record (404 if not checked in)
  POST /doctor/availability/check-in/ - Create today's record (idempotent via get_or_create)
  PATCH /doctor/availability/today/   - Update status field on today's record
  GET  /doctor/availability/          - List all doctors' today records (nurse read-only)
"""

from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.exceptions import NotFound, PermissionDenied
from django.utils import timezone

from ..models import DoctorAvailability
from ..serializers import DoctorAvailabilityReadSerializer, DoctorAvailabilityWriteSerializer

class DoctorAvailabilityViewSet(viewsets.ModelViewSet):
    """
    ViewSet for doctor availability management.

    Endpoints:
      GET  /doctor/availability/today/    - Load today's availability record (404 if not checked in)
      POST /doctor/availability/check-in/ - Create today's record (idempotent via get_or_create)
      PATCH /doctor/availability/today/   - Update status field on today's record
      GET  /doctor/availability/          - List all doctors' today records
    """

    queryset = DoctorAvailability.objects.all()
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        today = timezone.localdate()

        if user.role == 'doctor':
            return DoctorAvailability.objects.filter(doctor=user, date=today).select_related('doctor')

        if user.role == 'nurse':
            return DoctorAvailability.objects.filter(date=today).select_related('doctor')

        return DoctorAvailability.objects.none()

    def get_serializer_class(self):
        """
        Use appropriate serializer based on action.
        """
        if self.action in ['create', 'update', 'partial_update']:
            return DoctorAvailabilityWriteSerializer
        elif self.action in ['list', 'retrieve']:
            return DoctorAvailabilityReadSerializer
        return DoctorAvailabilityReadSerializer
    
    @action(detail=False, methods=['get', 'patch'], url_path='today')
    def get_today_availability(self, request):
        """
        GET /doctor/availability/today/
        Retrieve today's availability record for the authenticated doctor.
        """
        user = request.user
        if user.role != 'doctor':
            raise PermissionDenied("Only doctors can access their availability.")

        today = DoctorAvailability.objects.filter(doctor=user, date=timezone.localdate()).first()
            
        if request.method == 'GET':
            if not today:
                raise NotFound("No availability record found for today. Please check in.")
            
            serializer = DoctorAvailabilityReadSerializer(today)
            return Response(serializer.data)
        
        elif request.method == 'PATCH':
            if not today:
                raise NotFound("No availability record found for today. Please check in before updating.")
            
            write_serializer = DoctorAvailabilityWriteSerializer(
                today, 
                data=request.data, 
                partial=True)
            write_serializer.is_valid(raise_exception=True)
            write_serializer.save()
            read_serializer = DoctorAvailabilityReadSerializer(today)
            return Response(read_serializer.data, status=status.HTTP_200_OK)
    
    @action(detail=False, methods=['post'], url_path='check-in')
    def check_in(self, request):
        """
        POST /doctor/availability/check-in/
        Create today's availability record for the authenticated doctor (idempotent).
        """
        user = request.user
        if user.role != 'doctor':
            raise PermissionDenied("Only doctors can check in.")

        today, created = DoctorAvailability.objects.get_or_create(
            doctor=user,
            date=timezone.localdate(),
            defaults={'shift_start': timezone.localtime().time()}
        )

        serializer = DoctorAvailabilityReadSerializer(today)
        return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)