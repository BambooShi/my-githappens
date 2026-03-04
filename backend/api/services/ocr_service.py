
import easyocr
import cv2
import numpy as np
from pdf2image import convert_from_bytes

reader = easyocr.Reader(['en'])

def extract_text_from_pdf(file):
    pages = convert_pdf_to_image(file)
    all_text = []
    for page_img in pages:
        img_np = np.array(page_img)
        results = reader.readtext(img_np)
        page_text = " ".join([res[1] for res in results])
        all_text.append(page_text)
    return " ".join(all_text)

def extract_text_from_image(file):
    file_bytes = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
    results = reader.readtext(img)

    # results is a list of [coordinates, text, confidence]
    final_text = " ".join([res[1] for res in results])
    return final_text


def extract_text_from_file(file):
    file.seek(0)
    file_name = file.name.lower()
    text = "error"
    print("here")
    if file_name.endswith('.pdf'):
        text =  extract_text_from_pdf(file)
        print(text)
    else:
        text =  extract_text_from_image(file)
        print(text)
    print("Okay")
    return text

def convert_pdf_to_image(file):
    file.seek(0) #start of file
    images = convert_from_bytes(file.read())
    
    if not images:
        raise ValueError("PDF contains no pages.")
    return images[0:3]  # first 3 pages max