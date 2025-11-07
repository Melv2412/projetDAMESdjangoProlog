"""
Signaux pour l'application jeu
"""
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.contrib.auth import get_user_model
from .models import ProfilJoueur

User = get_user_model()

@receiver(post_save, sender=User)
def create_user_profile(sender, instance, created, **kwargs):
    """
    Crée un profil joueur automatiquement lorsqu'un nouvel utilisateur est créé
    """
    if created:
        ProfilJoueur.objects.create(user=instance)

@receiver(post_save, sender=User)
def save_user_profile(sender, instance, **kwargs):
    """
    Sauvegarde le profil joueur lorsque l'utilisateur est sauvegardé
    """
    instance.profiljoueur.save()
