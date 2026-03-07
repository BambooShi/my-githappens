from django.apps import AppConfig

# Configure the API app
class ApiConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'api'

    def ready(self):
        import api.models # Ensure signal handlers are connected when the app is ready