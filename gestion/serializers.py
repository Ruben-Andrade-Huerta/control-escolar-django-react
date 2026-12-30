from rest_framework import serializers
from .models import Grupo, Materia, Docente, Alumno, GrupoMateria, CicloEscolar, PeriodoAcademico
from .reglas_ciclos import se_enciman, formatear_fecha
from usuarios.serializers import UsuarioSerializer

class GrupoSerializer(serializers.ModelSerializer):
    # Campo calculado: cuántos alumnos tiene el grupo (no existe en el modelo, se cuenta)
    total_alumnos = serializers.SerializerMethodField()
    # Cuántas materias tiene asignadas (activas e inactivas). Sirve para saber si se puede eliminar
    total_materias = serializers.SerializerMethodField()

    class Meta:
        model = Grupo
        # "nombre" es de solo lectura (editable=False en el modelo): se arma con grado y letra
        fields = ['id', 'nombre', 'grado', 'letra', 'turno', 'is_active', 'total_alumnos', 'total_materias']
        # Se apaga la validación automática de DRF para la regla grado + letra + turno,
        # porque su mensaje sale en inglés; la hacemos nosotros en validate() con un mensaje claro
        validators = []

    def get_total_alumnos(self, grupo):
        # alumno_set = todos los Alumno cuyo campo "grupo" apunta a este grupo
        return grupo.alumno_set.count()

    def get_total_materias(self, grupo):
        # grupomateria_set = todos los GrupoMateria de este grupo (también los inactivos)
        return grupo.grupomateria_set.count()

    def validate(self, datos):
        # Al editar, si no mandan grado, letra o turno, se usan los que ya tiene el grupo
        grado = datos.get('grado')
        letra = datos.get('letra')
        turno = datos.get('turno')
        if self.instance:
            if grado is None:
                grado = self.instance.grado
            if letra is None:
                letra = self.instance.letra
            if turno is None:
                turno = self.instance.turno

        # ¿Ya existe otro grupo con el mismo grado, letra y turno?
        repetidos = Grupo.objects.filter(grado=grado, letra=letra, turno=turno)

        # Al editar, el propio grupo no cuenta como repetido
        if self.instance:
            repetidos = repetidos.exclude(pk=self.instance.pk)

        if repetidos.exists():
            raise serializers.ValidationError(
                f'Ya existe el grupo {grado}°{letra} en el turno {turno}.'
            )

        return datos
        
class MateriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Materia
        fields = ['id', 'nombre', 'clave', 'is_active']
        # Se apaga la validación automática de "clave única" porque su mensaje sale en inglés;
        # la hacemos nosotros en validate_clave() con un mensaje claro
        # error_messages: mensajes en español cuando el campo llega vacío o no llega
        extra_kwargs = {
            'nombre': {
                'error_messages': {
                    'blank': 'El nombre de la materia es obligatorio.',
                    'required': 'El nombre de la materia es obligatorio.',
                },
            },
            'clave': {
                'validators': [],
                'error_messages': {
                    'blank': 'La clave es obligatoria.',
                    'required': 'La clave es obligatoria.',
                },
            },
        }

    def validate_nombre(self, nombre):
        # Quita espacios al inicio y al final
        nombre = nombre.strip()
        if not nombre:
            raise serializers.ValidationError('El nombre de la materia es obligatorio.')

        # No puede haber dos materias con el mismo nombre (sin importar mayúsculas)
        repetidas = Materia.objects.filter(nombre__iexact=nombre)
        if self.instance:
            repetidas = repetidas.exclude(pk=self.instance.pk)
        if repetidas.exists():
            raise serializers.ValidationError(f'Ya existe la materia {nombre}.')

        return nombre

    def validate_clave(self, clave):
        # La clave siempre se guarda sin espacios y en mayúsculas: "mat01 " → "MAT01"
        clave = clave.strip().upper()
        if not clave:
            raise serializers.ValidationError('La clave es obligatoria.')

        repetidas = Materia.objects.filter(clave__iexact=clave)
        if self.instance:
            repetidas = repetidas.exclude(pk=self.instance.pk)
        if repetidas.exists():
            raise serializers.ValidationError(f'Ya existe una materia con la clave {clave}.')

        return clave


