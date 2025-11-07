from rest_framework import status, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny, IsAdminUser
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth import authenticate, login, logout
from django.views.generic import TemplateView
from django.shortcuts import render
from django.template import RequestContext
from django.http import HttpResponseServerError, HttpResponseNotFound
from django.contrib.auth.models import User
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework.views import APIView
from .models import ProfilJoueur, Partie, MessageChat, ParametresUtilisateur, PartieHorsLigne
from .serializers import (
    MessageChatSerializer, 
    ParametresUtilisateurSerializer, 
    PartieHorsLigneSerializer,
    ProfilJoueurSerializer
)
from .services.prolog_service import prolog_service
import random
import string

@api_view(['POST'])
@permission_classes([AllowAny])
def s_inscrire(request):
    username = request.data.get('username')
    password = request.data.get('password')
    email = request.data.get('email')
    
    if User.objects.filter(username=username).exists():
        return Response(
            {'error': 'Ce nom d\'utilisateur est déjà pris'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    user = User.objects.create_user(
        username=username,
        password=password,
        email=email
    )
    
    # Créer les paramètres par défaut pour le nouvel utilisateur
    ParametresUtilisateur.objects.create(user=user)
    
    return Response({
        'message': 'Inscription réussie',
        'user_id': user.id,
        'username': user.username,
        'email': user.email
    })

@api_view(['POST'])
@permission_classes([AllowAny])
def se_connecter(request):
    username = request.data.get('username')
    password = request.data.get('password')
    
    user = authenticate(username=username, password=password)
    
    if user is not None:
        refresh = RefreshToken.for_user(user)
        return Response({
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'parametres': {
                    'theme_sombre': user.parametres.theme_sombre if hasattr(user, 'parametres') else False,
                    'langue': user.parametres.langue if hasattr(user, 'parametres') else 'fr'
                }
            }
        })
    
    return Response(
        {'error': 'Identifiants invalides'},
        status=status.HTTP_401_UNAUTHORIZED
    )

def initialiser_plateau():
    """Initialise un nouveau plateau de jeu"""
    return {
        'plateau': [
            [' ', 'b', ' ', 'b', ' ', 'b', ' ', 'b'],
            ['b', ' ', 'b', ' ', 'b', ' ', 'b', ' '],
            [' ', 'b', ' ', 'b', ' ', 'b', ' ', 'b'],
            [' ', ' ', ' ', ' ', ' ', ' ', ' ', ' '],
            [' ', ' ', ' ', ' ', ' ', ' ', ' ', ' '],
            ['n', ' ', 'n', ' ', 'n', ' ', 'n', ' '],
            [' ', 'n', ' ', 'n', ' ', 'n', ' ', 'n'],
            ['n', ' ', 'n', ' ', 'n', ' ', 'n', ' ']
        ],
        'tour': 'blanc',
        'statut': 'en_attente'
    }

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def creer_partie(request):
    # Générer un code unique
    while True:
        code = ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))
        if not Partie.objects.filter(code=code).exists():
            break
    
    # Créer une nouvelle partie
    partie = Partie.objects.create(
        code=code,
        joueur_blanc=request.user,
        statut='EN_ATTENTE',
        etat=initialiser_plateau()
    )
    
    return Response({
        'code': code,
        'partie_id': partie.id
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def rejoindre_partie(request, code):
    try:
        partie = Partie.objects.get(code=code, statut='EN_ATTENTE')
        if partie.joueur_blanc == request.user:
            return Response(
                {'error': 'Vous êtes déjà dans cette partie'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        partie.joueur_noir = request.user
        partie.statut = 'EN_COURS'
        partie.save()
        
        return Response({
            'message': 'Partie rejointe avec succès',
            'partie_id': partie.id
        })
        
    except Partie.DoesNotExist:
        return Response(
            {'error': 'Partie non trouvée ou déjà commencée'},
            status=status.HTTP_404_NOT_FOUND
        )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def jouer_coup(request, partie_id):
    try:
        partie = Partie.objects.get(id=partie_id)
        if partie.statut != 'EN_COURS':
            return Response(
                {'error': 'Cette partie n\'est pas en cours'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Vérifier que c'est bien le tour du joueur
        joueur_couleur = 'blanc' if request.user == partie.joueur_blanc else 'noir'
        if partie.etat.get('tour') != joueur_couleur:
            return Response(
                {'error': 'Ce n\'est pas votre tour'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Valider le coup avec Prolog
        coup = request.data.get('coup')
        resultat = prolog_service.query('valider_coup', {
            'etat': partie.etat,
            'coup': coup,
            'joueur': joueur_couleur
        })
        
        if not resultat or not resultat.get('valide'):
            return Response(
                {'error': 'Coup invalide'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Mettre à jour l'état de la partie
        partie.etat = resultat.get('nouvel_etat', partie.etat)
        
        # Vérifier la fin de partie
        if resultat.get('fin_partie'):
            partie.statut = 'TERMINEE'
            partie.gagnant = request.user
            
            # Mettre à jour les statistiques
            profil = request.user.profiljoueur
            profil.victoires += 1
            profil.total_parties += 1
            profil.save()
            
            # Mettre à jour les statistiques du perdant
            perdant = partie.joueur_blanc if request.user == partie.joueur_noir else partie.joueur_noir
            if perdant:
                perdant_profil = perdant.profiljoueur
                perdant_profil.defaites += 1
                perdant_profil.total_parties += 1
                perdant_profil.save()
        
        partie.save()
        
        return Response({
            'etat': partie.etat,
            'statut': partie.statut,
            'gagnant': partie.gagnant.username if partie.gagnant else None
        })
        
    except Partie.DoesNotExist:
        return Response(
            {'error': 'Partie non trouvée'},
            status=status.HTTP_404_NOT_FOUND
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def etat_partie(request, partie_id):
    try:
        partie = Partie.objects.get(id=partie_id)
        return Response({
            'etat': partie.etat,
            'statut': partie.statut,
            'joueur_blanc': partie.joueur_blanc.username,
            'joueur_noir': partie.joueur_noir.username if partie.joueur_noir else None,
            'gagnant': partie.gagnant.username if partie.gagnant else None
        })
    except Partie.DoesNotExist:
        return Response(
            {'error': 'Partie non trouvée'},
            status=status.HTTP_404_NOT_FOUND
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def profil(request):
    """
    Récupère les informations du profil de l'utilisateur connecté
    """
    user = request.user
    profil = ProfilJoueur.objects.get(user=user)
    
    # Calculer les statistiques
    total_parties = profil.victoires + profil.defaites + profil.egalites
    pourcentage_victoires = (profil.victoires / total_parties * 100) if total_parties > 0 else 0
    
    return Response({
        'username': user.username,
        'email': user.email,
        'date_inscription': profil.date_inscription,
        'statistiques': {
            'victoires': profil.victoires,
            'defaites': profil.defaites,
            'egalites': profil.egalites,
            'total_parties': total_parties,
            'pourcentage_victoires': round(pourcentage_victoires, 2)
        }
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def deconnexion(request):
    """Déconnexion de l'utilisateur"""
    logout(request)
    return Response({'message': 'Déconnexion réussie'}, status=status.HTTP_200_OK)

@api_view(['GET'])
@permission_classes([AllowAny])
def classement_joueurs(request):
    """
    Retourne le classement des joueurs triés par nombre de victoires
    """
    # Récupérer tous les profils avec les utilisateurs associés
    profils = ProfilJoueur.objects.select_related('user').filter(
        user__is_active=True
    ).order_by('-victoires', 'defaites', '-total_parties')
    
    # Calculer le ratio de victoires pour chaque joueur
    classement = []
    for index, profil in enumerate(profils, 1):
        ratio = (profil.victoires / profil.total_parties * 100) if profil.total_parties > 0 else 0
        classement.append({
            'position': index,
            'username': profil.user.username,
            'victoires': profil.victoires,
            'defaites': profil.defaites,
            'egalites': profil.egalites,
            'total_parties': profil.total_parties,
            'ratio': round(ratio, 2),
            'date_inscription': profil.user.date_joined
        })
    
    return Response(classement, status=status.HTTP_200_OK)

class AccueilView(TemplateView):
    """Vue pour la page d'accueil"""
    template_name = 'jeu/index.html'
    
    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        # Ajouter des données supplémentaires au contexte si nécessaire
        context['is_authenticated'] = self.request.user.is_authenticated
        return context

# Vues personnalisées pour les erreurs HTTP

def handler404(request, exception, template_name='404.html'):
    """
    Gestion personnalisée des erreurs 404 (Page non trouvée)
    """
    context = {
        'request': request,
        'exception': exception
    }
    return HttpResponseNotFound(render(request, template_name, context))

def handler500(request, template_name='500.html'):
    """
    Gestion personnalisée des erreurs 500 (Erreur serveur)
    """
    context = {
        'request': request
    }
    return HttpResponseServerError(render(request, template_name, context))

class ListeMessagesChat(generics.ListCreateAPIView):
    """API pour la liste des messages d'un chat de partie"""
    serializer_class = MessageChatSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        partie_id = self.kwargs['partie_id']
        return MessageChat.objects.filter(partie_id=partie_id).order_by('date_envoi')[:50]

    def perform_create(self, serializer):
        partie = Partie.objects.get(id=self.kwargs['partie_id'])
        serializer.save(expediteur=self.request.user, partie=partie)

class ParametresUtilisateurView(APIView):
    """API pour gérer les paramètres utilisateur"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        parametres, created = ParametresUtilisateur.objects.get_or_create(user=request.user)
        serializer = ParametresUtilisateurSerializer(parametres)
        return Response(serializer.data)

    def patch(self, request):
        parametres = ParametresUtilisateur.objects.get(user=request.user)
        serializer = ParametresUtilisateurSerializer(parametres, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

# Vues pour le mode hors ligne
class ListePartiesHorsLigne(generics.ListCreateAPIView):
    """Liste et création des parties hors ligne"""
    serializer_class = PartieHorsLigneSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return PartieHorsLigne.objects.filter(joueur=self.request.user)

    def perform_create(self, serializer):
        etat_initial = initialiser_plateau()
        etat_initial['mode'] = 'hors_ligne'
        serializer.save(
            joueur=self.request.user,
            etat=etat_initial,
            nom_partie=f"Partie du {timezone.now().strftime('%d/%m/%Y %H:%M')}"
        )

class PartieHorsLigneDetail(generics.RetrieveUpdateDestroyAPIView):
    """Détail, mise à jour et suppression d'une partie hors ligne"""
    serializer_class = PartieHorsLigneSerializer
    permission_classes = [IsAuthenticated]
    lookup_field = 'id'
    
    def get_queryset(self):
        return PartieHorsLigne.objects.filter(joueur=self.request.user)

    def perform_update(self, serializer):
        # Mettre à jour la date de modification
        serializer.save(date_modification=timezone.now())

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def jouer_coup_hors_ligne(request, partie_id):
    """Jouer un coup en mode hors ligne"""
    try:
        partie = PartieHorsLigne.objects.get(id=partie_id, joueur=request.user)
    except PartieHorsLigne.DoesNotExist:
        return Response(
            {'error': 'Partie non trouvée ou accès refusé'},
            status=status.HTTP_404_NOT_FOUND
        )
    
    if partie.terminee:
        return Response(
            {'error': 'Cette partie est terminée'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Récupérer le coup depuis la requête
    coup = request.data.get('coup')
    if not coup:
        return Response(
            {'error': 'Aucun coup fourni'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Mettre à jour l'état du plateau
    try:
        # Vérifier si c'est au tour de l'IA (si nécessaire)
        if 'adversaire_ia' in request.data.get('options', {}) and \
           request.data['options']['adversaire_ia']:
            # Logique pour le coup de l'IA
            # À implémenter selon votre logique de jeu
            pass
            
        # Mettre à jour l'état de la partie
        partie.etat = request.data.get('etat', partie.etat)
        partie.save()
        
        return Response({
            'message': 'Coup joué avec succès',
            'etat': partie.etat
        })
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_400_BAD_REQUEST
        )
