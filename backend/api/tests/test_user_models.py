"""
Backend Unit Tests for GitHappens API
Testing models, services, and views following Django testing conventions.
"""

from django.test import TestCase
from django.contrib.auth import get_user_model
from datetime import date, timedelta
import time

from api.models.user import CustomUser
from api.models.patient import PatientProfile, DailyQueueEntry
from api.models.assignment import AssignmentHistory
from api.models.doctor import DoctorAvailability
from api.models.nurse import NurseNote, NurseTodoTask


User = get_user_model()


class CustomUserModelTests(TestCase):
    """Test suite for CustomUser model."""
    
    def test_create_patient_user(self):
        """Test creating a patient user."""
        user = CustomUser.objects.create_user(
            username='john_patient',
            email='john@example.com',
            password='testpass123',
            first_name='John',
            last_name='Doe',
            role='patient'
        )
        self.assertEqual(user.role, 'patient')
        self.assertEqual(user.username, 'john_patient')
        self.assertEqual(user.first_name, 'John')
        self.assertEqual(user.last_name, 'Doe')
        self.assertTrue(user.check_password('testpass123'))
    
    def test_create_doctor_user(self):
        """Test creating a doctor user."""
        user = CustomUser.objects.create_user(
            username='jane_doctor',
            email='jane@example.com',
            password='docpass123',
            first_name='Jane',
            last_name='Smith',
            role='doctor'
        )
        self.assertEqual(user.role, 'doctor')
        self.assertEqual(user.get_role(), 'Doctor')
    
    def test_create_nurse_user(self):
        """Test creating a nurse user."""
        user = CustomUser.objects.create_user(
            username='mary_nurse',
            email='mary@example.com',
            password='nursepass123',
            first_name='Mary',
            last_name='Johnson',
            role='nurse'
        )
        self.assertEqual(user.role, 'nurse')
        self.assertEqual(user.get_role(), 'Nurse')
    
    def test_default_role_is_patient(self):
        """Test that default role is 'patient'."""
        user = CustomUser.objects.create_user(
            username='default_user',
            email='default@example.com',
            password='testpass123'
        )
        self.assertEqual(user.role, 'patient')
    
    def test_user_string_representation(self):
        """Test user __str__ method."""
        user = CustomUser.objects.create_user(
            username='testuser',
            email='test@example.com',
            password='testpass123',
            role='doctor'
        )
        self.assertEqual(str(user), 'testuser (Doctor)')
    
    def test_email_uniqueness(self):
        """Test that email must be unique."""
        CustomUser.objects.create_user(
            username='user1',
            email='duplicate@example.com',
            password='testpass123'
        )
        with self.assertRaises(Exception):
            CustomUser.objects.create_user(
                username='user2',
                email='duplicate@example.com',
                password='testpass123'
            )
    
    def test_get_role_patient(self):
        """Test get_role() returns correct string for patient."""
        user = CustomUser.objects.create_user(
            username='patient',
            email='patient@example.com',
            password='testpass123',
            role='patient'
        )
        self.assertEqual(user.get_role(), 'Patient')


class PatientProfileModelTests(TestCase):
    """Test suite for PatientProfile model."""
    
    def setUp(self):
        """Set up test data."""
        self.patient_user = CustomUser.objects.create_user(
            username='patient1',
            email='patient1@example.com',
            password='testpass123',
            first_name='Jane',
            last_name='Doe',
            role='patient'
        )
    
    def test_create_patient_profile(self):
        """Test creating a patient profile."""
        profile = PatientProfile.objects.create(
            user=self.patient_user,
            medical_record_number='MRN001',
            first_name='Jane',
            last_name='Doe'
        )
        self.assertEqual(profile.user, self.patient_user)
        self.assertEqual(profile.first_name, 'Jane')
        self.assertEqual(profile.medical_record_number, 'MRN001')
    
    def test_patient_profile_one_to_one(self):
        """Test that patient profile has one-to-one relationship with user."""
        PatientProfile.objects.create(
            user=self.patient_user,
            medical_record_number='MRN001',
            first_name='Jane',
            last_name='Doe'
        )
        profile = self.patient_user.patient_profile
        self.assertEqual(profile.user.username, 'patient1')
    
    def test_patient_profile_medical_record_number_unique(self):
        """Test that medical record number is unique."""
        PatientProfile.objects.create(
            user=self.patient_user,
            medical_record_number='MRN001'
        )
        
        another_user = CustomUser.objects.create_user(
            username='patient2',
            email='patient2@example.com',
            password='testpass123',
            role='patient'
        )
        
        with self.assertRaises(Exception):
            PatientProfile.objects.create(
                user=another_user,
                medical_record_number='MRN001'
            )


