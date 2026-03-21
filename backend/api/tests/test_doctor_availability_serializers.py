from django.contrib.auth import get_user_model
from django.test import TestCase
from django.utils import timezone

from api.models import DoctorAvailability
from api.serializers.doctor import (
    DoctorAvailabilityReadSerializer,
    DoctorAvailabilityWriteSerializer,
)

User = get_user_model()


class DoctorAvailabilitySerializerTests(TestCase):
    def setUp(self):
        self.doctor = User.objects.create_user(
            username='doc_ser',
            email='docser@test.com',
            password='pass1234',
            role='doctor',
            first_name='Alex',
            last_name='Lee',
        )

    def test_read_serializer_includes_capacity_info(self):
        rec = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            current_patients=7,
            max_patients=10,
            status='available',
        )
        data = DoctorAvailabilityReadSerializer(rec).data
        self.assertEqual(data['doctor_name'], 'Alex Lee')
        self.assertEqual(data['capacity_info']['used'], 7)
        self.assertEqual(data['capacity_info']['max'], 10)
        self.assertEqual(data['capacity_info']['available'], 3)
        self.assertFalse(data['capacity_info']['at_capacity'])

    def test_get_available_queryset_excludes_busy_and_full(self):
        today = timezone.localdate()
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=today,
            status='available',
            current_patients=10,
            max_patients=10,
        )
        other_doctor = User.objects.create_user(
            username='doc_two',
            email='doctwo@test.com',
            password='pass1234',
            role='doctor',
            first_name='Sam',
            last_name='Hill',
        )
        DoctorAvailability.objects.create(
            doctor=other_doctor,
            date=today,
            status='available',
            current_patients=2,
            max_patients=10,
        )

        qs = DoctorAvailabilityReadSerializer.get_available_queryset(today)
        self.assertEqual(qs.count(), 1)
        self.assertEqual(qs.first().doctor.username, 'doc_two')

    def test_write_serializer_forces_busy_when_at_capacity(self):
        rec = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='available',
            current_patients=8,
            max_patients=10,
        )
        ser = DoctorAvailabilityWriteSerializer(
            rec,
            data={'current_patients': 10},
            partial=True,
        )
        self.assertTrue(ser.is_valid(), ser.errors)
        out = ser.save()
        self.assertEqual(out.status, 'busy')

    def test_write_serializer_keeps_on_break_when_at_capacity(self):
        rec = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=timezone.localdate(),
            status='on_break',
            current_patients=9,
            max_patients=10,
        )
        ser = DoctorAvailabilityWriteSerializer(
            rec,
            data={'current_patients': 10},
            partial=True,
        )
        self.assertTrue(ser.is_valid(), ser.errors)
        out = ser.save()
        self.assertEqual(out.status, 'on_break')
