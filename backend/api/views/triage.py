"""
Nurse Triage Views
Handles creation, updating, and finalization of NurseNote triage records.
One triage note per queue entry.
"""

from decimal import Decimal, InvalidOperation

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DailyQueueEntry, NurseNote
from ..serializers import NurseTriageNoteSerializer

# ESI acuity level --> DailyQueueEntry priority mapping
ACUITY_TO_PRIORITY = {
    1: 'critical',
    2: 'high',
    3: 'medium',
    4: 'low',
    5: 'low',
}


def _to_number_or_none(value, as_decimal=False):
    if value in [None, '']:
        return None
    try:
        if as_decimal:
            return Decimal(str(value))
        return int(value)
    except (ValueError, TypeError, InvalidOperation):
        return None


class NurseTriageNoteDetailView(APIView):
    """
    Endpoints:
    GET  /triage-notes/<queue_entry_id>/  — load existing triage note (404 if none yet)
    PUT  /triage-notes/<queue_entry_id>/  — create or update the triage note
    """
    permission_classes = [IsAuthenticated]

    def _assert_staff_access(self, request):
        if request.user.role != 'nurse' and request.user.role != 'doctor':
            return Response(
                {'detail': 'Only nurses or doctors can access triage notes.'},
                status=status.HTTP_403_FORBIDDEN,
            )
        return None

    def get(self, request, queue_entry_id):
        forbidden = self._assert_staff_access(request)
        if forbidden:
            return forbidden

        queue_entry = get_object_or_404(DailyQueueEntry, id=queue_entry_id)

        note = queue_entry.nurse_notes.filter(note_type='triage').first()
        if note is None:
            return Response(
                {'detail': 'Triage note not found.'},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = NurseTriageNoteSerializer(note)
        return Response(serializer.data)

    def put(self, request, queue_entry_id):
        return self._upsert(request, queue_entry_id)

    def patch(self, request, queue_entry_id):
        return self._upsert(request, queue_entry_id)

    def _upsert(self, request, queue_entry_id):
        forbidden = self._assert_staff_access(request)
        if forbidden:
            return forbidden

        queue_entry = get_object_or_404(DailyQueueEntry, id=queue_entry_id)

        note, created = NurseNote.objects.get_or_create(
            queue_entry=queue_entry,
            note_type='triage',
            defaults={'nurse': request.user},
        )

        if note.is_finalized:
            return Response(
                {'detail': 'Triage note is finalized and cannot be edited.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Stamp triage start time on first create
        if created and not queue_entry.triage_started_at:
            queue_entry.triage_started_at = timezone.now()
            queue_entry.triage_nurse = request.user
            if queue_entry.status == 'checked_in':
                queue_entry.status = 'in_triage'
            queue_entry.save(update_fields=['triage_started_at', 'triage_nurse', 'status', 'updated_at'])

        # Narrative fields
        triage = request.data.get('triage', {}) or {}
        note.chief_complaint = triage.get('chiefComplaint', note.chief_complaint) or ''
        note.hpi = triage.get('hpi', note.hpi) or ''
        note.allergies = triage.get('allergies', note.allergies) or 'NKDA'
        note.current_medications = triage.get('currentMedications', note.current_medications) or ''
        note.additional_notes = triage.get('additionalNotes', note.additional_notes) or ''

        # Vitals
        vitals = request.data.get('vitals', {}) or {}
        note.temperature = _to_number_or_none(vitals.get('temperature'), as_decimal=True)
        note.heart_rate = _to_number_or_none(vitals.get('heartRate'))
        note.respiratory_rate = _to_number_or_none(vitals.get('respiratoryRate'))
        note.systolic_bp = _to_number_or_none(vitals.get('systolicBp'))
        note.diastolic_bp = _to_number_or_none(vitals.get('diastolicBp'))
        note.spo2 = _to_number_or_none(vitals.get('spo2'))

        # Acuity
        acuity_raw = request.data.get('acuityLevel')
        if acuity_raw is not None:
            note.acuity_level = _to_number_or_none(acuity_raw)

        # Always keep the nurse FK current in case of reassignment
        note.nurse = request.user
        note.save()

        serializer = NurseTriageNoteSerializer(note)
        return Response(serializer.data)


class NurseTriageNoteFinalizeView(APIView):
    """
    POST /triage-notes/<queue_entry_id>/finalize/

    Marks the triage note as immutable and transitions the queue entry:
      - status: in_triage → pending_assignment
      - triage_ended_at stamped
      - DailyQueueEntry.priority updated from ESI acuity level
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, queue_entry_id):
        if request.user.role != 'nurse':
            return Response(
                {'detail': 'Only nurses can finalize triage notes.'},
                status=status.HTTP_403_FORBIDDEN,
            )

        queue_entry = get_object_or_404(DailyQueueEntry, id=queue_entry_id)

        note = queue_entry.nurse_notes.filter(note_type='triage').first()
        if note is None:
            return Response(
                {'detail': 'No triage note found for this queue entry. Save the form first.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if note.is_finalized:
            return Response(
                {'detail': 'Triage note is already finalized.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()

        # Lock the triage note
        note.is_finalized = True
        note.finalized_at = now
        note.save(update_fields=['is_finalized', 'finalized_at', 'updated_at'])

        # Transition queue entry
        queue_entry_fields = ['status', 'triage_ended_at', 'updated_at']
        queue_entry.status = 'pending_assignment'
        queue_entry.triage_ended_at = now

        # Propagate ESI acuity --> queue priority so queue re-sorts correctly
        if note.acuity_level and note.acuity_level in ACUITY_TO_PRIORITY:
            queue_entry.priority = ACUITY_TO_PRIORITY[note.acuity_level]
            queue_entry_fields.append('priority')

        queue_entry.save(update_fields=queue_entry_fields)

        serializer = NurseTriageNoteSerializer(note)
        return Response(serializer.data)
