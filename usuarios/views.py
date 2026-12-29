from rest_framework import viewsets, status, serializers
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.contrib.auth import get_user_model
from .serializers import UsuarioSerializer
from rest_framework.decorators import api_view 
from rest_framework.decorators import permission_classes
from rest_framework.decorators import action
from .contrasenas import generar_password_temporal, validar_password_nueva

from usuarios.permissions import IsAdminRole, IsDocenteRole, IsAlumnoRole, ReadOnly

# Ajusta el import del serializer real que uses para Usuario:
# from .serializers import UsuarioSerializer

Usuario = get_user_model()

class UsuarioViewSet(viewsets.ModelViewSet):
    serializer_class = UsuarioSerializer  
    queryset = Usuario.objects.all()
    permission_classes = [IsAuthenticated]  

    def get_permissions(self):
        # Admin: todo. Docente/Alumno: solo lectura; y edición SOLO de sí mismos.
        if self.action in ['create', 'destroy', 'list']:
            return [IsAuthenticated(), IsAdminRole()]
        elif self.action in ['update', 'partial_update']:
            # Admin puede editar a cualquiera; otros solo a sí mismos (se valida en perform_update)
            return [IsAuthenticated()]
        elif self.action in ['retrieve']:
            return [IsAuthenticated()]
        return super().get_permissions()

    def get_queryset(self):
        user = self.request.user
        if getattr(user, 'rol', None) == 'admin':
            # select_related trae el perfil de alumno (con su grupo) y el de docente en la misma consulta.
            # Sin esto, por cada usuario de la lista se haría una consulta extra (perfil_alumno).
            return Usuario.objects.all().select_related('alumno__grupo', 'perfil_docente')
        # Docente/Alumno: no pueden listar (se bloquea en get_permissions), pero por seguridad:
        return Usuario.objects.none()

    def retrieve(self, request, *args, **kwargs):
        # Admin puede ver a cualquiera; otros solo a sí mismos
        instance = self.get_object()
        if getattr(request.user, 'rol', None) != 'admin' and instance.pk != request.user.pk:
            return Response({"detail": "No tienes permiso para ver este usuario."}, status=status.HTTP_403_FORBIDDEN)
        return super().retrieve(request, *args, **kwargs)

    def perform_update(self, serializer):
        # Admin: sin restricción. Otros: solo a sí mismos
        instance = self.get_object()
        user = self.request.user
        if getattr(user, 'rol', None) != 'admin' and instance.pk != user.pk:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("No puedes modificar otros usuarios.")
        serializer.save()

    def destroy(self, request, *args, **kwargs):
        # Solo Admin (ya filtrado en get_permissions). Restringe si tiene relaciones.
        instance = self.get_object()
        # Bloqueos básicos (ajusta a tus relaciones reales):
        # Si existe un Alumno/Docente ligado o registros derivados, no permitir eliminar.
        from gestion.models import Alumno, Docente, GrupoMateria  # evita importaciones circulares con esto aquí
        tiene_alumno = Alumno.objects.filter(usuario=instance).exists()
        tiene_docente = Docente.objects.filter(usuario=instance).exists()
        if tiene_alumno or tiene_docente:
            return Response(
                {"detail": "No se puede eliminar: el usuario está relacionado con Alumno/Docente."},
                status=status.HTTP_400_BAD_REQUEST
            )
        # Futuro: checar calificaciones/asistencias/auditlog aquí.
        return super().destroy(request, *args, **kwargs)

    # POST /api/usuarios/usuarios/<id>/restablecer-password/  (solo admin)
    # @action agrega una ruta extra al ViewSet; detail=True significa que es sobre UN usuario (<id>)
    @action(
        detail=True,
        methods=['post'],
        url_path='restablecer-password',
        permission_classes=[IsAuthenticated, IsAdminRole],
    )
    def restablecer_password(self, request, pk=None):
        usuario = self.get_object()

        # El admin no restablece su propia contraseña aquí: conocería la temporal y tendría que cambiarla.
        # Para eso está "cambiar mi contraseña".
        if usuario.pk == request.user.pk:
            return Response(
                {"detail": "Para cambiar tu propia contraseña usa la opción Cambiar mi contraseña de tu perfil."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        password_temporal = generar_password_temporal()
        usuario.set_password(password_temporal)
        usuario.debe_cambiar_password = True
        # update_fields: solo se guardan estas dos columnas
        usuario.save(update_fields=['password', 'debe_cambiar_password'])

        # La temporal se regresa UNA sola vez: en la base solo queda cifrada
        return Response({
            "password_temporal": password_temporal,
            "detail": "Contraseña restablecida. El usuario deberá cambiarla al iniciar sesión.",
        })
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    serializer = UsuarioSerializer(request.user)
    return Response(serializer.data)


# POST /api/usuarios/me/cambiar-password/  (cualquier usuario con sesión, sobre SU propia cuenta)
# Recibe { password_actual, password_nueva }
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def cambiar_mi_password(request):
    usuario = request.user
    password_actual = request.data.get('password_actual', '')
    password_nueva = request.data.get('password_nueva', '')

    # 1. Que la contraseña actual sea correcta (check_password compara contra la versión cifrada)
    if not usuario.check_password(password_actual):
        return Response(
            {"password_actual": ["La contraseña actual no es correcta."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 2. Que la nueva no sea igual a la actual (sobre todo si la actual es la temporal del admin)
    if password_nueva == password_actual:
        return Response(
            {"password_nueva": ["La contraseña nueva debe ser diferente a la actual."]},
            status=status.HTTP_400_BAD_REQUEST,
        )

    # 3. Que cumpla las reglas de seguridad de Django (largo, que no sea común, etc.)
    try:
        validar_password_nueva(password_nueva, usuario)
    except serializers.ValidationError as error:
        return Response({"password_nueva": error.detail}, status=status.HTTP_400_BAD_REQUEST)

    usuario.set_password(password_nueva)
    usuario.debe_cambiar_password = False
    usuario.save(update_fields=['password', 'debe_cambiar_password'])

    return Response({"detail": "Tu contraseña se actualizó correctamente."})

