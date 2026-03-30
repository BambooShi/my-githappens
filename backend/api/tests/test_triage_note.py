from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from api.models import DailyQueueEntry, NurseNote
from api.serializers import NurseTriageNoteSerializer

User = get_user_model()


class NurseNoteModelTests(TestCase):
    def setUp(self):
        self.nurse = User.objects.create_user(
            username='triage_nurse_model',
            email='triage_nurse_model@test.com',
            password='pass1234',
            role='nurse',
        )
        self.patient = User.objects.create_user(
            username='triage_patient_model',
            email='triage_patient_model@test.com',
            password='pass1234',
            role='patient',
        )
        self.queue_entry = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Shortness of breath',
            status='checked_in',
            priority='medium',
            created_by=self.nurse,
        )

    def test_defaults_and_string_representation(self):
        note = NurseNote.objects.create(
            queue_entry=self.queue_entry,
            nurse=self.nurse,
            note_type='triage',
        )
        self.assertEqual(note.allergies, 'NKDA')
        self.assertFalse(note.is_finalized)
        self.assertIsNone(note.finalized_at)
        self.assertIn('Initial Triage', str(note))

    def test_is_emergency_by_acuity_or_spo2(self):
        note_by_acuity = NurseNote.objects.create(
            queue_entry=self.queue_entry,
            nurse=self.nurse,
            note_type='triage',
            acuity_level=2,
        )
        self.assertTrue(note_by_acuity.is_emergency)

        note_by_spo2 = NurseNote.objects.create(
            queue_entry=self.queue_entry,
            nurse=self.nurse,
            note_type='follow_up',
            spo2=89,
        )
        self.assertTrue(note_by_spo2.is_emergency)


class NurseTriageSerializerTests(TestCase):
    def setUp(self):
        self.nurse = User.objects.create_user(
            username='triage_nurse_serializer',
            email='triage_nurse_serializer@test.com',
            password='pass1234',
            role='nurse',
        )
        self.patient = User.objects.create_user(
            username='triage_patient_serializer',
            email='triage_patient_serializer@test.com',
            password='pass1234',
            role='patient',
        )
        self.queue_entry = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Dizziness',
            status='checked_in',
            priority='medium',
            created_by=self.nurse,
        )

    def test_to_representation_returns_nested_contract(self):
        note = NurseNote.objects.create(
            queue_entry=self.queue_entry,
            nurse=self.nurse,
            note_type='triage',
            chief_complaint='Sharp chest pain for 2 hours',
            hpi='Pain worsens with exertion',
            allergies='Penicillin',
            current_medications='Aspirin',
            additional_notes='Patient anxious but alert',
            temperature='37.8',
            heart_rate=108,
            respiratory_rate=24,
            systolic_bp=150,
            diastolic_bp=95,
            spo2=94,
            acuity_level=2,
        )

        data = NurseTriageNoteSerializer(note).data

        self.assertEqual(data['queueEntryId'], self.queue_entry.id)
        self.assertEqual(data['patientUserId'], self.patient.id)
        self.assertEqual(data['nurseUserId'], self.nurse.id)
        self.assertEqual(data['triage']['chiefComplaint'], 'Sharp chest pain for 2 hours')
        self.assertEqual(data['triage']['hpi'], 'Pain worsens with exertion')
        self.assertEqual(data['triage']['allergies'], 'Penicillin')
        self.assertEqual(data['vitals']['heartRate'], 108)
        self.assertEqual(data['vitals']['spo2'], 94)
        self.assertEqual(data['acuityLevel'], 2)


class NurseTriageViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()

        self.nurse = User.objects.create_user(
            username='triage_nurse_view',
            email='triage_nurse_view@test.com',
            password='pass1234',
            role='nurse',
        )
        self.doctor = User.objects.create_user(
            username='triage_doctor_view',
            email='triage_doctor_view@test.com',
            password='pass1234',
            role='doctor',
        )
        self.patient_user = User.objects.create_user(
            username='triage_patient_view',
            email='triage_patient_view@test.com',
            password='pass1234',
            role='patient',
        )

        self.queue_entry = DailyQueueEntry.objects.create(
            patient=self.patient_user,
            chief_complaint='Chest pain',
            status='checked_in',
            priority='medium',
            created_by=self.nurse,
        )

        self.detail_url = reverse(
            'nurse_triage_note_detail',
            kwargs={'queue_entry_id': self.queue_entry.id},
        )
        self.finalize_url = reverse(
            'nurse_triage_note_finalize',
            kwargs={'queue_entry_id': self.queue_entry.id},
        )

    def _sample_payload(self):
        return {
            'triage': {
                'chiefComplaint': 'Sharp chest pain for 2 hours',
                'hpi': 'Started at rest, now radiates to left arm',
                'allergies': 'Penicillin',
                'currentMedications': 'Atorvastatin 20mg nightly',
                'additionalNotes': 'Diaphoretic on arrival',
            },
            'vitals': {
                'temperature': '37.8',
                'heartRate': 112,
                'respiratoryRate': 26,
                'systolicBp': 158,
                'diastolicBp': 96,
                'spo2': 93,
            },
            'acuityLevel': 2,
        }

    def test_patient_cannot_access_triage_note_detail(self):
        self.client.force_authenticate(self.patient_user)
        response = self.client.get(self.detail_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_nurse_can_upsert_triage_note_and_start_triage(self):
        self.client.force_authenticate(self.nurse)
        response = self.client.put(self.detail_url, self._sample_payload(), format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        note = NurseNote.objects.get(queue_entry=self.queue_entry, note_type='triage')

        self.assertEqual(note.nurse_id, self.nurse.id)
        self.assertEqual(note.chief_complaint, 'Sharp chest pain for 2 hours')
        self.assertEqual(note.allergies, 'Penicillin')
        self.assertEqual(note.acuity_level, 2)

        self.queue_entry.refresh_from_db()
        self.assertEqual(self.queue_entry.status, 'in_triage')
        self.assertEqual(self.queue_entry.triage_nurse_id, self.nurse.id)
        self.assertIsNotNone(self.queue_entry.triage_started_at)

    def test_doctor_can_read_triage_note(self):
        NurseNote.objects.create(
            queue_entry=self.queue_entry,
            nurse=self.nurse,
            note_type='triage',
            chief_complaint='Chest pain',
        )

        self.client.force_authenticate(self.doctor)
        response = self.client.get(self.detail_url)

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['triage']['chiefComplaint'], 'Chest pain')

    def test_finalize_locks_note_and_updates_queue_priority(self):
        self.client.force_authenticate(self.nurse)
        self.client.put(self.detail_url, self._sample_payload(), format='json')

        response = self.client.post(self.finalize_url, {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        note = NurseNote.objects.get(queue_entry=self.queue_entry, note_type='triage')
        self.assertTrue(note.is_finalized)
        self.assertIsNotNone(note.finalized_at)

        self.queue_entry.refresh_from_db()
        self.assertEqual(self.queue_entry.status, 'pending_assignment')
        self.assertEqual(self.queue_entry.priority, 'high')
        self.assertIsNotNone(self.queue_entry.triage_ended_at)

    def test_cannot_edit_after_finalize(self):
        self.client.force_authenticate(self.nurse)
        self.client.put(self.detail_url, self._sample_payload(), format='json')
        self.client.post(self.finalize_url, {}, format='json')

        response = self.client.patch(
            self.detail_url,
            {'triage': {'additionalNotes': 'Late update'}},
            format='json',
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_doctor_cannot_finalize(self):
        NurseNote.objects.create(
            queue_entry=self.queue_entry,
            nurse=self.nurse,
            note_type='triage',
            acuity_level=3,
        )
        self.client.force_authenticate(self.doctor)

        response = self.client.post(self.finalize_url, {}, format='json')
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
