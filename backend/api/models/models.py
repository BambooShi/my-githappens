from django.contrib.auth.models import AbstractUser
from django.db import models
from django.conf import settings

class CustomUser(AbstractUser):
    # Add your custom fields here
    role = models.CharField(max_length=20, default='patient')  # 'doctor', 'nurse', or 'patient'
    
    def __str__(self):
        return f"{self.username} ({self.get_role()})"

    def get_role(self):
        if self.role == 'doctor': return "Doctor"
        if self.role == 'nurse': return "Nurse"
        else: return "Patient"


class NurseTodoTask(models.Model):
    """
    Nurse shift todo list tasks
    Can be linked to specific patients but not required
    """
    
    nurse = models.ForeignKey(              # nurse - foreign key to CustomUser with role='nurse'
        settings.AUTH_USER_MODEL,           # Reference the CustomUser model
        on_delete=models.CASCADE,
        related_name='nurse_todos', 
        limit_choices_to={'role': 'nurse'}  # Only allow users with role 'nurse' to be assigned tasks
    )
    task_description = models.CharField(max_length=255)
    note = models.TextField(blank=True, null=True)  # Additional details like "Due by 11:30 AM • Urgent"
    patient_name = models.CharField(max_length=100, blank=True, null=True)  # Optional patient link
    patient_room = models.IntegerField(blank=True, null=True)   # Room number (e.g., 302)
    completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(blank=True, null=True)
    
    class Meta:
        ordering = ['-created_at']  # Most recent first when getting list of tasks
        
    def __str__(self):
        status = "✓" if self.completed else "○"
        patient_info = f" | {self.patient_name}" if self.patient_name else ""
        return f"{status} {self.task_description}{patient_info}"