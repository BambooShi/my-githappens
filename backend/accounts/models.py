from django.contrib.auth.models import AbstractUser
from django.db import models

class CustomUser(AbstractUser):
    # Add your custom fields here
    is_doctor = models.BooleanField(default=False)
    is_nurse = models.BooleanField(default=False)
    is_patient = models.BooleanField(default=True)
    
    # Good practice: Add a string representation
    def __str__(self):
        return f"{self.username} ({self.get_role()})"

    def get_role(self):
        if self.is_doctor: return "Doctor"
        if self.is_nurse: return "Nurse"
        else: return "Patient"