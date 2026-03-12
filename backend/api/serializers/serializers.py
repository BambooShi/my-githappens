from django.contrib.auth import get_user_model
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework import serializers
from ..models import PatientDirectoryEntry
from django.utils import timezone
from api.models import DoctorAvailability

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    role = serializers.CharField(required=True)
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ('username', 'password', 'email', 'role', 'first_name', 'last_name')
        extra_kwargs = {'password': {'write_only': True}}

    def create(self, validated_data):
        # Use create_user so the password gets hashed!
        user = User.objects.create_user(
            username=validated_data['username'],
            email=validated_data.get('email'),
            password=validated_data['password'],
            role=validated_data.get('role'),
            first_name=validated_data.get('first_name', ''),
            last_name=validated_data.get('last_name', '')
        )
        
        # ===== TEMPORARY: Auto-create DoctorAvailability record =====
        # TODO: Remove this once proper doctor check-in feature is implemented
        # This allows newly registered doctors to appear in nurse's assignment list
        # without requiring manual availability creation.
        # Future implementation: Doctors will check-in via dashboard to create
        # availability records for days they're working.
        if user.role == 'doctor':
            DoctorAvailability.objects.create(
                doctor=user,
                date=timezone.now().date(),
                status='available',
                current_patients=0,
                max_patients=10,   # Default capacity
                specialties=[],    # Empty for now, can be set via admin later
            )
        # ===== END TEMPORARY CODE =====
        
        return user
    

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        # The default result (access/refresh tokens)
        data = super().validate(attrs)
        
        # Custom data you want to include
        data['username'] = self.user.username
        
        # Determine role based on your boolean fields
        if self.user.role == 'doctor':
            data['role'] = 'doctor'
        elif self.user.role == 'nurse':
            data['role'] = 'nurse'
        else:
            data['role'] = 'patient'

        return data


class PatientLookupSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('username', 'first_name', 'last_name')


class PatientDirectoryEntrySerializer(serializers.ModelSerializer):
    patient_username = serializers.CharField(write_only=True, required=False)
    username = serializers.CharField(source='patient.username', read_only=True)
    first_name = serializers.CharField(source='patient.first_name', read_only=True)
    last_name = serializers.CharField(source='patient.last_name', read_only=True)
    date_of_birth = serializers.SerializerMethodField()
    gender = serializers.SerializerMethodField()
    height_cm = serializers.SerializerMethodField()
    weight_kg = serializers.SerializerMethodField()

    class Meta:
        model = PatientDirectoryEntry
        fields = (
            'id',
            'patient_username',
            'username',
            'first_name',
            'last_name',
            'date_of_birth',
            'gender',
            'height_cm',
            'weight_kg',
            'complaint',
            'admitted_at',
            'status',
            'urgent',
        )

    def _get_profile(self, obj):
        try:
            return obj.patient.patient_profile
        except Exception:
            return None

    def get_date_of_birth(self, obj):
        profile = self._get_profile(obj)
        return str(profile.date_of_birth) if profile and profile.date_of_birth else None

    def get_gender(self, obj):
        profile = self._get_profile(obj)
        return profile.gender if profile else None

    def get_height_cm(self, obj):
        profile = self._get_profile(obj)
        return float(profile.height_cm) if profile and profile.height_cm is not None else None

    def get_weight_kg(self, obj):
        profile = self._get_profile(obj)
        return float(profile.weight_kg) if profile and profile.weight_kg is not None else None

    def validate_patient_username(self, value):
        username = value.strip()
        try:
            patient = User.objects.get(username=username)
        except User.DoesNotExist as exc:
            raise serializers.ValidationError('Patient username not found.') from exc

        if patient.role != 'patient':
            raise serializers.ValidationError('Username must belong to a patient user.')

        return username

    def create(self, validated_data):
        patient_username = validated_data.pop('patient_username', '').strip()
        patient = User.objects.get(username=patient_username)
        return PatientDirectoryEntry.objects.create(patient=patient, **validated_data)