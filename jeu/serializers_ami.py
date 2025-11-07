from rest_framework import serializers
from django.db.models import Q
from .models import Amitie, User, ProfilJoueur

class AmitieSerializer(serializers.ModelSerializer):
    """Sérialiseur pour les relations d'amitié"""
    demandeur_username = serializers.ReadOnlyField(source='demandeur.username')
    destinataire_username = serializers.ReadOnlyField(source='destinataire.username')
    statut_display = serializers.CharField(source='get_statut_display', read_only=True)
    
    class Meta:
        model = Amitie
        fields = [
            'id', 'demandeur', 'demandeur_username', 'destinataire', 
            'destinataire_username', 'statut', 'statut_display',
            'date_demande', 'date_reponse'
        ]
        read_only_fields = ['date_demande', 'date_reponse']
    
    def to_representation(self, instance):
        representation = super().to_representation(instance)
        # Formater les dates pour un affichage plus lisible
        representation['date_demande'] = instance.date_demande.strftime('%d/%m/%Y %H:%M')
        if instance.date_reponse:
            representation['date_reponse'] = instance.date_reponse.strftime('%d/%m/%Y %H:%M')
        return representation
    
    def validate(self, data):
        """
        Vérifie que l'utilisateur ne s'ajoute pas lui-même en ami
        et qu'une demande n'existe pas déjà entre ces utilisateurs
        """
        request = self.context.get('request')
        destinataire = data.get('destinataire')
        
        if request and request.user == destinataire:
            raise serializers.ValidationError("Vous ne pouvez pas vous ajouter vous-même en ami.")
        
        # Vérifier si une demande existe déjà entre ces utilisateurs
        if Amitie.objects.filter(
            Q(demandeur=request.user, destinataire=destinataire) |
            Q(demandeur=destinataire, destinataire=request.user)
        ).exists():
            raise serializers.ValidationError("Une demande d'ami existe déjà entre ces utilisateurs.")
        
        return data

class AmiProfilSerializer(serializers.ModelSerializer):
    """Sérialiseur pour l'affichage des amis dans le profil"""
    username = serializers.ReadOnlyField(source='user.username')
    en_ligne = serializers.SerializerMethodField()
    
    class Meta:
        model = ProfilJoueur
        fields = ['username', 'victoires', 'defaites', 'egalites', 'total_parties', 'en_ligne']
    
    def get_en_ligne(self, obj):
        # Implémentez la logique pour vérifier si l'utilisateur est en ligne
        # Par exemple, en utilisant django-user-sessions ou une autre méthode
        return False  # À implémenter selon votre logique de présence en ligne
