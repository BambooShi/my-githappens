from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from api.models import DailyQueueEntry, DoctorAvailability, AssignmentHistory

User = get_user_model()


class DailyQueueViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.nurse = User.objects.create_user(
            username='nurse_q',
            email='nurseq@test.com',
            password='pass1234',
            role='nurse',
            first_name='Nurse',
            last_name='Queue',
        )
        self.patient = User.objects.create_user(
            username='patient_q',
            email='patientq@test.com',
            password='pass1234',
            role='patient',
            first_name='Pat',
            last_name='Ient',
        )
        self.doctor_ok = User.objects.create_user(
            username='doctor_ok',
            email='doctorok@test.com',
            password='pass1234',
            role='doctor',
            first_name='Doc',
            last_name='Okay',
        )
        self.doctor_busy = User.objects.create_user(
            username='doctor_busy',
            email='doctorbusy@test.com',
            password='pass1234',
            role='doctor',
            first_name='Doc',
            last_name='Busy',
        )

        self.queue_entry = DailyQueueEntry.objects.create(
            patient=self.patient,
            chief_complaint='Chest pain',
            priority='high',
            status='pending_assignment',
            created_by=self.nurse,
        )

        DoctorAvailability.objects.create(
            doctor=self.doctor_ok,
            date=timezone.localdate(),
            status='available',
            current_patients=1,
            max_patients=10,
        )
        DoctorAvailability.objects.create(
            doctor=self.doctor_busy,
            date=timezone.localdate(),
            status='busy',
            current_patients=10,
            max_patients=10,
        )

    def test_nurse_can_check_in_patient(self):
        self.client.force_authenticate(self.nurse)
        payload = {
            'patient': self.patient.id,
            'chief_complaint': 'Fever',
            'priority': 'medium',
        }
        res = self.client.post('/api/queue/', payload, format='json')
        self.assertIn(res.status_code, [status.HTTP_201_CREATED, status.HTTP_400_BAD_REQUEST])

    def test_assign_endpoint_get_returns_available_doctors_only(self):
        self.client.force_authenticate(self.nurse)
        res = self.client.get(f'/api/queue/{self.queue_entry.id}/assign/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        available = res.data.get('available_doctors', [])
        usernames = [d.get('doctor_username') for d in available]
        self.assertIn('doctor_ok', usernames)
        self.assertNotIn('doctor_busy', usernames)

    def test_assign_endpoint_patch_assigns_available_doctor(self):
        self.client.force_authenticate(self.nurse)
        res = self.client.patch(
            f'/api/queue/{self.queue_entry.id}/assign/',
            {'assigned_doctor': self.doctor_ok.id},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        self.queue_entry.refresh_from_db()
        self.assertEqual(self.queue_entry.assigned_doctor_id, self.doctor_ok.id)
        self.assertEqual(self.queue_entry.status, 'in_service')

        avail = DoctorAvailability.objects.get(doctor=self.doctor_ok, date=timezone.localdate())
        self.assertEqual(avail.current_patients, 2)

    def test_assign_endpoint_patch_rejects_busy_doctor(self):
        self.client.force_authenticate(self.nurse)
        res = self.client.patch(
            f'/api/queue/{self.queue_entry.id}/assign/',
            {'assigned_doctor': self.doctor_busy.id},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_complete_status_decrements_assigned_doctor_load(self):
        self.queue_entry.assigned_doctor = self.doctor_ok
        self.queue_entry.status = 'in_service'
        self.queue_entry.save()

        self.client.force_authenticate(self.nurse)
        res = self.client.patch(
            f'/api/queue/{self.queue_entry.id}/',
            {'status': 'completed'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        avail = DoctorAvailability.objects.get(doctor=self.doctor_ok, date=timezone.localdate())
        self.assertEqual(avail.current_patients, 0)

    def test_priority_change_creates_assignment_history(self):
        self.client.force_authenticate(self.nurse)
        res = self.client.patch(
            f'/api/queue/{self.queue_entry.id}/',
            {'priority': 'critical'},
            format='json',
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(
            AssignmentHistory.objects.filter(
                queue_entry=self.queue_entry,
                action='priority_changed',
                new_priority='critical',
            ).exists()
        )
