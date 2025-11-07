from django.apps import AppConfig

class JeuConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'jeu'
    
    def ready(self):
        # Importer les signaux pour s'assurer qu'ils sont enregistrés
        import jeu.signals  # noqa
