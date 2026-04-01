from decimal import Decimal, InvalidOperation

from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import F, Prefetch
from rest_framework import status
from rest_framework.pagination import PageNumberPagination
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import DailyQueueEntry, DoctorSessionRecord, DoctorAvailability, ScannedDocument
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


def _build_prescription_summary(prescriptions):
    entries = []
    for prescription in prescriptions:
        medication = (prescription.ocr_data or {}).get('medication', '').strip()
        dosage = (prescription.ocr_data or {}).get('dosage', '').strip()

        parts = [part for part in [dosage, medication] if part]
        summary = ' '.join(parts)
        if summary:
            entries.append(summary)

    return '; '.join(entries) if entries else 'No prescriptions recorded.'


class DoctorArchivedSessionPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50


class DoctorArchivedSessionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'doctor':
            return Response({'detail': 'Only doctors can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

        queryset = (
            DoctorSessionRecord.objects
            .filter(
                doctor=request.user,
                is_finalized=True,
                queue_entry__status='completed',
            )
            .select_related('queue_entry', 'patient')
            .prefetch_related(
                'queue_entry__tags',
                Prefetch(
                    'prescriptions',
                    queryset=ScannedDocument.objects.filter(document_type='prescription').order_by('created_at'),
                ),
            )
            .order_by('-queue_entry__service_ended_at', '-created_at')
        )

        paginator = DoctorArchivedSessionPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        results = []
        for record in page:
            patient_name = (
                f"{record.patient.first_name} {record.patient.last_name}".strip()
                or record.patient.username
            )
            prescriptions = list(record.prescriptions.all())
            tags = [
                {
                    'id': tag.id,
                    'label': tag.label,
                    'description': tag.description,
                    'color': tag.color,
                }
                for tag in record.queue_entry.tags.filter(is_active=True)
            ]

            results.append({
                'sessionId': record.id,
                'queueEntryId': record.queue_entry_id,
                'patientUserId': record.patient_id,
                'patientName': patient_name,
                'checkInTime': record.queue_entry.check_in_time,
                'dischargeDate': record.queue_entry.service_ended_at or record.finalized_at,
                'reasonForVisit': record.queue_entry.chief_complaint,
                'tags': tags,
                'consultation': {
                    'additionalNotes': record.additional_notes,
                },
                'diagnosis': {
                    'primaryDiagnosis': record.primary_diagnosis,
                    'differentialDiagnosis': record.differential_diagnosis,
                    'clinicalImpression': record.clinical_impression,
                },
                'prescriptionSummary': _build_prescription_summary(prescriptions),
                'prescriptions': [
                    {
                        'id': prescription.id,
                        'medicationName': (prescription.ocr_data or {}).get('medication', ''),
                        'dosage': (prescription.ocr_data or {}).get('dosage', ''),
                        'rxNumber': (prescription.ocr_data or {}).get('rx number', ''),
                        'instructions': (prescription.ocr_data or {}).get('instructions', ''),
                    }
                    for prescription in prescriptions
                ],
            })

        return paginator.get_paginated_response(results)
    
class PatientArchivedSessionListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if request.user.role != 'patient':
            return Response({'detail': 'Only patients can access this endpoint.'}, status=status.HTTP_403_FORBIDDEN)

        queryset = (
            DoctorSessionRecord.objects
            .filter(
                patient=request.user,
                is_finalized=True,
                queue_entry__status='completed',
            )
            .select_related('queue_entry', 'doctor')
            .prefetch_related('queue_entry__tags')
            .order_by('-queue_entry__service_ended_at', '-created_at')
        )

        paginator = DoctorArchivedSessionPagination()
        page = paginator.paginate_queryset(queryset, request, view=self)

        results = []
        for record in page:
            doctor_name = (
                f"{record.doctor.first_name} {record.doctor.last_name}".strip()
                or record.doctor.username
            )
            tags = [
                {
                    'id': tag.id,
                    'label': tag.label,
                    'description': tag.description,
                    'color': tag.color,
                }
                for tag in record.queue_entry.tags.filter(is_active=True)
            ]

            results.append({
                'sessionId': record.id,
                'queueEntryId': record.queue_entry_id,
                'doctorUserId': record.doctor_id,
                'doctorName': doctor_name,
                'checkInTime': record.queue_entry.check_in_time,
                'dischargeDate': record.queue_entry.service_ended_at or record.finalized_at,
                'reasonForVisit': record.queue_entry.chief_complaint,
                'tags': tags,
                'consultation': {
                    'capacityAssessment': record.capacity_assessment,
                    'additionalNotes': record.additional_notes,
                },
                'diagnosis': {
                    'primaryDiagnosis': record.primary_diagnosis,
                    'differentialDiagnosis': record.differential_diagnosis,
                    'clinicalImpression': record.clinical_impression,
                },
                # Prescription persistence is not implemented yet.
                'prescriptionSummary': 'Prescription data not yet archived.',
            })

        return paginator.get_paginated_response(results)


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

        # Sync prescriptions: delete existing, then recreate from request data.
        prescriptions_data = request.data.get('prescriptions', []) or []
        ScannedDocument.objects.filter(
            session_record=record,
            document_type='prescription',
        ).delete()

        try:
            patient_profile = record.patient.patient_profile
        except Exception:
            patient_profile = None

        if patient_profile is not None:
            doctor = request.user
            doctor_name = f"{doctor.first_name} {doctor.last_name}".strip() or doctor.username
            patient_name = (
                f"{patient_profile.first_name} {patient_profile.last_name}".strip()
                or record.patient.username
            )
            for rx in prescriptions_data:
                ScannedDocument.objects.create(
                    patient=patient_profile,
                    document_type='prescription',
                    session_record=record,
                    captured_by=doctor,
                    ocr_data={
                        'medication': rx.get('medicationName', '') or '',
                        'dosage': rx.get('dosage', '') or '',
                        'rx number': rx.get('rxNumber', '') or '',
                        'instructions': rx.get('instructions', '') or '',
                        'doctor name': doctor_name,
                        'patient name': patient_name,
                        'uncategorized': '',
                    },
                )

        serializer = DoctorSessionRecordSerializer(record)
        return Response(serializer.data)


class DoctorSessionRecordFinalizeView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, queue_entry_id):
        queue_entry = get_object_or_404(DailyQueueEntry, id=queue_entry_id)
        previous_status = queue_entry.status
        assigned_doctor_id = queue_entry.assigned_doctor_id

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

        queue_entry.status = 'completed'
        queue_entry.service_ended_at = timezone.now()
        queue_entry.save(update_fields=['status', 'service_ended_at', 'updated_at'])

        # Reduce doctor load once when this queue entry is first completed.
        if previous_status not in ['completed', 'cancelled'] and assigned_doctor_id:
            DoctorAvailability.objects.filter(
                doctor_id=assigned_doctor_id,
                date=queue_entry.visit_date,
                current_patients__gt=0,
            ).update(current_patients=F('current_patients') - 1)

        serializer = DoctorSessionRecordSerializer(record)
        return Response(serializer.data)
