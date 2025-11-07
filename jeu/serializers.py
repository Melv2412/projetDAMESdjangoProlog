from rest_framework import serializers
from .models import MessageChat, ParametresUtilisateur, ProfilJoueur, PartieHorsLigne, Partie, Amitie

class MessageChatSerializer(serializers.ModelSerializer):
    expediteur_username = serializers.ReadOnlyField(source='expediteur.username')
    
    class Meta:
        model = MessageChat
        fields = ['id', 'expediteur', 'expediteur_username', 'contenu', 'date_envoi']
        read_only_fields = ['expediteur', 'date_envoi']

class ParametresUtilisateurSerializer(serializers.ModelSerializer):
    class Meta:
        model = ParametresUtilisateur
        fields = ['theme_sombre', 'notifications_email', 'notifications_son', 'langue']
        read_only_fields = ['date_modification']

class ProfilJoueurSerializer(serializers.ModelSerializer):
    username = serializers.ReadOnlyField(source='user.username')
    email = serializers.ReadOnlyField(source='user.email')
    date_inscription = serializers.DateTimeField(format="%d/%m/%Y %H:%M")
    
    class Meta:
        model = ProfilJoueur
        fields = ['username', 'email', 'victoires', 'defaites', 'egalites', 'total_parties', 'date_inscription']

class PartieHorsLigneSerializer(serializers.ModelSerializer):
    """Sérialiseur pour les parties hors ligne"""
    class Meta:
        model = PartieHorsLigne
        fields = ['id', 'nom_partie', 'etat', 'date_creation', 'date_modification', 'terminee', 'gagnant']
        read_only_fields = ['date_creation', 'date_modification', 'terminee', 'gagnant']
    
    def to_representation(self, instance):
        representation = super().to_representation(instance)
        # Formater les dates pour un affichage plus lisible
        representation['date_creation'] = instance.date_creation.strftime('%d/%m/%Y %H:%M')
        representation['date_modification'] = instance.date_modification.strftime('%d/%m/%Y %H:%M')
        return representation

class PartieSerializer(serializers.ModelSerializer):
    """Sérialiseur pour les parties en ligne"""
    joueur_blanc_username = serializers.ReadOnlyField(source='joueur_blanc.username')
    joueur_noir_username = serializers.ReadOnlyField(source='joueur_noir.username' if 'joueur_noir' else None)
    gagnant_username = serializers.ReadOnlyField(source='gagnant.username' if 'gagnant' else None)
    
    class Meta:
        model = Partie
        fields = [
            'id', 'code', 'joueur_blanc', 'joueur_blanc_username', 
            'joueur_noir', 'joueur_noir_username', 'etat', 'statut',
            'gagnant', 'gagnant_username', 'date_creation', 'date_fin'
        ]
        read_only_fields = ['code', 'date_creation', 'date_fin']
    
    def to_representation(self, instance):
        representation = super().to_representation(instance)
        # Formater les dates pour un affichage plus lisible
        representation['date_creation'] = instance.date_creation.strftime('%d/%m/%Y %H:%M')
        if instance.date_fin:
            representation['date_fin'] = instance.date_fin.strftime('%d/%m/%Y %H:%M')
        return representation
