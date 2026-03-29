from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from api.models import DailyQueueEntry, DoctorAvailability, NurseNote
from api.serializers.nurse import (
    DailyQueueEntryAssignSerializer,
    DailyQueueEntryCreateSerializer,
    DailyQueueEntryListSerializer,
)

User = get_user_model()


class DailyQueueSerializerTests(TestCase):
    def setUp(self):
        self.nurse = User.objects.create_user(
            username='nurse_ser_q',
            email='nurseserq@test.com',
            password='pass1234',
            role='nurse',
            first_name='Nora',
            last_name='Lane',
        )
        self.patient = User.objects.create_user(
            username='patient_ser_q',
            email='patientserq@test.com',
            password='pass1234',
            role='patient',
            first_name='Pia',
            last_name='Kent',
        )
        self.doctor = User.objects.create_user(
            username='doctor_ser_q',
            email='doctorserq@test.com',
            password='pass1234',
            role='doctor',
            first_name='Dev',
            last_name='Holt',
        )

    def test_create_serializer_sets_defaults(self):
        ser = DailyQueueEntryCreateSerializer(
            data={
                'patient': self.patient.id,
                'chief_complaint': 'Headache',
                'priority': 'medium',
            }
        )
        self.assertTrue(ser.is_valid(), ser.errors)
        entry = ser.save(created_by=self.nurse)
        self.assertEqual(entry.status, 'checked_in')
        self.assertIsNone(entry.assigned_doctor)

    def test_list_serializer_exposes_assigned_doctor_name(self):
        entry = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Headache',
            priority='high',
            status='pending_assignment',
            assigned_doctor=self.doctor,
            created_by=self.nurse,
        )
        data = DailyQueueEntryListSerializer(entry).data
        self.assertEqual(data['assigned_doctor_name'], 'Dev Holt')
        self.assertEqual(data['patient_name'], 'Pia Kent')

    def test_assign_serializer_available_doctors_only(self):
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='available',
            current_patients=1,
            max_patients=5,
        )
        entry = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Headache',
            priority='medium',
            status='pending_assignment',
            created_by=self.nurse,
        )
        data = DailyQueueEntryAssignSerializer(entry).data
        usernames = [x['doctor_username'] for x in data['available_doctors']]
        self.assertIn('doctor_ser_q', usernames)

    def test_validate_assigned_doctor_rejects_non_available(self):
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='busy',
            current_patients=5,
            max_patients=5,
        )
        entry = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Headache',
            priority='medium',
            status='pending_assignment',
            created_by=self.nurse,
        )
        ser = DailyQueueEntryAssignSerializer(
            entry,
            data={'assigned_doctor': self.doctor.id},
            partial=True,
            context={'request': type('obj', (), {'user': self.nurse})()},
        )
        self.assertFalse(ser.is_valid())
        self.assertIn('assigned_doctor', ser.errors)

    def test_list_serializer_triage_notes_prefers_additional_notes(self):
        entry = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Headache',
            priority='medium',
            status='in_triage',
            created_by=self.nurse,
        )
        NurseNote.objects.create(
            queue_entry=entry,
            nurse=self.nurse,
            note_type='triage',
            chief_complaint='Mild headache',
            hpi='Started in the morning',
            additional_notes='Patient reports photophobia',
        )

        data = DailyQueueEntryListSerializer(entry).data
        self.assertEqual(data['triage_notes'], 'Patient reports photophobia')

    def test_list_serializer_triage_notes_falls_back_to_hpi_then_chief_complaint(self):
        second_patient = User.objects.create_user(
            username='patient_ser_q_2',
            email='patientserq2@test.com',
            password='pass1234',
            role='patient',
            first_name='Pat',
            last_name='Two',
        )

        entry_hpi = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Headache',
            priority='medium',
            status='in_triage',
            created_by=self.nurse,
        )
        NurseNote.objects.create(
            queue_entry=entry_hpi,
            nurse=self.nurse,
            note_type='triage',
            chief_complaint='Mild headache',
            hpi='Symptoms worsening over 6 hours',
            additional_notes='',
        )

        entry_chief = DailyQueueEntry.objects.create(
            patient=second_patient,
            chief_complaint='Dizziness',
            priority='medium',
            status='in_triage',
            created_by=self.nurse,
        )
        NurseNote.objects.create(
            queue_entry=entry_chief,
            nurse=self.nurse,
            note_type='triage',
            chief_complaint='Intermittent dizziness',
            hpi='',
            additional_notes='',
        )

        data_hpi = DailyQueueEntryListSerializer(entry_hpi).data
        data_chief = DailyQueueEntryListSerializer(entry_chief).data

        self.assertEqual(data_hpi['triage_notes'], 'Symptoms worsening over 6 hours')
        self.assertEqual(data_chief['triage_notes'], 'Intermittent dizziness')
