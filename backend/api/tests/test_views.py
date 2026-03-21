from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase
from django.contrib.auth import get_user_model
from api.models import ScannedDocument, PatientProfile

User = get_user_model()

class OCRViewTests(APITestCase):
    def setUp(self):
        self.patient_user_account = User.objects.create_user(
            username='patient_account_1',
            email='patient1@test.com',
            password='password123',
            role='patient'
        )
        self.patient_record = PatientProfile.objects.create(
            user=self.patient_user_account, 
            first_name="John", 
            last_name="Doe"
        )
        
        self.nurse = User.objects.create_user(
            username='nurse_joy', 
            email='joy@hospital.com',
            password='password123', 
            role='nurse'
        )
        
        self.url = reverse('upload_ocr') 

    def test_upload_ocr_success_as_nurse(self):
        """Test that a nurse can successfully upload OCR results"""
        self.client.force_authenticate(user=self.nurse)
        
        payload = {
            "patient_id": self.patient_record.id,
            "document_type": "Medical History",
            "ocr_results": {"diagnosis": "Hypertension", "date": "2026-03-21"}
        }
        
        response = self.client.post(self.url, payload, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        
        # Check if type_map worked: 'Medical History' -> 'medical_history'
        self.assertEqual(response.data['document_type'], 'medical_history')
        
        # Verify database record exists and captured_by is correct!
        doc = ScannedDocument.objects.get(patient=self.patient_record)
        self.assertEqual(doc.captured_by, self.nurse)

    def test_upload_ocr_forbidden_for_patient(self):
        """Test that a non-nurse user is blocked by IsNurse permission"""
        self.client.force_authenticate(user=self.patient_user_account)
        
        payload = {"document_type": "Prescription"}
        response = self.client.post(self.url, payload, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_upload_ocr_invalid_data(self):
        """Test that missing required fields returns 400"""
        self.client.force_authenticate(user=self.nurse)
        
        # We send empty payload to trigger serializer.is_valid() == False
        response = self.client.post(self.url, {}, format='json')
        
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)