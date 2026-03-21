from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from api.models import DoctorAvailability

User = get_user_model()


class DoctorAvailabilityViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.doctor = User.objects.create_user(
            username='doc_view',
            email='docview@test.com',
            password='pass1234',
            role='doctor',
            first_name='Dana',
            last_name='Fox',
        )
        self.nurse = User.objects.create_user(
            username='nurse_view',
            email='nurseview@test.com',
            password='pass1234',
            role='nurse',
            first_name='Nina',
            last_name='Ray',
        )

    def test_get_today_returns_404_before_checkin(self):
        self.client.force_authenticate(self.doctor)
        res = self.client.get('/api/doctor/availability/today/')
        self.assertEqual(res.status_code, status.HTTP_404_NOT_FOUND)

    def test_checkin_is_idempotent(self):
        self.client.force_authenticate(self.doctor)
        first = self.client.post('/api/doctor/availability/check-in/')
        second = self.client.post('/api/doctor/availability/check-in/')
        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(
            DoctorAvailability.objects.filter(doctor=self.doctor, date=timezone.localdate()).count(),
            1,
        )

    def test_patch_today_updates_status(self):
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='available',
            current_patients=1,
            max_patients=10,
        )
        self.client.force_authenticate(self.doctor)
        res = self.client.patch('/api/doctor/availability/today/', {'status': 'on_break'}, format='json')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['status'], 'on_break')

    def test_nurse_can_list_all_doctors_for_today(self):
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='available',
            current_patients=2,
            max_patients=10,
        )
        self.client.force_authenticate(self.nurse)
        res = self.client.get('/api/doctor/availability/')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)

    def test_nurse_cannot_use_today_endpoint(self):
        self.client.force_authenticate(self.nurse)
        res = self.client.get('/api/doctor/availability/today/')
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