class DailyQueueEntryModelTests(TestCase):
    """Test suite for DailyQueueEntry model."""
    
    def setUp(self):
        """Set up test data."""
        self.patient_user = CustomUser.objects.create_user(
            username='patient1',
            email='patient1@example.com',
            password='testpass123',
            role='patient'
        )
        self.patient_profile = PatientProfile.objects.create(
            user=self.patient_user,
            medical_record_number='MRN001',
            first_name='Jane',
            last_name='Doe'
        )
        self.doctor_user = CustomUser.objects.create_user(
            username='doctor1',
            email='doctor1@example.com',
            password='testpass123',
            role='doctor'
        )
    
    def test_create_queue_entry(self):
        """Test creating a daily queue entry."""
        entry = DailyQueueEntry.objects.create(
            patient=self.patient_user,
            assigned_doctor=self.doctor_user,
            chief_complaint='Headache',
            priority='medium',
            status='checked_in'
        )
        self.assertEqual(entry.patient, self.patient_user)
        self.assertEqual(entry.assigned_doctor, self.doctor_user)
        self.assertEqual(entry.chief_complaint, 'Headache')
        self.assertEqual(entry.priority, 'medium')
    
    def test_queue_entry_status_choices(self):
        """Test queue entry status choices."""
        entry = DailyQueueEntry.objects.create(
            patient=self.patient_user,
            chief_complaint='Headache',
            status='checked_in'
        )
        valid_statuses = ['checked_in', 'in_triage', 'pending_assignment', 'assigned', 
                         'in_service', 'awaiting_labs', 'ready_discharge', 'completed', 'cancelled']
        self.assertIn(entry.status, valid_statuses)
    
    def test_queue_entry_default_status(self):
        """Test that default status is 'checked_in'."""
        entry = DailyQueueEntry.objects.create(
            patient=self.patient_user,
            chief_complaint='Headache'
        )
        self.assertEqual(entry.status, 'checked_in')


class AssignmentHistoryModelTests(TestCase):
    """Test suite for AssignmentHistory model."""
    
    def setUp(self):
        """Set up test data."""
        # Create users
        self.patient_user = CustomUser.objects.create_user(
            username='patient1',
            email='patient1@example.com',
            password='testpass123',
            role='patient'
        )
        self.patient_profile = PatientProfile.objects.create(
            user=self.patient_user,
            medical_record_number='MRN001',
            first_name='Jane',
            last_name='Doe'
        )
        self.doctor1 = CustomUser.objects.create_user(
            username='doctor1',
            email='doctor1@example.com',
            password='testpass123',
            role='doctor'
        )
        self.doctor2 = CustomUser.objects.create_user(
            username='doctor2',
            email='doctor2@example.com',
            password='testpass123',
            role='doctor'
        )
        self.nurse = CustomUser.objects.create_user(
            username='nurse1',
            email='nurse1@example.com',
            password='testpass123',
            role='nurse'
        )
        
        # Create queue entry
        self.queue_entry = DailyQueueEntry.objects.create(
            patient=self.patient_user,
            assigned_doctor=self.doctor1,
            chief_complaint='Test complaint',
            status='checked_in'
        )
    
    def test_create_assignment_history_assigned(self):
        """Test creating assignment history for 'assigned' action."""
        history = AssignmentHistory.objects.create(
            queue_entry=self.queue_entry,
            action='assigned',
            to_doctor=self.doctor1,
            changed_by=self.nurse
        )
        self.assertEqual(history.queue_entry, self.queue_entry)
        self.assertEqual(history.action, 'assigned')
        self.assertEqual(history.to_doctor, self.doctor1)
    
    def test_create_assignment_history_reassigned(self):
        """Test creating assignment history for 'reassigned' action."""
        history = AssignmentHistory.objects.create(
            queue_entry=self.queue_entry,
            action='reassigned',
            from_doctor=self.doctor1,
            to_doctor=self.doctor2,
            changed_by=self.nurse
        )
        self.assertEqual(history.action, 'reassigned')
        self.assertEqual(history.from_doctor, self.doctor1)
        self.assertEqual(history.to_doctor, self.doctor2)
    
    def test_assignment_history_timestamp(self):
        """Test that timestamp is automatically set."""
        history = AssignmentHistory.objects.create(
            queue_entry=self.queue_entry,
            action='assigned',
            to_doctor=self.doctor1,
            changed_by=self.nurse
        )
        self.assertIsNotNone(history.timestamp)
    
    def test_assignment_history_with_priority_change(self):
        """Test tracking priority changes."""
        history = AssignmentHistory.objects.create(
            queue_entry=self.queue_entry,
            action='priority_changed',
            old_priority='medium',
            new_priority='high',
            changed_by=self.nurse
        )
        self.assertEqual(history.old_priority, 'medium')
        self.assertEqual(history.new_priority, 'high')
    
    def test_assignment_history_ordering(self):
        """Test that assignment history is ordered by timestamp descending."""
        # Create multiple history entries
        history1 = AssignmentHistory.objects.create(
            queue_entry=self.queue_entry,
            action='assigned',
            to_doctor=self.doctor1,
            changed_by=self.nurse
        )
        time.sleep(0.01)  # Ensure distinct timestamps
        history2 = AssignmentHistory.objects.create(
            queue_entry=self.queue_entry,
            action='reassigned',
            from_doctor=self.doctor1,
            to_doctor=self.doctor2,
            changed_by=self.nurse
        )
        
        histories = AssignmentHistory.objects.filter(queue_entry=self.queue_entry)
        # Most recent should be first
        self.assertEqual(histories[0].id, history2.id)
        # Oldest should be second
        self.assertEqual(histories[1].id, history1.id)


