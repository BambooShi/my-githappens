"""
Unit tests for upload_service's handle_file_upload function
Tests
"""

from django.test import SimpleTestCase
from unittest.mock import patch, MagicMock
from django.core.files.uploadedfile import SimpleUploadedFile
from api.services.ocr_service import pre_process, medspacy_check, extract_text_from_file

class OCRServiceTests(SimpleTestCase):

    # 1) Test pre-process string logic 
    def test_pre_process_fixes_common_ocr_errors(self):
        input_text = "Weight 180 IBS, WAT 20"
        expected = "WEIGHT 180 LBS WT 20"
        self.assertEqual(pre_process(input_text), expected)

    # 2) Test routing logic (PDF vs Image)
    @patch('api.services.ocr_service.extract_text_from_pdf')
    @patch('api.services.ocr_service.extract_text_from_image')
    @patch('api.services.ocr_service.pre_process')
    def test_extract_routing_pdf(self, mock_pre, mock_img, mock_pdf):
        fake_file = SimpleUploadedFile("test.pdf", b"pdf content", content_type="application/pdf")
        mock_pdf.return_value = "Extracted PDF Text"
        mock_pre.return_value = "EXTRACTED PDF TEXT"

        extract_text_from_file(fake_file, "Prescription")
        
        # Verify PDF function called, NOT Image function
        mock_pdf.assert_called_once()
        mock_img.assert_not_called()

    # 3) Test medspacy_check logic
    @patch('api.services.ocr_service.nlp') 
    @patch('api.services.ocr_service.spell') 
    def test_medspacy_check_correction(self, mock_spell, mock_nlp):
        mock_spell.correction.return_value = "appendectomy"
        
        # Creating mock doc with an entity that matches a rule
        mock_doc = MagicMock()
        mock_ent = MagicMock()
        mock_ent._.target_rule.literal = "Appendectomy"
        mock_doc.ents = [mock_ent]
        mock_nlp.return_value = mock_doc

        result = medspacy_check("apendectomy")
        
        self.assertEqual(result, "Appendectomy")

    # 4)  Test Autofill Formatting 
    @patch('api.services.ocr_service.model') 
    def test_presc_format_structure(self, mock_gliner):
        from api.services.ocr_service import presc_format
        
        # Simulate GLiNER finding one entity
        mock_gliner.predict_entities.return_value = [
            {'text': 'Amoxicillin', 'label': 'medication'}
        ]
        
        result = presc_format("Patient takes Amoxicillin 500mg")
        
        # Check if dictionary has right keys
        self.assertIn("medication", result)
        self.assertIn("dosage", result)
        self.assertEqual(result["medication"], "Amoxicillin")