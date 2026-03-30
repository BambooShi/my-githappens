"""
Management command to add test patient profiles to the database.
Usage: python manage.py add_test_patients
"""

from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from api.models import PatientProfile
import random
# test .yaml trigger
User = get_user_model()

TEST_PATIENTS = [
    {
        'username': 'john_doe',
        'email': 'john@example.com',
        'first_name': 'John',
        'last_name': 'Doe',
        'mrn': 'PAT000001',
        'age': 45,
        'gender': 'male',
        'date_of_birth': '1980-05-15',
    },
    {
        'username': 'jane_smith',
        'email': 'jane@example.com',
        'first_name': 'Jane',
        'last_name': 'Smith',
        'mrn': 'PAT000002',
        'age': 38,
        'gender': 'female',
        'date_of_birth': '1986-10-22',
    },
    {
        'username': 'michael_brown',
        'email': 'michael@example.com',
        'first_name': 'Michael',
        'last_name': 'Brown',
        'mrn': 'PAT000003',
        'age': 62,
        'gender': 'male',
        'date_of_birth': '1962-03-08',
    },
    {
        'username': 'sarah_wilson',
        'email': 'sarah@example.com',
        'first_name': 'Sarah',
        'last_name': 'Wilson',
        'mrn': 'PAT000004',
        'age': 29,
        'gender': 'female',
        'date_of_birth': '1997-12-10',
    },
    {
        'username': 'robert_johnson',
        'email': 'robert@example.com',
        'first_name': 'Robert',
        'last_name': 'Johnson',
        'mrn': 'PAT000005',
        'age': 55,
        'gender': 'male',
        'date_of_birth': '1969-07-20',
    },
    {
        'username': 'emily_davis',
        'email': 'emily@example.com',
        'first_name': 'Emily',
        'last_name': 'Davis',
        'mrn': 'PAT000006',
        'age': 34,
        'gender': 'female',
        'date_of_birth': '1990-11-05',
    },
]


class Command(BaseCommand):
    help = 'Add test patient profiles to the database'

    def handle(self, *args, **options):
        created_count = 0
        skipped_count = 0

        for patient_data in TEST_PATIENTS:
            username = patient_data['username']

            # Check if user already exists
            if User.objects.filter(username=username).exists():
                self.stdout.write(
                    self.style.WARNING(f'Skipped: User "{username}" already exists')
                )
                skipped_count += 1
                continue

            # Create User
            user = User.objects.create_user(
                username=username,
                email=patient_data['email'],
                first_name=patient_data['first_name'],
                last_name=patient_data['last_name'],
                password='testpass123',  # Default test password
                role='patient',
            )

            # Create PatientProfile
            PatientProfile.objects.create(
                user=user,
                medical_record_number=patient_data['mrn'],
                age=patient_data['age'],
                gender=patient_data['gender'],
                date_of_birth=patient_data['date_of_birth'],
                allergies='None',
            )

            self.stdout.write(
                self.style.SUCCESS(
                    f'Created patient: {patient_data["first_name"]} {patient_data["last_name"]} (MRN: {patient_data["mrn"]})'
                )
            )
            created_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'\n✓ Process complete: {created_count} created, {skipped_count} skipped'
            )
        )
