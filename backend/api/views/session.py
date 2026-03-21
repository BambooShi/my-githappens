from decimal import Decimal, InvalidOperation

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DailyQueueEntry, DoctorSessionRecord
from ..serializers import DoctorSessionRecordSerializer


def _to_number_or_none(value, as_decimal=False):
    if value in [None, '']:
        return None
    try:
        if as_decimal:
            return Decimal(str(value))
        return int(value)
    except (ValueError, TypeError, InvalidOperation):
        return None


class DoctorSessionRecordDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_queue_entry(self, queue_entry_id):
        return get_object_or_404(DailyQueueEntry, id=queue_entry_id)

    def _assert_doctor_access(self, request, queue_entry):
        if request.user.role != 'doctor':
            return Response({'detail': 'Only doctors can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

        if queue_entry.assigned_doctor_id and queue_entry.assigned_doctor_id != request.user.id:
            return Response({'detail': 'You are not assigned to this queue entry.'}, status=status.HTTP_403_FORBIDDEN)

        return None

    def get(self, request, queue_entry_id):
        queue_entry = self._get_queue_entry(queue_entry_id)
        forbidden_response = self._assert_doctor_access(request, queue_entry)
        if forbidden_response:
            return forbidden_response

        try:
            record = queue_entry.session_record
        except DoctorSessionRecord.DoesNotExist:
            return Response({'detail': 'Session record not found.'}, status=status.HTTP_404_NOT_FOUND)

        serializer = DoctorSessionRecordSerializer(record)
        return Response(serializer.data)

    def put(self, request, queue_entry_id):
        return self._upsert(request, queue_entry_id)

    def patch(self, request, queue_entry_id):
        return self._upsert(request, queue_entry_id)

    def _upsert(self, request, queue_entry_id):
        queue_entry = self._get_queue_entry(queue_entry_id)
        forbidden_response = self._assert_doctor_access(request, queue_entry)
        if forbidden_response:
            return forbidden_response

        record, _ = DoctorSessionRecord.objects.get_or_create(
            queue_entry=queue_entry,
            defaults={
                'patient': queue_entry.patient,
                'doctor': request.user,
            },
        )

        if record.is_finalized:
            return Response(
                {'detail': 'Session record is finalized and cannot be edited.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        consultation = request.data.get('consultation', {}) or {}
        vitals = consultation.get('vitals', {}) or {}
        physical_exam = consultation.get('physicalExam', {}) or {}
        capacity = consultation.get('capacity', {}) or {}
        diagnosis = request.data.get('diagnosis', {}) or {}

        record.patient = queue_entry.patient
        record.doctor = request.user
        record.blood_pressure_systolic = _to_number_or_none(vitals.get('bloodPressureSystolic'))
        record.blood_pressure_diastolic = _to_number_or_none(vitals.get('bloodPressureDiastolic'))
        record.heart_rate = _to_number_or_none(vitals.get('heartRate'))
        record.respiratory_rate = _to_number_or_none(vitals.get('respiratoryRate'))
        record.temperature_c = _to_number_or_none(vitals.get('temperature'), as_decimal=True)
        record.oxygen_saturation = _to_number_or_none(vitals.get('oxygenSaturation'))

        record.physical_exam_general = physical_exam.get('general', '') or ''
        record.physical_exam_heent = physical_exam.get('heent', '') or ''
        record.physical_exam_cardiovascular = physical_exam.get('cardiovascular', '') or ''
        record.physical_exam_respiratory = physical_exam.get('respiratory', '') or ''
        record.physical_exam_abdomen = physical_exam.get('abdomen', '') or ''
        record.physical_exam_neuro = physical_exam.get('neuro', '') or ''

        record.capacity_assessment = capacity.get('assessment', '') or ''
        record.additional_notes = consultation.get('additionalNotes', '') or ''

        record.primary_diagnosis = diagnosis.get('primaryDiagnosis', '') or ''
        record.differential_diagnosis = diagnosis.get('differentialDiagnosis', '') or ''
        record.clinical_impression = diagnosis.get('clinicalImpression', '') or ''

        record.save()

        serializer = DoctorSessionRecordSerializer(record)
        return Response(serializer.data)


class DoctorSessionRecordFinalizeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, queue_entry_id):
        queue_entry = get_object_or_404(DailyQueueEntry, id=queue_entry_id)

        if request.user.role != 'doctor':
            return Response({'detail': 'Only doctors can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

        if queue_entry.assigned_doctor_id and queue_entry.assigned_doctor_id != request.user.id:
            return Response({'detail': 'You are not assigned to this queue entry.'}, status=status.HTTP_403_FORBIDDEN)

        record, _ = DoctorSessionRecord.objects.get_or_create(
            queue_entry=queue_entry,
            defaults={
                'patient': queue_entry.patient,
                'doctor': request.user,
            },
        )

        record.is_finalized = True
        record.finalized_at = timezone.now()
        record.save(update_fields=['is_finalized', 'finalized_at', 'updated_at'])

        queue_entry.status = 'ready_discharge'
        queue_entry.service_ended_at = timezone.now()
        queue_entry.save(update_fields=['status', 'service_ended_at', 'updated_at'])

        serializer = DoctorSessionRecordSerializer(record)
        return Response(serializer.data)
