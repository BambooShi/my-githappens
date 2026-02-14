import os
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.core.files.storage import default_storage

# import cv2
from PIL import Image
import pytesseract
from pytesseract import Output

# Point this to wherever you installed the .exe in Step 1
pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

"""
from paddleocr import PaddleOCR
ocr = PaddleOCR(use_angle_cls=True, lang="en")
"""

@csrf_exempt
def handle_file_upload(file):
    img = Image.open(file)
    df = pytesseract.image_to_data(img, output_type=Output.DATAFRAME)
    df = df[df.conf > 60]

    final_text = " ".join(df['text'].astype(str).tolist())
    return final_text