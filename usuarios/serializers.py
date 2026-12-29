from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers
from .models import Usuario
from gestion.models import Alumno, Grupo

User = get_user_model()

class UsuarioSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=True)

    # Datos del perfil de alumno. Solo se usan cuando el rol es "alumno".
    # write_only: se reciben al crear/editar, pero no se regresan así (se regresan dentro de perfil_alumno)
    matricula = serializers.CharField(write_only=True, required=False, allow_blank=True)
    grupo = serializers.PrimaryKeyRelatedField(
        queryset=Grupo.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )

    # Lo que se regresa del perfil: { matricula, grupo, grupo_nombre } o null si no es alumno
    perfil_alumno = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id", "email", "first_name", "last_name", "rol", "is_active", "password", "date_joined",
            "matricula", "grupo", "perfil_alumno",
        )

    def get_perfil_alumno(self, usuario):
        # usuario.alumno existe solo si se creó su perfil Alumno (OneToOne)
        try:
            alumno = usuario.alumno
        except Alumno.DoesNotExist:
            return None

        grupo_nombre = None
        if alumno.grupo:
            grupo_nombre = alumno.grupo.nombre

        return {
            "matricula": alumno.matricula,
            "grupo": alumno.grupo_id,
            "grupo_nombre": grupo_nombre,
        }

    def validate_matricula(self, matricula):
        # Quita espacios al inicio y al final
        return matricula.strip()

    def validate(self, datos):
        # Rol con el que va a quedar el usuario (al editar, si no lo mandan, el que ya tiene)
        rol = datos.get("rol")
        if rol is None and self.instance:
            rol = self.instance.rol

        if rol != "alumno":
            return datos

        # ¿Ya tiene perfil de alumno? (solo puede pasar al editar)
        tiene_perfil = False
        if self.instance:
            tiene_perfil = Alumno.objects.filter(usuario=self.instance).exists()

        # Al crear un alumno, o al darle perfil a uno que no lo tenía, la matrícula es obligatoria
        matricula = datos.get("matricula")
        if not tiene_perfil:
            if not matricula:
                raise serializers.ValidationError({
                    "matricula": "La matrícula es obligatoria para los alumnos."
                })

        # La matrícula no se puede repetir (el propio alumno no cuenta al editar)
        if matricula:
            repetidas = Alumno.objects.filter(matricula__iexact=matricula)
            if self.instance:
                repetidas = repetidas.exclude(usuario=self.instance)
            if repetidas.exists():
                raise serializers.ValidationError({
                    "matricula": f"Ya existe un alumno con la matrícula {matricula}."
                })

        return datos

    # transaction.atomic: si falla la creación del Alumno, tampoco se queda creado el Usuario
    @transaction.atomic
    def create(self, validated_data):
        # Se sacan los datos del perfil porque no son campos del modelo Usuario
        matricula = validated_data.pop("matricula", "")
        grupo = validated_data.pop("grupo", None)
        password = validated_data.pop("password")

        user = User(**validated_data)
        user.set_password(password)
        user.save()

        if user.rol == "alumno":
            Alumno.objects.create(usuario=user, matricula=matricula, grupo=grupo)

        return user

    @transaction.atomic
    def update(self, instance, validated_data):
        # La contraseña NO se cambia por aquí. Sin este pop se guardaría en texto plano.
        # (Cambiar contraseñas tendrá sus propios endpoints en el Sprint 6)
        validated_data.pop("password", None)

        # Datos del perfil de alumno. "in" distingue entre "no lo mandaron" y "mandaron null"
        mandaron_matricula = "matricula" in validated_data
        mandaron_grupo = "grupo" in validated_data
        matricula = validated_data.pop("matricula", None)
        grupo = validated_data.pop("grupo", None)

        # Primero se actualizan los campos normales del usuario (nombre, correo, is_active...)
        usuario = super().update(instance, validated_data)

        if usuario.rol == "alumno" and (mandaron_matricula or mandaron_grupo):
            # Se usa usuario.alumno (y no una consulta nueva) porque el usuario ya trae su perfil
            # cargado en memoria; si se modificara otra copia, la respuesta mostraría el perfil viejo
            try:
                alumno = usuario.alumno
            except Alumno.DoesNotExist:
                alumno = None

            if alumno is None:
                # No tenía perfil: se crea (validate ya revisó que venga la matrícula)
                Alumno.objects.create(usuario=usuario, matricula=matricula, grupo=grupo)
            else:
                if mandaron_matricula and matricula:
                    alumno.matricula = matricula
                if mandaron_grupo:
                    alumno.grupo = grupo
                alumno.save()

        return usuario


# class UsuarioSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Usuario
#         fields = ['id', 'email', 'first_name', 'last_name', 'rol', 'is_active']
