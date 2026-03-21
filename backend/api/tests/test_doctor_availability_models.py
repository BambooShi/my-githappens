from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import TestCase
from django.utils import timezone

from api.models import DoctorAvailability

User = get_user_model()


class DoctorAvailabilityModelTests(TestCase):
    def setUp(self):
        self.doctor = User.objects.create_user(
            username='doc_one',
            email='doc1@test.com',
            password='pass1234',
            role='doctor',
            first_name='Jane',
            last_name='Smith',
        )

    def test_is_available_true_when_available_and_under_capacity(self):
        rec = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='available',
            current_patients=3,
            max_patients=10,
        )
        self.assertTrue(rec.is_available)

    def test_is_available_false_when_at_capacity(self):
        rec = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='available',
            current_patients=10,
            max_patients=10,
        )
        self.assertFalse(rec.is_available)

    def test_load_percentage_calculation(self):
        rec = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            current_patients=5,
            max_patients=20,
        )
        self.assertEqual(rec.load_percentage, 25)

    def test_load_percentage_zero_when_max_zero(self):
        rec = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            current_patients=5,
            max_patients=0,
        )
        self.assertEqual(rec.load_percentage, 0)

    def test_unique_doctor_date_constraint(self):
        today = timezone.localdate()
        DoctorAvailability.objects.create(doctor=self.doctor, date=today)
        with self.assertRaises(IntegrityError):
            DoctorAvailability.objects.create(doctor=self.doctor, date=today)
