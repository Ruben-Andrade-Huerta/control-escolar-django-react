from rest_framework.routers import DefaultRouter
from .views import UsuarioViewSet, me, cambiar_mi_password
from django.urls import path

#api gestion
router = DefaultRouter()
router.register(r'usuarios', UsuarioViewSet)

urlpatterns = [
    path('me/', me),
    path('me/cambiar-password/', cambiar_mi_password),
] + router.urls