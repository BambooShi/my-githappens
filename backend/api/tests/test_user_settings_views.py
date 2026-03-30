from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from api.models import UserSettings

User = get_user_model()


class UserSettingsViewTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='settings_user',
            email='settings@test.com',
            password='pass1234',
            role='nurse',
            first_name='Set',
            last_name='Tings',
        )

    def test_get_creates_default_settings_when_missing(self):
        self.client.force_authenticate(self.user)

        res = self.client.get('/api/settings/')

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['font_size'], 16)
        self.assertEqual(res.data['high_contrast_mode'], False)
        self.assertEqual(res.data['language'], 'en')
        self.assertEqual(res.data['low_light_mode'], True)
        self.assertEqual(res.data['noise_filtering'], 60)
        self.assertEqual(res.data['transcription_mode'], 'balanced')
        self.assertTrue(UserSettings.objects.filter(user=self.user).exists())

    def test_patch_updates_user_settings(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        payload = {
            'font_size': 18,
            'high_contrast_mode': True,
            'language': 'fr',
            'low_light_mode': False,
            'noise_filtering': 80,
            'transcription_mode': 'fast'
        }
        res = self.client.patch('/api/settings/', payload, format='json')

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['font_size'], 18)
        self.assertEqual(res.data['high_contrast_mode'], True)
        self.assertEqual(res.data['language'], 'fr')
        self.assertEqual(res.data['low_light_mode'], False)
        self.assertEqual(res.data['noise_filtering'], 80)
        self.assertEqual(res.data['transcription_mode'], 'fast')

    def test_patch_rejects_invalid_language(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        res = self.client.patch('/api/settings/', {'language': 'es'}, format='json')

        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('language', res.data)

    def test_authentication_required(self):
        res = self.client.get('/api/settings/')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_unauthenticated_patch_is_rejected(self):
        res = self.client.patch('/api/settings/', {'font_size': 18}, format='json')
        self.assertEqual(res.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_patch_rejects_font_size_below_minimum(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        res = self.client.patch('/api/settings/', {'font_size': 12}, format='json')

        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('font_size', res.data)

    def test_patch_rejects_font_size_above_maximum(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        res = self.client.patch('/api/settings/', {'font_size': 24}, format='json')

        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('font_size', res.data)

    def test_patch_rejects_noise_filtering_above_100(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        res = self.client.patch('/api/settings/', {'noise_filtering': 150}, format='json')

        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('noise_filtering', res.data)

    def test_patch_rejects_invalid_transcription_mode(self):
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        res = self.client.patch('/api/settings/', {'transcription_mode': 'turbo'}, format='json')

        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('transcription_mode', res.data)

    def test_patch_only_updates_specified_fields(self):
        """Partial PATCH must leave unspecified fields unchanged."""
        UserSettings.objects.create(user=self.user, font_size=16, high_contrast_mode=False)
        self.client.force_authenticate(self.user)

        res = self.client.patch('/api/settings/', {'high_contrast_mode': True}, format='json')

        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(res.data['high_contrast_mode'], True)
        self.assertEqual(res.data['font_size'], 16)

    def test_settings_persist_between_requests(self):
        """Values written in one PATCH are visible in a subsequent GET."""
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        self.client.patch('/api/settings/', {'font_size': 18, 'noise_filtering': 90}, format='json')
        get_res = self.client.get('/api/settings/')

        self.assertEqual(get_res.status_code, status.HTTP_200_OK)
        self.assertEqual(get_res.data['font_size'], 18)
        self.assertEqual(get_res.data['noise_filtering'], 90)

    def test_sequential_patches_accumulate(self):
        """Two successive PATCHes targeting different fields both take effect."""
        UserSettings.objects.create(user=self.user)
        self.client.force_authenticate(self.user)

        self.client.patch('/api/settings/', {'language': 'fr'}, format='json')
        self.client.patch('/api/settings/', {'transcription_mode': 'accurate'}, format='json')
        get_res = self.client.get('/api/settings/')

        self.assertEqual(get_res.data['language'], 'fr')
        self.assertEqual(get_res.data['transcription_mode'], 'accurate')
