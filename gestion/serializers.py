from rest_framework import serializers
from .models import Grupo, Materia, Docente, Alumno, GrupoMateria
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