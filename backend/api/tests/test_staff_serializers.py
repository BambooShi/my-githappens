"""
Unit tests for DoctorProfileSerializer and NurseProfileSerializer.
Tests employee_id auto-generation, read-only field enforcement,
to_representation user field injection, and profile_name computation.
"""

import re

from django.test import TestCase
from django.contrib.auth import get_user_model

from api.models.staff import DoctorProfile, NurseProfile
from api.serializers.staff import DoctorProfileSerializer, NurseProfileSerializer

User = get_user_model()

EMPLOYEE_ID_PATTERN = re.compile(r'^EMP-[A-F0-9]{4}-[A-F0-9]{4}$')


def make_doctor(username='dr_test', email='dr@test.com'):
    return User.objects.create_user(
        username=username,
        password='pass',
        email=email,
        first_name='Jane',
        last_name='Smith',
        role='doctor',
    )


def make_nurse(username='rn_test', email='rn@test.com'):
    return User.objects.create_user(
        username=username,
        password='pass',
        email=email,
        first_name='Sarah',
        last_name='Jones',
        role='nurse',
    )


class DoctorProfileSerializerTest(TestCase):
    def setUp(self):
        self.user = make_doctor()

    # ── employee_id generation ────────────────────────────────────────────────

    def test_employee_id_auto_generated_on_create(self):
        serializer = DoctorProfileSerializer(
            data={'specialty': 'Cardiology'},
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        profile = serializer.save(user=self.user)
        self.assertRegex(profile.employee_id, EMPLOYEE_ID_PATTERN)

    def test_employee_id_format_emp_prefix(self):
        serializer = DoctorProfileSerializer(data={})
        self.assertTrue(serializer.is_valid(), serializer.errors)
        profile = serializer.save(user=self.user)
        self.assertTrue(profile.employee_id.startswith('EMP-'))

    def test_employee_id_not_overridden_if_already_set(self):
        """If a profile is created with a pre-set employee_id (e.g. admin),
        the serializer should not replace it."""
        # employee_id is read_only on the serializer, so the model default
        # kicks in. We set it directly and verify it sticks on update.
        profile = DoctorProfile.objects.create(user=self.user, employee_id='EMP-AABB-CCDD')
        serializer = DoctorProfileSerializer(
            instance=profile,
            data={'specialty': 'Neurology'},
            partial=True,
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        profile.refresh_from_db()
        self.assertEqual(profile.employee_id, 'EMP-AABB-CCDD')

    def test_employee_id_is_read_only_field(self):
        """employee_id sent in request data must not be accepted."""
        self.assertIn('employee_id', DoctorProfileSerializer.Meta.read_only_fields)

    # ── to_representation user field injection ────────────────────────────────

    def test_to_representation_includes_first_name(self):
        profile = DoctorProfile.objects.create(user=self.user)
        data = DoctorProfileSerializer(profile).data
        self.assertEqual(data['first_name'], 'Jane')

    def test_to_representation_includes_last_name(self):
        profile = DoctorProfile.objects.create(user=self.user)
        data = DoctorProfileSerializer(profile).data
        self.assertEqual(data['last_name'], 'Smith')

    def test_to_representation_includes_email(self):
        profile = DoctorProfile.objects.create(user=self.user)
        data = DoctorProfileSerializer(profile).data
        self.assertEqual(data['email'], 'dr@test.com')

    def test_to_representation_empty_strings_when_no_name(self):
        self.user.first_name = ''
        self.user.last_name = ''
        self.user.save()
        profile = DoctorProfile.objects.create(user=self.user)
        data = DoctorProfileSerializer(profile).data
        self.assertEqual(data['first_name'], '')
        self.assertEqual(data['last_name'], '')

    # ── profile_name ──────────────────────────────────────────────────────────

    def test_profile_name_full_name(self):
        profile = DoctorProfile.objects.create(user=self.user)
        data = DoctorProfileSerializer(profile).data
        self.assertEqual(data['profile_name'], 'Jane Smith')

    def test_profile_name_falls_back_to_username(self):
        self.user.first_name = ''
        self.user.last_name = ''
        self.user.save()
        profile = DoctorProfile.objects.create(user=self.user)
        data = DoctorProfileSerializer(profile).data
        self.assertEqual(data['profile_name'], self.user.username)

    # ── writable fields ───────────────────────────────────────────────────────

    def test_writable_fields_are_updated(self):
        profile = DoctorProfile.objects.create(user=self.user)
        serializer = DoctorProfileSerializer(
            instance=profile,
            data={
                'specialty': 'Cardiology',
                'department': 'Internal Medicine',
                'phone_number': '+1 416-555-0001',
            },
            partial=True,
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        profile.refresh_from_db()
        self.assertEqual(profile.specialty, 'Cardiology')
        self.assertEqual(profile.department, 'Internal Medicine')
        self.assertEqual(profile.phone_number, '+1 416-555-0001')


class NurseProfileSerializerTest(TestCase):
    def setUp(self):
        self.user = make_nurse()

    def test_employee_id_auto_generated(self):
        serializer = NurseProfileSerializer(data={'station': 'Station 4'})
        self.assertTrue(serializer.is_valid(), serializer.errors)
        profile = serializer.save(user=self.user)
        self.assertRegex(profile.employee_id, EMPLOYEE_ID_PATTERN)

    def test_employee_id_is_read_only_field(self):
        self.assertIn('employee_id', NurseProfileSerializer.Meta.read_only_fields)

    def test_to_representation_includes_user_fields(self):
        profile = NurseProfile.objects.create(user=self.user)
        data = NurseProfileSerializer(profile).data
        self.assertEqual(data['first_name'], 'Sarah')
        self.assertEqual(data['last_name'], 'Jones')
        self.assertEqual(data['email'], 'rn@test.com')

    def test_profile_name_full_name(self):
        profile = NurseProfile.objects.create(user=self.user)
        data = NurseProfileSerializer(profile).data
        self.assertEqual(data['profile_name'], 'Sarah Jones')

    def test_nurse_specific_writable_fields(self):
        profile = NurseProfile.objects.create(user=self.user)
        serializer = NurseProfileSerializer(
            instance=profile,
            data={'station': 'Station 4 – ER', 'role_title': 'Charge Nurse'},
            partial=True,
        )
        self.assertTrue(serializer.is_valid(), serializer.errors)
        serializer.save()
        profile.refresh_from_db()
        self.assertEqual(profile.station, 'Station 4 – ER')
        self.assertEqual(profile.role_title, 'Charge Nurse')

    def test_username_read_only(self):
        self.assertIn('username', NurseProfileSerializer.Meta.read_only_fields)

    def test_two_profiles_get_different_employee_ids(self):
        user2 = make_nurse(username='rn_two', email='rn2@test.com')
        s1 = NurseProfileSerializer(data={})
        s2 = NurseProfileSerializer(data={})
        self.assertTrue(s1.is_valid())
        self.assertTrue(s2.is_valid())
        p1 = s1.save(user=self.user)
        p2 = s2.save(user=user2)
        self.assertNotEqual(p1.employee_id, p2.employee_id)
