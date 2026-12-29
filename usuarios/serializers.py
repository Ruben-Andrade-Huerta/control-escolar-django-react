from django.contrib.auth import get_user_model
from django.db import transaction
from rest_framework import serializers
from .models import Usuario
from gestion.models import Alumno, Docente, Grupo
from .contrasenas import generar_password_temporal, validar_password_nueva

User = get_user_model()

class UsuarioSerializer(serializers.ModelSerializer):
    # Contraseña al CREAR un usuario. Es opcional: si no se manda (o va vacía), el sistema genera
    # una temporal y la regresa una sola vez en la respuesta. Al editar se ignora (ver update).
    password = serializers.CharField(write_only=True, required=False, allow_blank=True)

    # Datos del perfil de alumno. Solo se usan cuando el rol es "alumno".
    # write_only: se reciben al crear/editar, pero no se regresan así (se regresan dentro de perfil_alumno)
    matricula = serializers.CharField(write_only=True, required=False, allow_blank=True)
    grupo = serializers.PrimaryKeyRelatedField(
        queryset=Grupo.objects.all(),
        write_only=True,
        required=False,
        allow_null=True,
    )

    # Datos del perfil de docente. Solo se usan cuando el rol es "docente".
    numero_empleado = serializers.CharField(write_only=True, required=False, allow_blank=True, max_length=20)
    cedula = serializers.CharField(write_only=True, required=False, allow_blank=True, allow_null=True, max_length=30)

    # Lo que se regresa de cada perfil, o null si el usuario no lo tiene
    perfil_alumno = serializers.SerializerMethodField()
    perfil_docente = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = (
            "id", "email", "first_name", "last_name", "rol", "is_active", "password", "date_joined",
            "matricula", "grupo", "perfil_alumno",
            "numero_empleado", "cedula", "perfil_docente",
            "debe_cambiar_password",
        )
        # Solo lectura: la bandera la cambian los endpoints de contraseñas, nunca un PATCH
        read_only_fields = ("debe_cambiar_password",)

    # ---------- Lo que se regresa ----------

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

    def get_perfil_docente(self, usuario):
        # En el modelo Docente, la relación tiene related_name="perfil_docente"
        try:
            docente = usuario.perfil_docente
        except Docente.DoesNotExist:
            return None

        return {
            "numero_empleado": docente.numero_empleado,
            "cedula": docente.cedula,
        }

    # La respuesta de "crear usuario" incluye la contraseña temporal, si el sistema la generó.
    # Es la ÚNICA vez que se puede ver: en la base solo se guarda cifrada.
    def to_representation(self, usuario):
        datos = super().to_representation(usuario)
        password_temporal = getattr(self, "password_temporal", None)
        if password_temporal:
            datos["password_temporal"] = password_temporal
        return datos

    # ---------- Validaciones ----------

    def validate_password(self, password):
        # Al editar no se usa (update la ignora), así que no se valida
        if self.instance is not None:
            return password
        # Vacía: el sistema generará una temporal en create()
        if password == "":
            return password
        # Si el admin escribió una, debe cumplir las reglas de seguridad (mensajes en español)
        validar_password_nueva(password)
        return password

    def validate_matricula(self, matricula):
        # Quita espacios al inicio y al final
        return matricula.strip()

    def validate_numero_empleado(self, numero_empleado):
        # Sin espacios y en mayúsculas, igual que la clave de materia: "emp01 " → "EMP01"
        return numero_empleado.strip().upper()

    def validate_cedula(self, cedula):
        # Vacía se guarda como None (NULL), para que no choque con la regla unique
        if cedula is None:
            return None
        cedula = cedula.strip()
        if cedula == "":
            return None
        return cedula

    def validate(self, datos):
        # Rol con el que va a quedar el usuario (al editar, si no lo mandan, el que ya tiene)
        rol = datos.get("rol")
        if rol is None and self.instance:
            rol = self.instance.rol

        if rol == "alumno":
            self.validar_perfil_alumno(datos)
        if rol == "docente":
            self.validar_perfil_docente(datos)

        return datos

    def validar_perfil_alumno(self, datos):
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

    def validar_perfil_docente(self, datos):
        # ¿Ya tiene perfil de docente? (solo puede pasar al editar)
        tiene_perfil = False
        if self.instance:
            tiene_perfil = Docente.objects.filter(usuario=self.instance).exists()

        # Al crear un docente, o al darle perfil a uno que no lo tenía, el número de empleado es obligatorio.
        # (Los docentes que ya existían pueden seguir sin número hasta que se les capture)
        numero_empleado = datos.get("numero_empleado")
        if not tiene_perfil:
            if not numero_empleado:
                raise serializers.ValidationError({
                    "numero_empleado": "El número de empleado es obligatorio para los docentes."
                })

        # El número de empleado no se puede repetir
        if numero_empleado:
            repetidos = Docente.objects.filter(numero_empleado__iexact=numero_empleado)
            if self.instance:
                repetidos = repetidos.exclude(usuario=self.instance)
            if repetidos.exists():
                raise serializers.ValidationError({
                    "numero_empleado": f"Ya existe un docente con el número de empleado {numero_empleado}."
                })

        # La cédula es opcional, pero si se escribe no se puede repetir
        cedula = datos.get("cedula")
        if cedula:
            repetidas = Docente.objects.filter(cedula__iexact=cedula)
            if self.instance:
                repetidas = repetidas.exclude(usuario=self.instance)
            if repetidas.exists():
                raise serializers.ValidationError({
                    "cedula": f"Ya existe un docente con la cédula {cedula}."
                })

    # ---------- Guardar ----------

    # transaction.atomic: si falla la creación del perfil, tampoco se queda creado el Usuario
    @transaction.atomic
    def create(self, validated_data):
        # Se sacan los datos de los perfiles porque no son campos del modelo Usuario
        matricula = validated_data.pop("matricula", "")
        grupo = validated_data.pop("grupo", None)
        numero_empleado = validated_data.pop("numero_empleado", "")
        cedula = validated_data.pop("cedula", None)
        password = validated_data.pop("password", "")

        # Sin contraseña: se genera una temporal y se guarda para regresarla en la respuesta
        if not password:
            password = generar_password_temporal()
            self.password_temporal = password

        user = User(**validated_data)
        user.set_password(password)
        # La contraseña la puso el admin (o el sistema), así que el usuario debe cambiarla al entrar
        user.debe_cambiar_password = True
        user.save()

        if user.rol == "alumno":
            Alumno.objects.create(usuario=user, matricula=matricula, grupo=grupo)

        if user.rol == "docente":
            Docente.objects.create(usuario=user, numero_empleado=numero_empleado, cedula=cedula)

        return user

    @transaction.atomic
    def update(self, instance, validated_data):
        # La contraseña NO se cambia por aquí. Sin este pop se guardaría en texto plano.
        # (Cambiar contraseñas tendrá sus propios endpoints en el Sprint 6)
        validated_data.pop("password", None)

        # Datos de los perfiles. "in" distingue entre "no lo mandaron" y "mandaron vacío/null"
        mandaron_matricula = "matricula" in validated_data
        mandaron_grupo = "grupo" in validated_data
        mandaron_numero = "numero_empleado" in validated_data
        mandaron_cedula = "cedula" in validated_data
        matricula = validated_data.pop("matricula", None)
        grupo = validated_data.pop("grupo", None)
        numero_empleado = validated_data.pop("numero_empleado", None)
        cedula = validated_data.pop("cedula", None)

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

        if usuario.rol == "docente" and (mandaron_numero or mandaron_cedula):
            # Igual que con el alumno: se modifica el perfil que ya está en memoria
            try:
                docente = usuario.perfil_docente
            except Docente.DoesNotExist:
                docente = None

            if docente is None:
                # No tenía perfil: se crea (validate ya revisó que venga el número de empleado)
                Docente.objects.create(usuario=usuario, numero_empleado=numero_empleado, cedula=cedula)
            else:
                # Un número vacío no borra el que ya tenía
                if mandaron_numero and numero_empleado:
                    docente.numero_empleado = numero_empleado
                # La cédula sí se puede borrar (es opcional): vacía llega como None
                if mandaron_cedula:
                    docente.cedula = cedula
                docente.save()

        return usuario


# class UsuarioSerializer(serializers.ModelSerializer):
#     class Meta:
#         model = Usuario
#         fields = ['id', 'email', 'first_name', 'last_name', 'rol', 'is_active']
