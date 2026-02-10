from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import CustomUser

# Register your models here.
class CustomUserAdmin(UserAdmin):
    # Add your custom fields to the 'fieldsets' to make them editable in admin
    fieldsets = UserAdmin.fieldsets + (
        ('Role Info', {'fields': ('is_doctor', 'is_nurse', 'is_patient', 'phone_number')}),
    )

admin.site.register(CustomUser, CustomUserAdmin)