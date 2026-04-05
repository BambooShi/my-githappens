
import cv2
import numpy as np
from pdf2image import convert_from_bytes

from .rules import MEDICAL_RULES

# Lazily initialize heavy NLP/OCR models on first OCR request.
reader = None
model = None
spell = None
nlp = None


def get_ocr_resources():
    global reader, model, spell, nlp
    if reader is None:
        import easyocr
        reader = easyocr.Reader(['en'])
    if model is None:
        from gliner import GLiNER
        model = GLiNER.from_pretrained("urchade/gliner_small-v2.1")
    if spell is None:
        from spellchecker.spellchecker import SpellChecker
        spell = SpellChecker()
    if nlp is None:
        import medspacy
        nlp = medspacy.load()
        target_matcher = nlp.get_pipe("medspacy_target_matcher")
        target_matcher.add(MEDICAL_RULES)
    return reader, model, spell, nlp

def extract_text_from_pdf(file):
    ocr_reader, _, _, _ = get_ocr_resources()
    pages = convert_pdf_to_image(file)
    all_text = []
    for page_img in pages:
        img_np = np.array(page_img)
        results = ocr_reader.readtext(img_np)
        page_text = " ".join([res[1] for res in results])
        all_text.append(page_text)
    return " ".join(all_text)

def extract_text_from_image(file):
    ocr_reader, _, _, _ = get_ocr_resources()
    file_bytes = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(file_bytes, cv2.IMREAD_COLOR)
    results = ocr_reader.readtext(img)

    # results is a list of [coordinates, text, confidence]
    final_text = " ".join([res[1] for res in results])
    return final_text

#Returns a dictionary at the end
def extract_text_from_file(file, fileType):
    file.seek(0)
    file_name = file.name.lower()
    text = "error"

    if file_name.endswith('.pdf'):
        text =  extract_text_from_pdf(file)

    else:
        text =  extract_text_from_image(file)

    formatted_text = pre_process(text)
    
    if fileType =='Government ID': # update patient profile
        formatted_text = gov_id_format(text)
        
    elif fileType == 'Medical History':
        formatted_text = med_hist_format(text)
        
    elif fileType == 'Prescription':
        formatted_text = presc_format(text)
    print(formatted_text)
    return formatted_text

def pre_process(text):
    pre_text = text.replace(',', '').replace('WAT', 'WT').replace('IBS', 'lbs')
    pre_text = ' '.join(pre_text.split()).upper()
    return pre_text
def medspacy_check(word):
    """
    Takes OCR string and returns a 'Proper Fix' 
    using medSpaCy Rules
    """
    _, _, spellchecker, medspacy_nlp = get_ocr_resources()
    clean_word = spellchecker.correction(word) or word

    doc = medspacy_nlp(clean_word)
    
    if doc.ents and doc.ents[0]._.target_rule:
        return doc.ents[0]._.target_rule.literal
    return word

def autofill(text, labels):
    _, gliner_model, _, _ = get_ocr_resources()
    entities = gliner_model.predict_entities(text, labels, threshold=0.3)

    result = {label: [] for label in labels}
    remaining_text = text
    for ent in entities:
        val = ent['text'].strip()
        if len(val) > 2:
            fixed_val = medspacy_check(val)
            result[ent['label']].append(fixed_val)
            remaining_text = remaining_text.replace(val, " ")

    flattened_result = {label: " ".join(values) for label, values in result.items()}
    leftover_words = [w for w in remaining_text.split() if len(w) > 2]
    flattened_result["uncategorized"] = " ".join(leftover_words)
    
    return flattened_result

def gov_id_format(text):   
    labels = [
        "full name", 
        "license number", 
        "date of birth", 
        "expiration date", 
        "physical address", 
        "sex", 
        "height", 
        "weight", 
        "eye color"
    ]
    
    return autofill(text, labels)

def med_hist_format(text):
    labels = [
        "Past Medical History", "Surgery/Procedures History"]
    return autofill(text, labels)

def presc_format(text):
    labels = ["medication", "dosage", "patient name", "doctor name", "rx number", "instructions"]
    return autofill(text, labels)

def convert_pdf_to_image(file):
    file.seek(0) #start of file
    images = convert_from_bytes(file.read())
    
    if not images:
        raise ValueError("PDF contains no pages.")
    return images[0:3]  # first 3 pages max