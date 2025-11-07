from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone

class ProfilJoueur(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    victoires = models.IntegerField(default=0)
    defaites = models.IntegerField(default=0)
    egalites = models.IntegerField(default=0)
    total_parties = models.IntegerField(default=0)
    date_inscription = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Profil de {self.user.username}"

@receiver(post_save, sender=User)
def creer_profil_joueur(sender, instance, created, **kwargs):
    if created:
        ProfilJoueur.objects.create(user=instance)

class Partie(models.Model):
    code = models.CharField(max_length=6, unique=True)
    joueur_blanc = models.ForeignKey(User, related_name='parties_blanches', on_delete=models.CASCADE)
    joueur_noir = models.ForeignKey(User, related_name='parties_noires', null=True, on_delete=models.SET_NULL)
    etat = models.JSONField(default=dict)
    statut = models.CharField(max_length=20, choices=[
        ('EN_ATTENTE', 'En attente'),
        ('EN_COURS', 'En cours'),
        ('TERMINEE', 'Terminée')
    ])
    gagnant = models.ForeignKey(User, null=True, on_delete=models.SET_NULL, related_name='parties_gagnees')
    date_creation = models.DateTimeField(auto_now_add=True)
    date_fin = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Partie {self.code} - {self.get_statut_display()}"

class MessageChat(models.Model):
    """Modèle pour les messages du chat"""
    partie = models.ForeignKey(Partie, on_delete=models.CASCADE, related_name='messages')
    expediteur = models.ForeignKey(User, on_delete=models.CASCADE)
    contenu = models.TextField()
    date_envoi = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['date_envoi']

    def __str__(self):
        return f"{self.expediteur.username} - {self.date_envoi}"

class ParametresUtilisateur(models.Model):
    """Modèle pour les paramètres utilisateur"""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='parametres')
    theme_sombre = models.BooleanField(default=False)
    notifications_email = models.BooleanField(default=True)
    notifications_son = models.BooleanField(default=True)
    langue = models.CharField(max_length=10, default='fr')
    date_modification = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Paramètres de {self.user.username}"

class PartieHorsLigne(models.Model):
    """Modèle pour les parties jouées en mode hors ligne"""
    joueur = models.ForeignKey(User, on_delete=models.CASCADE, related_name='parties_hors_ligne')
    nom_partie = models.CharField(max_length=100, default='Partie sans titre')
    etat = models.JSONField(default=dict)
    date_creation = models.DateTimeField(auto_now_add=True)
    date_modification = models.DateTimeField(auto_now=True)
    terminee = models.BooleanField(default=False)
    gagnant = models.CharField(max_length=10, blank=True, null=True, choices=[
        ('blanc', 'Blanc'),
        ('noir', 'Noir'),
        ('nul', 'Match nul')
    ])
    
    class Meta:
        ordering = ['-date_modification']
        verbose_name = 'Partie hors ligne'
        verbose_name_plural = 'Parties hors ligne'
    
    def __str__(self):
        return f"{self.nom_partie} - {self.joueur.username}"

class Amitie(models.Model):
    """Modèle pour gérer les relations d'amitié entre utilisateurs"""
    STATUT_CHOICES = [
        ('attente', 'En attente'),
        ('accepte', 'Acceptée'),
        ('refuse', 'Refusée'),
    ]
    
    demandeur = models.ForeignKey(User, on_delete=models.CASCADE, related_name='demandes_envoyees')
    destinataire = models.ForeignKey(User, on_delete=models.CASCADE, related_name='demandes_recues')
    statut = models.CharField(max_length=10, choices=STATUT_CHOICES, default='attente')
    date_demande = models.DateTimeField(auto_now_add=True)
    date_reponse = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        unique_together = ('demandeur', 'destinataire')
        verbose_name = 'Amitié'
        verbose_name_plural = 'Amitiés'
    
    def __str__(self):
        return f"{self.demandeur} → {self.destinataire} ({self.get_statut_display()})"
    
    def accepter(self):
        self.statut = 'accepte'
        self.date_reponse = timezone.now()
        self.save()
    
    def refuser(self):
        self.statut = 'refuse'
        self.date_reponse = timezone.now()
        self.save()

@receiver(post_save, sender=User)
def creer_parametres_utilisateur(sender, instance, created, **kwargs):
    if created:
        ParametresUtilisateur.objects.create(user=instance)
