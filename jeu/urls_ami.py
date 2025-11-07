from django.urls import path
from . import views_ami

urlpatterns = [
    # Gestion des amis
    path('amis/', views_ami.ListeAmis.as_view(), name='liste_amis'),
    path('amis/demandes/', views_ami.DemandesRecues.as_view(), name='demandes_amis'),
    path('amis/demander/', views_ami.EnvoyerDemandeAmi.as_view(), name='demander_ami'),
    path('amis/repondre/<int:pk>/', views_ami.RepondreDemandeAmi.as_view(), name='repondre_demande_ami'),
    path('amis/supprimer/<int:ami_id>/', views_ami.SupprimerAmi.as_view(), name='supprimer_ami'),
    
    # Recherche de joueurs
    path('joueurs/rechercher/', views_ami.rechercher_joueur, name='rechercher_joueur'),
]
