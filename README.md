# Jeu de Dames en Ligne

Application web de jeu de dames avec fonctionnalités en ligne et hors ligne, développée avec Django et Django REST Framework.

## Fonctionnalités

- **Jeu en ligne** : Jouez contre d'autres joueurs en temps réel
- **Mode hors ligne** : Jouez contre l'IA ou un ami en local
- **Gestion des amis** : Ajoutez des amis, envoyez et recevez des demandes d'amitié
- **Recherche de joueurs** : Recherchez d'autres joueurs et ajoutez-les à votre liste d'amis
- **Classement** : Consultez le classement des joueurs avec statistiques détaillées
- **Profil utilisateur** : Gérez votre profil et consultez vos statistiques
- **Chat en temps réel** : Discutez avec vos adversaires pendant les parties
- **Paramètres personnalisables** : Thème sombre, notifications, langue
- **Interface responsive** : Compatible avec les appareils mobiles et de bureau

## Prérequis

- Python 3.8 ou supérieur
- pip (gestionnaire de paquets Python)
- Node.js et npm (pour les assets frontend)
- PostgreSQL (recommandé) ou SQLite

## Installation

1. **Cloner le dépôt**
   ```bash
   git clone https://github.com/votre-utilisateur/projet-dames.git
   cd projet-dames
   ```

2. **Créer un environnement virtuel**
   ```bash
   python -m venv venv
   source venv/bin/activate  # Sur Windows : venv\Scripts\activate
   ```

3. **Installer les dépendances**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configurer la base de données**
   - Créer une base de données PostgreSQL
   - Copier le fichier `.env.example` vers `.env` et configurer les variables d'environnement
   ```bash
   cp .env.example .env
   ```
   - Mettre à jour les paramètres de la base de données dans `.env`

5. **Appliquer les migrations**
   ```bash
   python manage.py migrate
   ```

6. **Créer un superutilisateur (optionnel)**
   ```bash
   python manage.py createsuperuser
   ```

7. **Lancer le serveur de développement**
   ```bash
   python manage.py runserver
   ```

8. **Accéder à l'application**
   - Ouvrez un navigateur et allez à l'adresse : http://127.0.0.1:8000/

## Structure du projet

```
projet_dames/
├── jeu/                       # Application principale
│   ├── migrations/           # Fichiers de migration de la base de données
│   ├── static/               # Fichiers statiques (CSS, JS, images)
│   │   ├── css/
│   │   │   ├── style.css
│   │   │   └── amis.css
│   │   ├── js/
│   │   └── img/
│   ├── templates/            # Templates HTML
│   │   ├── jeu/
│   │   │   ├── amis/        # Templates pour la gestion des amis
│   │   │   ├── base.html
│   │   │   ├── index.html
│   │   │   ├── profil.html
│   │   │   ├── plateau.html
│   │   │   ├── plateau-local.html
│   │   │   └── ...
│   │   ├── 404.html
│   │   └── 500.html
│   ├── __init__.py
│   ├── admin.py              # Configuration de l'interface d'administration
│   ├── apps.py
│   ├── models.py             # Modèles de données (Partie, PartieHorsLigne, Amitie, etc.)
│   ├── serializers.py        # Sérialiseurs pour l'API
│   ├── serializers_ami.py    # Sérialiseurs pour la gestion des amis
│   ├── urls.py               # URLs de l'application
│   ├── urls_ami.py           # URLs pour la gestion des amis
│   ├── views.py              # Vues de l'application
│   └── views_ami.py          # Vues pour la gestion des amis
├── jeu_dames/                # Configuration du projet
│   ├── __init__.py
│   ├── asgi.py
│   ├── settings.py           # Paramètres du projet
│   ├── urls.py               # URLs principaux
│   └── wsgi.py
├── .env.example              # Exemple de fichier d'environnement
├── manage.py
├── README.md
└── requirements.txt          # Dépendances Python
```

## Déploiement

Pour déployer en production, suivez ces étapes :

1. Configurer un serveur web (Nginx recommandé)
2. Configurer un serveur d'application (Gunicorn ou uWSGI)
3. Configurer une base de données PostgreSQL
4. Configurer les variables d'environnement dans `.env`
5. Exécuter `python manage.py collectstatic`
6. Configurer un service système pour l'application

## Tests

Pour exécuter les tests :

```bash
python manage.py test
```

## Contribution

Les contributions sont les bienvenues ! N'hésitez pas à ouvrir une issue ou une pull request.

## Licence

Ce projet est sous licence MIT. Voir le fichier `LICENSE` pour plus de détails.

## Auteurs

- [Votre Nom](https://github.com/votre-utilisateur)

## Remerciements

- [Django](https://www.djangoproject.com/)
- [Django REST Framework](https://www.django-rest-framework.org/)
- [Bootstrap 5](https://getbootstrap.com/)
- [Font Awesome](https://fontawesome.com/)
