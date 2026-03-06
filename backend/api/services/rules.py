from medspacy.target_matcher import TargetRule

MEDICAL_RULES = [
    TargetRule(literal="Lisinopril", category="MEDICATION", 
               pattern=[{"LOWER": {"FUZZY": "lisinopril"}}]),

    TargetRule(literal="Amoxicillin", category="MEDICATION", 
               pattern=[{"LOWER": {"FUZZY2": "amoxicillin"}}]),
               
    TargetRule(literal="Asthma", category="CONDITION", 
               pattern=[{"LOWER": {"FUZZY1": "asthma"}}]),
]