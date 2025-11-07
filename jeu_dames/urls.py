from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.views.generic import TemplateView
from django.conf.urls import handler404, handler500
from jeu.views import handler404 as custom_404, handler500 as custom_500

# Configuration des gestionnaires d'erreurs personnalisés
handler404 = 'jeu.views.handler404'
handler500 = 'jeu.views.handler500'

urlpatterns = [
    path('admin/', admin.site.urls),
    path('', include('jeu.urls')),  # Inclut les URLs de l'application jeu
    path('plateau/', TemplateView.as_view(template_name='jeu/plateau.html'), name='plateau'),
    path('plateau-local/', TemplateView.as_view(template_name='jeu/plateau-local.html'), name='plateau_local'),
] + static(settings.STATIC_URL, document_root=settings.STATIC_ROOT)

# En mode DEBUG, servir les médias depuis le répertoire des médias
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