class MateriaAdminSerializer(MateriaSerializer):
    # Solo para el admin: en qué grupos se imparte la materia y con qué docente.
    # (Docentes y alumnos usan MateriaSerializer, que no incluye esta lista)
    asignaciones = serializers.SerializerMethodField()
    # Todas las asignaciones, también las inactivas. Sirve para saber si se puede eliminar
    total_asignaciones = serializers.SerializerMethodField()

    class Meta(MateriaSerializer.Meta):
        fields = MateriaSerializer.Meta.fields + ['asignaciones', 'total_asignaciones']

    def get_total_asignaciones(self, materia):
        # Se cuenta con una consulta nueva y no con materia.grupomateria_set, porque la vista
        # precarga solo las asignaciones activas, y aquí se necesitan todas
        return GrupoMateria.objects.filter(materia=materia).count()

    def get_asignaciones(self, materia):
        asignaciones = []

        # grupomateria_set = todos los GrupoMateria que apuntan a esta materia
        # (la vista ya los trae cargados con prefetch_related para no hacer una consulta por materia)
        for grupo_materia in materia.grupomateria_set.all():
            if not grupo_materia.is_active:
                continue

            grupo = grupo_materia.grupo
            usuario_docente = grupo_materia.docente.usuario
            nombre_docente = f"{usuario_docente.first_name} {usuario_docente.last_name}".strip()

            asignaciones.append({
                'id': grupo_materia.id,
                'grupo': grupo.id,
                'grupo_nombre': grupo.nombre,
                'grado': grupo.grado,
                'letra': grupo.letra,
                'turno': grupo.turno,
                'docente': nombre_docente,
            })

        # Ordenadas por grado y letra: 1°A, 1°B, 2°A...
        asignaciones.sort(key=lambda asignacion: (asignacion['grado'], asignacion['letra']))
        return asignaciones

class DocenteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Docente
        fields = ['id', 'usuario', 'numero_empleado', 'cedula', 'especialidades']
        
class AlumnoSerializer(serializers.ModelSerializer):

    usuario = UsuarioSerializer()

    class Meta:
        model = Alumno
        fields = ['id', 'usuario', 'grupo', 'matricula']
        
class GrupoMateriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = GrupoMateria
        fields = ['id', 'grupo', 'materia', 'docente', 'is_active']


# ===============================================
# Ciclos escolares y periodos académicos

# Mensajes en español para los campos de fecha (los de DRF vienen en inglés)
MENSAJES_FECHA = {
    'required': 'La fecha es obligatoria.',
    'null': 'La fecha es obligatoria.',
    'invalid': 'Fecha inválida. Usa el formato AAAA-MM-DD.',
}

MENSAJES_NOMBRE = {
    'required': 'El nombre es obligatorio.',
    'blank': 'El nombre es obligatorio.',
}


def tomar_valor(datos, instancia, campo):
    # Al editar con PATCH pueden faltar campos: se usa el que ya tiene guardado
    if campo in datos:
        return datos[campo]
    if instancia is not None:
        return getattr(instancia, campo)
    return None


class CicloEscolarSerializer(serializers.ModelSerializer):
    total_periodos = serializers.SerializerMethodField()

    class Meta:
        model = CicloEscolar
        fields = ['id', 'nombre', 'fecha_inicio', 'fecha_fin', 'estado', 'total_periodos']
        # El estado solo cambia con las acciones activar y cerrar
        read_only_fields = ['estado']
        # Se quitan los validadores automáticos (mensajes en inglés); se revisa todo en validate()
        validators = []
        extra_kwargs = {
            'nombre': {'validators': [], 'error_messages': MENSAJES_NOMBRE},
            'fecha_inicio': {'error_messages': MENSAJES_FECHA},
            'fecha_fin': {'error_messages': MENSAJES_FECHA},
        }

    def get_total_periodos(self, ciclo):
        return ciclo.periodos.count()

    def validate(self, datos):
        ciclo = self.instance

        # 1. Lo cerrado ya no se modifica
        if ciclo is not None and ciclo.estado == 'cerrado':
            raise serializers.ValidationError(f"El ciclo {ciclo.nombre} está cerrado y ya no se puede modificar.")

        nombre = tomar_valor(datos, ciclo, 'nombre').strip()
        inicio = tomar_valor(datos, ciclo, 'fecha_inicio')
        fin = tomar_valor(datos, ciclo, 'fecha_fin')

        if not nombre:
            raise serializers.ValidationError({'nombre': 'El nombre es obligatorio.'})
        datos['nombre'] = nombre

        # 2. El nombre no se repite (sin importar mayúsculas)
        repetidos = CicloEscolar.objects.filter(nombre__iexact=nombre)
        if ciclo is not None:
            repetidos = repetidos.exclude(pk=ciclo.pk)
        if repetidos.exists():
            # Se muestra el nombre como ya está guardado (con sus mayúsculas)
            raise serializers.ValidationError({'nombre': f"Ya existe el ciclo {repetidos.first().nombre}."})

        # 3. Cierre después del inicio
        if fin <= inicio:
            raise serializers.ValidationError({'fecha_fin': 'La fecha de cierre debe ser posterior a la de inicio.'})

        # 4. No se encima con otro ciclo
        otros = CicloEscolar.objects.all()
        if ciclo is not None:
            otros = otros.exclude(pk=ciclo.pk)
        for otro in otros:
            if se_enciman(inicio, fin, otro.fecha_inicio, otro.fecha_fin):
                raise serializers.ValidationError(
                    f"Las fechas se enciman con el ciclo {otro.nombre} "
                    f"({formatear_fecha(otro.fecha_inicio)} – {formatear_fecha(otro.fecha_fin)})."
                )

        # 5. Al cambiar las fechas de un ciclo, sus periodos deben seguir quedando dentro
        if ciclo is not None:
            for periodo in ciclo.periodos.all():
                if periodo.fecha_inicio < inicio or periodo.fecha_fin > fin:
                    raise serializers.ValidationError(
                        f"El periodo {periodo.nombre} quedaría fuera de las nuevas fechas del ciclo."
                    )

        return datos


