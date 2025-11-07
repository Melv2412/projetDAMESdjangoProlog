from rest_framework import status, generics, permissions
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Q
from django.contrib.auth import get_user_model

from .models import Amitie, ProfilJoueur
from .serializers_ami import AmitieSerializer, AmiProfilSerializer

User = get_user_model()

class ListeAmis(generics.ListAPIView):
    """Liste des amis de l'utilisateur connecté"""
    serializer_class = AmiProfilSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        # Récupérer les profils des amis acceptés
        amities_acceptees = Amitie.objects.filter(
            Q(demandeur=self.request.user, statut='accepte') |
            Q(destinataire=self.request.user, statut='accepte')
        )
        
        # Récupérer les profils des amis
        amis_ids = []
        for amitie in amities_acceptees:
            if amitie.demandeur == self.request.user:
                amis_ids.append(amitie.destinataire.id)
            else:
                amis_ids.append(amitie.demandeur.id)
        
        return ProfilJoueur.objects.filter(user_id__in=amis_ids)


class DemandesRecues(generics.ListAPIView):
    """Liste des demandes d'ami reçues"""
    serializer_class = AmitieSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Amitie.objects.filter(
            destinataire=self.request.user,
            statut='attente'
        )


class EnvoyerDemandeAmi(generics.CreateAPIView):
    """Envoyer une demande d'ami"""
    serializer_class = AmitieSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def perform_create(self, serializer):
        serializer.save(demandeur=self.request.user)


class RepondreDemandeAmi(generics.UpdateAPIView):
    """Accepter ou refuser une demande d'ami"""
    serializer_class = AmitieSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Amitie.objects.filter(
            destinataire=self.request.user,
            statut='attente'
        )
    
    def update(self, request, *args, **kwargs):
        instance = self.get_object()
        accepter = request.data.get('accepter', False)
        
        if accepter:
            instance.accepter()
            return Response({
                'status': 'Demande acceptée',
                'ami': instance.demandeur.username
            })
        else:
            instance.refuser()
            return Response({
                'status': 'Demande refusée',
                'utilisateur': instance.demandeur.username
            })


class SupprimerAmi(generics.DestroyAPIView):
    """Supprimer un ami"""
    serializer_class = AmitieSerializer
    permission_classes = [permissions.IsAuthenticated]
    
    def get_queryset(self):
        return Amitie.objects.filter(
            Q(demandeur=self.request.user, statut='accepte') |
            Q(destinataire=self.request.user, statut='accepte')
        )
    
    def get_object(self):
        queryset = self.get_queryset()
        ami_id = self.kwargs.get('ami_id')
        return get_object_or_404(
            queryset,
            Q(demandeur_id=ami_id) | Q(destinataire_id=ami_id)
        )


@api_view(['GET'])
@permission_classes([permissions.IsAuthenticated])
def rechercher_joueur(request):
    """Rechercher un joueur par nom d'utilisateur"""
    query = request.query_params.get('q', '').strip()
    
    if len(query) < 3:
        return Response(
            {'error': 'La recherche doit contenir au moins 3 caractères'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Exclure l'utilisateur connecté et les utilisateurs déjà amis
    amis_acceptes = Amitie.objects.filter(
        Q(demandeur=request.user, statut='accepte') |
        Q(destinataire=request.user, statut='accepte')
    )
    
    amis_ids = []
    for amitie in amis_acceptes:
        if amitie.demandeur == request.user:
            amis_ids.append(amitie.destinataire.id)
        else:
            amis_ids.append(amitie.demandeur.id)
    
    # Recherche des utilisateurs correspondants
    utilisateurs = User.objects.filter(
        username__icontains=query
    ).exclude(
        id=request.user.id
    ).exclude(
        id__in=amis_ids
    )[:10]  # Limiter à 10 résultats
    
    resultats = [{
        'id': user.id,
        'username': user.username,
        'est_ami': False,
        'demande_en_attente': Amitie.objects.filter(
            Q(demandeur=request.user, destinataire=user, statut='attente') |
            Q(demandeur=user, destinataire=request.user, statut='attente')
        ).exists()
    } for user in utilisateurs]
    
    return Response(resultats)
