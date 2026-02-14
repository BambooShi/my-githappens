from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models.models import CustomUser

# Register your models here.
class CustomUserAdmin(UserAdmin):
    # This adds the 'role' field to the "User Info" section in the edit page
    fieldsets = UserAdmin.fieldsets + (
        (None, {'fields': ('role',)}),
    )

    # This adds the 'role' field to the "Add User" page
    add_fieldsets = UserAdmin.add_fieldsets + (
        (None, {'fields': ('role',)}),
    )

    # This makes 'role' show up in the list of users (the table view)
    list_display = ['username', 'email', 'role', 'is_staff']

admin.site.register(CustomUser, CustomUserAdmin)