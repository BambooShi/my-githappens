"""
Integration tests for DoctorProfileViewSet and NurseProfileViewSet.
Tests authentication, role-based access control, CRUD operations,
and the /me/ convenience endpoint.
"""

from django.test import TestCase
from django.urls import reverse
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from rest_framework import status

from api.models.staff import DoctorProfile, NurseProfile

User = get_user_model()


def make_user(username, email, role, first_name='Test', last_name='User'):
    return User.objects.create_user(
        username=username,
        password='testpass123',
        email=email,
        first_name=first_name,
        last_name=last_name,
        role=role,
    )


class DoctorProfileViewSetTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.doctor = make_user('dr_test', 'dr@test.com', 'doctor', 'Jane', 'Smith')
        self.other_doctor = make_user('dr_other', 'dr2@test.com', 'doctor', 'Bob', 'Brown')
        self.nurse = make_user('rn_test', 'rn@test.com', 'nurse')

        self.list_url = reverse('doctor-profile-list')
        self.me_url = reverse('doctor-profile-me')

    def detail_url(self, user_id):
        return reverse('doctor-profile-detail', kwargs={'user_id': user_id})

    # ── Authentication ─────────────────────────────────────────────────────────

    def test_unauthenticated_get_returns_401(self):
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_post_returns_401(self):
        response = self.client.post(self.list_url, {})
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    # ── Create (POST) ─────────────────────────────────────────────────────────

    def test_doctor_can_create_own_profile(self):
        self.client.force_authenticate(user=self.doctor)
        data = {'specialty': 'Cardiology', 'department': 'Internal Medicine'}
        response = self.client.post(self.list_url, data)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(DoctorProfile.objects.filter(user=self.doctor).exists())

    def test_create_auto_generates_employee_id(self):
        self.client.force_authenticate(user=self.doctor)
        response = self.client.post(self.list_url, {'specialty': 'Neurology'})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        profile = DoctorProfile.objects.get(user=self.doctor)
        self.assertTrue(profile.employee_id.startswith('EMP-'))

    def test_nurse_cannot_create_doctor_profile(self):
        self.client.force_authenticate(user=self.nurse)
        response = self.client.post(self.list_url, {'specialty': 'Cardiology'})
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_client_cannot_override_employee_id(self):
        """employee_id from request body is ignored; auto-generated value is used."""
        self.client.force_authenticate(user=self.doctor)
        response = self.client.post(self.list_url, {'employee_id': 'CUSTOM-ID'})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        profile = DoctorProfile.objects.get(user=self.doctor)
        self.assertNotEqual(profile.employee_id, 'CUSTOM-ID')
        self.assertTrue(profile.employee_id.startswith('EMP-'))

    # ── Retrieve /me/ ──────────────────────────────────────────────────────────

    def test_me_returns_404_when_no_profile(self):
        self.client.force_authenticate(user=self.doctor)
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_me_returns_profile_data(self):
        DoctorProfile.objects.create(user=self.doctor, specialty='Cardiology')
        self.client.force_authenticate(user=self.doctor)
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['specialty'], 'Cardiology')

    def test_me_includes_user_identity_fields(self):
        DoctorProfile.objects.create(user=self.doctor)
        self.client.force_authenticate(user=self.doctor)
        response = self.client.get(self.me_url)
        self.assertEqual(response.data['first_name'], 'Jane')
        self.assertEqual(response.data['last_name'], 'Smith')
        self.assertEqual(response.data['email'], 'dr@test.com')
        self.assertEqual(response.data['username'], 'dr_test')

    def test_nurse_me_returns_empty_queryset(self):
        """A nurse hitting /doctor/profile/me/ gets 404 (queryset is empty for non-doctors)."""
        self.client.force_authenticate(user=self.nurse)
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    # ── List (GET) ─────────────────────────────────────────────────────────────

    def test_list_returns_only_own_profile(self):
        DoctorProfile.objects.create(user=self.doctor, specialty='Cardiology')
        DoctorProfile.objects.create(user=self.other_doctor, specialty='Neurology')
        self.client.force_authenticate(user=self.doctor)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 1)
        self.assertEqual(response.data[0]['specialty'], 'Cardiology')

    def test_list_returns_empty_for_nurse(self):
        DoctorProfile.objects.create(user=self.doctor)
        self.client.force_authenticate(user=self.nurse)
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 0)

    # ── Update (PATCH) ─────────────────────────────────────────────────────────

    def test_doctor_can_patch_own_profile(self):
        DoctorProfile.objects.create(user=self.doctor, specialty='Cardiology')
        self.client.force_authenticate(user=self.doctor)
        url = self.detail_url(self.doctor.id)
        response = self.client.patch(url, {'specialty': 'Neurology'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.doctor.doctor_profile.refresh_from_db()
        self.assertEqual(self.doctor.doctor_profile.specialty, 'Neurology')

    def test_doctor_cannot_patch_another_doctors_profile(self):
        DoctorProfile.objects.create(user=self.other_doctor)
        self.client.force_authenticate(user=self.doctor)
        url = self.detail_url(self.other_doctor.id)
        response = self.client.patch(url, {'specialty': 'Neurology'})
        # Other doctor's profile is not in the queryset -> 404
        self.assertIn(response.status_code, [
            status.HTTP_404_NOT_FOUND,
            status.HTTP_403_FORBIDDEN,
        ])

    def test_patch_does_not_change_employee_id(self):
        profile = DoctorProfile.objects.create(user=self.doctor, employee_id='EMP-ORIG-INAL')
        original_id = profile.employee_id
        self.client.force_authenticate(user=self.doctor)
        url = self.detail_url(self.doctor.id)
        self.client.patch(url, {'employee_id': 'EMP-HACK-HACK', 'specialty': 'X'})
        profile.refresh_from_db()
        self.assertEqual(profile.employee_id, original_id)


class NurseProfileViewSetTest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.nurse = make_user('rn_test', 'rn@test.com', 'nurse', 'Sarah', 'Jones')
        self.other_nurse = make_user('rn_other', 'rn2@test.com', 'nurse')
        self.doctor = make_user('dr_test', 'dr@test.com', 'doctor')

        self.list_url = reverse('nurse-profile-list')
        self.me_url = reverse('nurse-profile-me')

    def detail_url(self, user_id):
        return reverse('nurse-profile-detail', kwargs={'user_id': user_id})

    def test_unauthenticated_returns_401(self):
        response = self.client.get(self.list_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_nurse_can_create_own_profile(self):
        self.client.force_authenticate(user=self.nurse)
        response = self.client.post(self.list_url, {'station': 'Station 4 – ER'})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(NurseProfile.objects.filter(user=self.nurse).exists())

    def test_doctor_cannot_create_nurse_profile(self):
        self.client.force_authenticate(user=self.doctor)
        response = self.client.post(self.list_url, {'station': 'Station 4'})
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_create_auto_generates_employee_id(self):
        self.client.force_authenticate(user=self.nurse)
        response = self.client.post(self.list_url, {})
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        profile = NurseProfile.objects.get(user=self.nurse)
        self.assertTrue(profile.employee_id.startswith('EMP-'))

    def test_me_returns_404_when_no_profile(self):
        self.client.force_authenticate(user=self.nurse)
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)

    def test_me_returns_profile_data(self):
        NurseProfile.objects.create(user=self.nurse, station='Station 4 – ER')
        self.client.force_authenticate(user=self.nurse)
        response = self.client.get(self.me_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data['station'], 'Station 4 – ER')

    def test_me_includes_user_identity_fields(self):
        NurseProfile.objects.create(user=self.nurse)
        self.client.force_authenticate(user=self.nurse)
        response = self.client.get(self.me_url)
        self.assertEqual(response.data['first_name'], 'Sarah')
        self.assertEqual(response.data['last_name'], 'Jones')
        self.assertEqual(response.data['email'], 'rn@test.com')

    def test_list_returns_only_own_profile(self):
        NurseProfile.objects.create(user=self.nurse)
        NurseProfile.objects.create(user=self.other_nurse)
        self.client.force_authenticate(user=self.nurse)
        response = self.client.get(self.list_url)
        self.assertEqual(len(response.data), 1)

    def test_nurse_can_patch_own_profile(self):
        NurseProfile.objects.create(user=self.nurse)
        self.client.force_authenticate(user=self.nurse)
        url = self.detail_url(self.nurse.id)
        response = self.client.patch(url, {'station': 'Ward 7', 'role_title': 'Charge Nurse'})
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.nurse.nurse_profile.refresh_from_db()
        self.assertEqual(self.nurse.nurse_profile.station, 'Ward 7')
        self.assertEqual(self.nurse.nurse_profile.role_title, 'Charge Nurse')
