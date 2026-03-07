"""
Management command to add test doctor profiles to the database.
Usage: python manage.py add_test_doctors
"""

from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from api.models import DoctorAvailability
from datetime import date, timedelta

User = get_user_model()

TEST_DOCTORS = [
    {
        'username': 'dr_alice',
        'email': 'alice@hospital.com',
        'first_name': 'Alice',
        'last_name': 'Smith',
        'specialization': 'Cardiology',
        'available': True,
    },
    {
        'username': 'dr_bob',
        'email': 'bob@hospital.com',
        'first_name': 'Bob',
        'last_name': 'Johnson',
        'specialization': 'General Practice',
        'available': True,
    },
    {
        'username': 'dr_carol',
        'email': 'carol@hospital.com',
        'first_name': 'Carol',
        'last_name': 'Williams',
        'specialization': 'Pediatrics',
        'available': True,
    },
    {
        'username': 'dr_david',
        'email': 'david@hospital.com',
        'first_name': 'David',
        'last_name': 'Brown',
        'specialization': 'Orthopedics',
        'available': True,
    },
    {
        'username': 'dr_eve',
        'email': 'eve@hospital.com',
        'first_name': 'Eve',
        'last_name': 'Martinez',
        'specialization': 'Neurology',
        'available': False,
    },
    {
        'username': 'dr_frank',
        'email': 'frank@hospital.com',
        'first_name': 'Frank',
        'last_name': 'Taylor',
        'specialization': 'Dermatology',
        'available': False,
    },
]

class Command(BaseCommand):
    help = 'Add test doctor profiles to the database'

    def handle(self, *args, **options):
        created_count = 0
        skipped_count = 0
        today = date.today()

        for doctor_data in TEST_DOCTORS:
            username = doctor_data['username']
            is_available = doctor_data.get('available', True)

            # Check if user already exists
            if User.objects.filter(username=username).exists():
                self.stdout.write(
                    self.style.WARNING(f'Skipped: User "{username}" already exists')
                )
                skipped_count += 1
                continue

            # Create Doctor User
            doctor_user = User.objects.create_user(
                username=username,
                email=doctor_data['email'],
                first_name=doctor_data['first_name'],
                last_name=doctor_data['last_name'],
                password='testpass123',  # Default test password
                role='doctor',
            )

            # Only create availability records if doctor is available
            if is_available:
                # Create DoctorAvailability records for the next 7 days
                for days_offset in range(7):
                    availability_date = today + timedelta(days=days_offset)
                    # Skip weekends for simplicity
                    if availability_date.weekday() < 5:  # Monday=0, Friday=4
                        DoctorAvailability.objects.create(
                            doctor=doctor_user,
                            date=availability_date,
                            status='available',
                            max_patients=5,
                        )
                status_text = '✓ Available'
            else:
                                # Create DoctorAvailability records for the next 7 days
                for days_offset in range(7):
                    availability_date = today + timedelta(days=days_offset)
                    # Skip weekends for simplicity
                    if availability_date.weekday() < 5:  # Monday=0, Friday=4
                        DoctorAvailability.objects.create(
                            doctor=doctor_user,
                            date=availability_date,
                            status='offline',
                            max_patients=5,
                        )
                status_text = '✗ Unavailable'

            self.stdout.write(
                self.style.SUCCESS(
                    f'Created doctor: Dr. {doctor_data["first_name"]} {doctor_data["last_name"]} ({doctor_data["specialization"]}) - {status_text}'
                )
            )
            created_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f'\n✓ Process complete: {created_count} created, {skipped_count} skipped'
            )
        )
