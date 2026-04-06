"""
Unit tests for DoctorProfile and NurseProfile models.
Tests model creation, __str__, field inheritance, and constraints.
"""

from django.test import TestCase
from django.contrib.auth import get_user_model
from django.db import IntegrityError

from api.models.staff import DoctorProfile, NurseProfile

User = get_user_model()


def make_doctor(username='testdoctor', email='doc@test.com'):
    return User.objects.create_user(
        username=username,
        password='testpass123',
        email=email,
        first_name='Jane',
        last_name='Smith',
        role='doctor',
    )


def make_nurse(username='testnurse', email='nurse@test.com'):
    return User.objects.create_user(
        username=username,
        password='testpass123',
        email=email,
        first_name='Sarah',
        last_name='Jones',
        role='nurse',
    )


class DoctorProfileModelTest(TestCase):
    def setUp(self):
        self.user = make_doctor()

    def test_create_doctor_profile(self):
        profile = DoctorProfile.objects.create(user=self.user)
        self.assertIsNotNone(profile.pk)
        self.assertEqual(profile.user, self.user)

    def test_str_with_full_name(self):
        profile = DoctorProfile.objects.create(user=self.user)
        self.assertEqual(str(profile), 'Dr. Jane Smith')

    def test_str_falls_back_to_username(self):
        self.user.first_name = ''
        self.user.last_name = ''
        self.user.save()
        profile = DoctorProfile.objects.create(user=self.user)
        self.assertIn(self.user.username, str(profile))

    def test_inherits_base_fields(self):
        """DoctorProfile has all BaseStaffProfile fields."""
        profile = DoctorProfile.objects.create(
            user=self.user,
            phone_number='+1 416-555-0001',
            department='Internal Medicine',
            employee_id='EMP-ABCD-1234',
            license_number='CPSO-999',
            emergency_contact_name='Bob Smith',
            emergency_contact_phone='+1 416-555-9999',
        )
        self.assertEqual(profile.phone_number, '+1 416-555-0001')
        self.assertEqual(profile.department, 'Internal Medicine')
        self.assertEqual(profile.employee_id, 'EMP-ABCD-1234')
        self.assertEqual(profile.license_number, 'CPSO-999')
        self.assertEqual(profile.emergency_contact_name, 'Bob Smith')
        self.assertEqual(profile.emergency_contact_phone, '+1 416-555-9999')

    def test_doctor_specific_fields(self):
        profile = DoctorProfile.objects.create(
            user=self.user,
            specialty='Cardiology',
            subspecialty='Interventional Cardiology',
            clinic_location='Room 204, Wing B',
        )
        self.assertEqual(profile.specialty, 'Cardiology')
        self.assertEqual(profile.subspecialty, 'Interventional Cardiology')
        self.assertEqual(profile.clinic_location, 'Room 204, Wing B')

    def test_one_to_one_constraint(self):
        """Cannot create two DoctorProfiles for the same user."""
        DoctorProfile.objects.create(user=self.user)
        with self.assertRaises(IntegrityError):
            DoctorProfile.objects.create(user=self.user)

    def test_timestamps_set_on_create(self):
        profile = DoctorProfile.objects.create(user=self.user)
        self.assertIsNotNone(profile.created_at)
        self.assertIsNotNone(profile.updated_at)

    def test_blank_fields_allowed(self):
        """All optional fields default to empty string."""
        profile = DoctorProfile.objects.create(user=self.user)
        self.assertEqual(profile.phone_number, '')
        self.assertEqual(profile.specialty, '')
        self.assertEqual(profile.clinic_location, '')

    def test_ordering(self):
        """Profiles are ordered by user last name then first name."""
        user_a = make_doctor(username='dr_apple', email='a@test.com')
        user_b = make_doctor(username='dr_baker', email='b@test.com')
        user_a.last_name = 'Apple' 
        user_a.save()
        user_b.last_name = 'Baker'
        user_b.save()
        DoctorProfile.objects.create(user=user_b)
        DoctorProfile.objects.create(user=user_a)
        profiles = list(DoctorProfile.objects.all())
        self.assertEqual(profiles[0].user, user_a)
        self.assertEqual(profiles[1].user, user_b)


class NurseProfileModelTest(TestCase):
    def setUp(self):
        self.user = make_nurse()

    def test_create_nurse_profile(self):
        profile = NurseProfile.objects.create(user=self.user)
        self.assertIsNotNone(profile.pk)
        self.assertEqual(profile.user, self.user)

    def test_str_with_full_name(self):
        profile = NurseProfile.objects.create(user=self.user)
        self.assertEqual(str(profile), 'Nurse Sarah Jones')

    def test_str_falls_back_to_username(self):
        self.user.first_name = ''
        self.user.last_name = ''
        self.user.save()
        profile = NurseProfile.objects.create(user=self.user)
        self.assertIn(self.user.username, str(profile))

    def test_inherits_base_fields(self):
        profile = NurseProfile.objects.create(
            user=self.user,
            phone_number='+1 416-555-0100',
            department='Emergency',
            employee_id='EMP-XYZW-5678',
            license_number='CNO-123456',
        )
        self.assertEqual(profile.phone_number, '+1 416-555-0100')
        self.assertEqual(profile.department, 'Emergency')
        self.assertEqual(profile.employee_id, 'EMP-XYZW-5678')
        self.assertEqual(profile.license_number, 'CNO-123456')

    def test_nurse_specific_fields(self):
        profile = NurseProfile.objects.create(
            user=self.user,
            station='Station 4 – ER',
            role_title='Registered Nurse',
        )
        self.assertEqual(profile.station, 'Station 4 – ER')
        self.assertEqual(profile.role_title, 'Registered Nurse')

    def test_one_to_one_constraint(self):
        NurseProfile.objects.create(user=self.user)
        with self.assertRaises(IntegrityError):
            NurseProfile.objects.create(user=self.user)

    def test_blank_fields_allowed(self):
        profile = NurseProfile.objects.create(user=self.user)
        self.assertEqual(profile.station, '')
        self.assertEqual(profile.role_title, '')

    def test_cascade_delete(self):
        """Deleting the user deletes their NurseProfile."""
        profile = NurseProfile.objects.create(user=self.user)
        pk = profile.pk
        self.user.delete()
        self.assertFalse(NurseProfile.objects.filter(pk=pk).exists())