class DoctorAvailabilityModelTests(TestCase):
    """Test suite for DoctorAvailability model."""
    
    def setUp(self):
        """Set up test data."""
        self.doctor = CustomUser.objects.create_user(
            username='doctor1',
            email='doctor1@example.com',
            password='testpass123',
            role='doctor'
        )
    
    def test_create_doctor_availability(self):
        """Test creating doctor availability record."""
        availability = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=date.today(),
            status='available',
            current_patients=0
        )
        self.assertEqual(availability.doctor, self.doctor)
        self.assertEqual(availability.status, 'available')
    
    def test_doctor_availability_status_choices(self):
        """Test doctor availability status choices."""
        valid_statuses = ['available', 'busy', 'on_break', 'offline']
        
        for index, status in enumerate(valid_statuses):
            availability = DoctorAvailability.objects.create(
                doctor=self.doctor,
                date=date.today() + timedelta(days=index + 1),
                status=status,
                current_patients=0
            )
            self.assertEqual(availability.status, status)
    
    def test_doctor_availability_default_load(self):
        """Test that current load defaults to 0."""
        availability = DoctorAvailability.objects.create(
            doctor=self.doctor,
            date=date.today(),
            status='available'
        )
        self.assertEqual(availability.current_patients, 0)


class NurseNoteModelTests(TestCase):
    """Test suite for NurseNote model."""
    
    def setUp(self):
        """Set up test data."""
        self.patient_user = CustomUser.objects.create_user(
            username='patient1',
            email='patient1@example.com',
            password='testpass123',
            role='patient'
        )
        self.patient_profile = PatientProfile.objects.create(
            user=self.patient_user,
            medical_record_number='MRN001'
        )
        self.nurse_user = CustomUser.objects.create_user(
            username='nurse1',
            email='nurse1@example.com',
            password='testpass123',
            role='nurse'
        )
        self.queue_entry = DailyQueueEntry.objects.create(
            patient=self.patient_user,
            chief_complaint='Test complaint'
        )
    
    def test_create_nurse_note(self):
        """Test creating a nurse note."""
        note = NurseNote.objects.create(
            queue_entry=self.queue_entry,
            additional_notes='Patient appears stable',
            note_type='follow_up',
            nurse=self.nurse_user
        )
        self.assertEqual(note.queue_entry, self.queue_entry)
        self.assertEqual(note.additional_notes, 'Patient appears stable')
        self.assertEqual(note.note_type, 'follow_up')
    
    def test_nurse_note_default_type(self):
        """Test that default note type is 'triage'."""
        note = NurseNote.objects.create(
            queue_entry=self.queue_entry,
            additional_notes='Test note',
            nurse=self.nurse_user
        )
        self.assertEqual(note.note_type, 'triage')
    
    def test_nurse_note_types(self):
        """Test various nurse note types."""
        note_types = ['triage', 'follow_up', 'medication', 'discharge']
        
        for note_type in note_types:
            note = NurseNote.objects.create(
                queue_entry=self.queue_entry,
                additional_notes=f'Test {note_type} note',
                note_type=note_type,
                nurse=self.nurse_user
            )
            self.assertEqual(note.note_type, note_type)


class NurseTodoTaskModelTests(TestCase):
    """Test suite for NurseTodoTask model."""
    
    def setUp(self):
        """Set up test data."""
        self.nurse_user = CustomUser.objects.create_user(
            username='nurse1',
            email='nurse1@example.com',
            password='testpass123',
            role='nurse'
        )
    
    def test_create_todo_task(self):
        """Test creating a nurse todo task."""
        task = NurseTodoTask.objects.create(
            nurse=self.nurse_user,
            task_description='Check vitals for Room 302',
            patient_room=302,
            completed=False
        )
        self.assertEqual(task.nurse, self.nurse_user)
        self.assertEqual(task.task_description, 'Check vitals for Room 302')
        self.assertEqual(task.patient_room, 302)
        self.assertFalse(task.completed)
    
    def test_todo_task_default_not_completed(self):
        """Test that tasks default to not completed."""
        task = NurseTodoTask.objects.create(
            nurse=self.nurse_user,
            task_description='Test task'
        )
        self.assertFalse(task.completed)
    
    def test_todo_task_with_patient_name(self):
        """Test creating a task with patient name."""
        task = NurseTodoTask.objects.create(
            nurse=self.nurse_user,
            task_description='Discharge patient',
            patient_name='John Doe',
            completed=False
        )
        self.assertEqual(task.patient_name, 'John Doe')
    
    def test_mark_task_completed(self):
        """Test marking a task as completed."""
        task = NurseTodoTask.objects.create(
            nurse=self.nurse_user,
            task_description='Administer medication'
        )
        self.assertFalse(task.completed)
        
        task.completed = True
        task.save()
        
        refreshed_task = NurseTodoTask.objects.get(id=task.id)
        self.assertTrue(refreshed_task.completed)
