from django.urls import path, include
from . import views
from .views import (
    ListeMessagesChat, ParametresUtilisateurView,
    ListePartiesHorsLigne, PartieHorsLigneDetail, jouer_coup_hors_ligne,
    AccueilView
)

urlpatterns = [
    # Page d'accueil
    path('', AccueilView.as_view(), name='accueil'),
    
    # Authentification
    path('inscription/', views.s_inscrire, name='inscription'),
    path('connexion/', views.se_connecter, name='connexion'),
    
    # Parties
    path('partie/creer/', views.creer_partie, name='creer_partie'),
    path('partie/rejoindre/<str:code>/', views.rejoindre_partie, name='rejoindre_partie'),
    path('partie/<int:partie_id>/jouer/', views.jouer_coup, name='jouer_coup'),
    path('partie/<int:partie_id>/etat/', views.etat_partie, name='etat_partie'),
    
    # Profil et paramètres
    path('profil/', views.profil, name='profil'),
    path('deconnexion/', views.deconnexion, name='deconnexion'),
    
    # Chat
    path('partie/<int:partie_id>/messages/', ListeMessagesChat.as_view(), name='messages_chat'),
    
    # Paramètres utilisateur
    path('parametres/', ParametresUtilisateurView.as_view(), name='parametres_utilisateur'),
    
    # Mode hors ligne
    path('hors-ligne/parties/', ListePartiesHorsLigne.as_view(), name='liste_parties_hors_ligne'),
    path('hors-ligne/parties/<int:id>/', PartieHorsLigneDetail.as_view(), name='detail_partie_hors_ligne'),
    path('hors-ligne/parties/<int:partie_id>/jouer/', jouer_coup_hors_ligne, name='jouer_coup_hors_ligne'),
    
    # Classement
    path('classement/', views.classement_joueurs, name='classement_joueurs'),
    
    # Amis
    path('api/amis/', include('jeu.urls_ami')),
]