class PeriodoAcademicoSerializer(serializers.ModelSerializer):
    ciclo_nombre = serializers.CharField(source='ciclo.nombre', read_only=True)

    class Meta:
        model = PeriodoAcademico
        fields = ['id', 'ciclo', 'ciclo_nombre', 'nombre', 'fecha_inicio', 'fecha_fin', 'estado']
        read_only_fields = ['estado']
        validators = []
        extra_kwargs = {
            'ciclo': {'error_messages': {
                'required': 'Indica a qué ciclo pertenece el periodo.',
                'null': 'Indica a qué ciclo pertenece el periodo.',
                'does_not_exist': 'El ciclo indicado no existe.',
            }},
            'nombre': {'error_messages': MENSAJES_NOMBRE},
            'fecha_inicio': {'error_messages': MENSAJES_FECHA},
            'fecha_fin': {'error_messages': MENSAJES_FECHA},
        }

    def validate(self, datos):
        periodo = self.instance

        # 1. Lo cerrado ya no se modifica
        if periodo is not None and periodo.estado == 'cerrado':
            raise serializers.ValidationError(f"El periodo {periodo.nombre} está cerrado y ya no se puede modificar.")

        # 2. Un periodo no se cambia de ciclo
        if periodo is not None and 'ciclo' in datos and datos['ciclo'].pk != periodo.ciclo_id:
            raise serializers.ValidationError({'ciclo': 'Un periodo no se puede cambiar de ciclo.'})

        ciclo = tomar_valor(datos, periodo, 'ciclo')
        nombre = tomar_valor(datos, periodo, 'nombre').strip()
        inicio = tomar_valor(datos, periodo, 'fecha_inicio')
        fin = tomar_valor(datos, periodo, 'fecha_fin')

        if not nombre:
            raise serializers.ValidationError({'nombre': 'El nombre es obligatorio.'})
        datos['nombre'] = nombre

        # 3. No se agregan ni modifican periodos de un ciclo cerrado
        if ciclo.estado == 'cerrado':
            raise serializers.ValidationError(f"El ciclo {ciclo.nombre} está cerrado; ya no se pueden agregar ni modificar periodos.")

        # 4. El nombre no se repite dentro del mismo ciclo
        repetidos = PeriodoAcademico.objects.filter(ciclo=ciclo, nombre__iexact=nombre)
        if periodo is not None:
            repetidos = repetidos.exclude(pk=periodo.pk)
        if repetidos.exists():
            raise serializers.ValidationError({'nombre': f"El ciclo {ciclo.nombre} ya tiene un periodo llamado {repetidos.first().nombre}."})

        # 5. Cierre después del inicio
        if fin <= inicio:
            raise serializers.ValidationError({'fecha_fin': 'La fecha de cierre debe ser posterior a la de inicio.'})

        # 6. Dentro de las fechas de su ciclo (decisión del 29 dic 2026)
        if inicio < ciclo.fecha_inicio or fin > ciclo.fecha_fin:
            raise serializers.ValidationError(
                f"Las fechas deben quedar dentro del ciclo {ciclo.nombre} "
                f"({formatear_fecha(ciclo.fecha_inicio)} – {formatear_fecha(ciclo.fecha_fin)})."
            )

        # 7. No se encima con otro periodo del mismo ciclo
        otros = PeriodoAcademico.objects.filter(ciclo=ciclo)
        if periodo is not None:
            otros = otros.exclude(pk=periodo.pk)
        for otro in otros:
            if se_enciman(inicio, fin, otro.fecha_inicio, otro.fecha_fin):
                raise serializers.ValidationError(
                    f"Las fechas se enciman con {otro.nombre} "
                    f"({formatear_fecha(otro.fecha_inicio)} – {formatear_fecha(otro.fecha_fin)})."
                )

        return datos

