"""
Nurse-Specific Views
Business logic for nurse operations including queue management and task tracking.
"""

from rest_framework import viewsets, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Case, When, Value, IntegerField

from ..models import DailyQueueEntry, PatientTag
from ..serializers import (
    DailyQueueEntryCreateSerializer,
    DailyQueueEntryListSerializer,
    DailyQueueEntryUpdateSerializer,
    DailyQueueEntryAssignSerializer,
    PatientTagSerializer,
)


class DailyQueueEntryViewSet(viewsets.ModelViewSet):
    """
    ViewSet for daily queue management.
    Handles checking in patients, viewing queue, updating priorities, and assigning to doctors.
    
    Endpoints:
    - GET /api/queue/ - List queue (sorted by priority)
    - POST /api/queue/ - Check in new patient
    - GET /api/queue/{id}/ - View queue entry details
    - PATCH /api/queue/{id}/ - Update priority/status
    - PATCH /api/queue/{id}/assign/ - Assign to doctor
    - POST /api/queue/{id}/tags/ - Add tag to patient
    - GET /api/queue/{id}/tags/ - List patient tags
    - GET /api/queue/{doc_id} - List of patients assigned to a doctor
    """
    permission_classes = [IsAuthenticated]
    
    def get_serializer_class(self):
        """
        Use appropriate serializer based on action.
        """
        if self.action == 'create':
            return DailyQueueEntryCreateSerializer
        elif self.action == 'assign':
            return DailyQueueEntryAssignSerializer
        elif self.action in ['update', 'partial_update']:
            return DailyQueueEntryUpdateSerializer
        elif self.action in ['list', 'retrieve']:
            return DailyQueueEntryListSerializer
        return DailyQueueEntryListSerializer
    
    def get_queryset(self):
        """
        Get queue entries for today, sorted by priority (highest first).
        Optimize with select_related for nested user data.
        """
        today = timezone.now().date()
        return DailyQueueEntry.objects.filter(
            visit_date=today
        ).exclude(
            status__in=['completed', 'cancelled']
        ).select_related(
            'patient',
            'assigned_doctor',
            'assigned_by',
            'triage_nurse',
            'created_by'
        ).prefetch_related(
            'tags'
        ).annotate(
            priority_rank=Case(
                When(priority='critical', then=Value(0)),
                When(priority='high', then=Value(1)),
                When(priority='medium', then=Value(2)),
                When(priority='low', then=Value(3)),
                default=Value(4),
                output_field=IntegerField(),
            )
        ).order_by('priority_rank', 'check_in_time')
    
    def perform_create(self, serializer):
        """
        Set created_by to the logged-in nurse.
        """
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['patch', 'get'], url_path='assign')
    def assign(self, request, pk=None):
        """
        Assign a queue entry to a doctor.
        GET: Returns available doctors for assignment
        PATCH: Assigns patient to selected doctor
        """
        queue_entry = self.get_object()
        
        if request.method == 'GET':
            # Return available doctors
            serializer = DailyQueueEntryAssignSerializer(queue_entry)
            return Response(serializer.data)
        
        elif request.method == 'PATCH':
            # Assign to doctor
            serializer = DailyQueueEntryAssignSerializer(
                queue_entry,
                data=request.data,
                partial=True,
                context={'request': request}
            )
            if serializer.is_valid():
                serializer.save()
                # Return full queue entry details after assignment
                list_serializer = DailyQueueEntryListSerializer(queue_entry)
                return Response(list_serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['get', 'post'], url_path='tags')
    def tags(self, request, pk=None):
        """
        Manage tags for a queue entry.
        GET: List all tags for this patient
        POST: Add a new tag
        """
        queue_entry = self.get_object()
        
        if request.method == 'GET':
            # Get all tags for this entry
            tags = queue_entry.tags.all()
            serializer = PatientTagSerializer(tags, many=True)
            return Response(serializer.data)
        
        elif request.method == 'POST':
            # Add a new tag
            serializer = PatientTagSerializer(
                data=request.data,
                context={'request': request}
            )
            if serializer.is_valid():
                serializer.save(queue_entry=queue_entry)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=True, methods=['patch'], url_path='tags/(?P<tag_id>[^/.]+)')
    def update_tag(self, request, pk=None, tag_id=None):
        """
        Update or delete a specific tag.
        PATCH: Update tag
        """
        queue_entry = self.get_object()
        try:
            tag = queue_entry.tags.get(id=tag_id)
        except PatientTag.DoesNotExist:
            return Response(
                {'error': 'Tag not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        serializer = PatientTagSerializer(
            tag,
            data=request.data,
            partial=True,
            context={'request': request}
        )
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
    
    @action(detail=False, methods=['get'], url_path='doctor/(?P<doc_id>[^/.]+)')
    def doctor_queue(self, request, doc_id=None):
        """
        Get list of patients assigned to a specific doctor.
        GET /api/queue/doctor/{doc_id}/
        """
        today = timezone.now().date()
        entries = DailyQueueEntry.objects.filter(
            assigned_doctor_id=doc_id
        ).exclude(
            status__in=['completed', 'cancelled']
        ).select_related(
            'patient',
            'assigned_doctor',
            'assigned_by',
            'triage_nurse',
            'created_by'
        ).prefetch_related(
            'tags'
        ).annotate(
            priority_rank=Case(
                When(priority='critical', then=Value(0)),
                When(priority='high', then=Value(1)),
                When(priority='medium', then=Value(2)),
                When(priority='low', then=Value(3)),
                default=Value(4),
                output_field=IntegerField(),
            )
        ).order_by('priority_rank', 'check_in_time')
        
        serializer = DailyQueueEntryListSerializer(entries, many=True)
        return Response(serializer.data)