from rest_framework import serializers
from .models import Grupo, Materia, Docente, Alumno, GrupoMateria
from usuarios.serializers import UsuarioSerializer

class GrupoSerializer(serializers.ModelSerializer):
    # Campo calculado: cuántos alumnos tiene el grupo (no existe en el modelo, se cuenta)
    total_alumnos = serializers.SerializerMethodField()

    class Meta:
        model = Grupo
        fields = ['id', 'nombre', 'grado', 'turno', 'is_active', 'total_alumnos']

    def get_total_alumnos(self, grupo):
        # alumno_set = todos los Alumno cuyo campo "grupo" apunta a este grupo
        return grupo.alumno_set.count()

    def validate_nombre(self, nombre):
        # Quita espacios al inicio y al final (" 5A " → "5A")
        return nombre.strip()

    def validate(self, datos):
        # Al editar, si no mandan nombre o turno, se usan los que ya tiene el grupo
        nombre = datos.get('nombre')
        turno = datos.get('turno')
        if self.instance:
            if nombre is None:
                nombre = self.instance.nombre
            if turno is None:
                turno = self.instance.turno

        # ¿Ya existe otro grupo con ese nombre en ese turno? (iexact = sin importar mayúsculas)
        repetidos = Grupo.objects.filter(nombre__iexact=nombre, turno=turno)

        # Al editar, el propio grupo no cuenta como repetido
        if self.instance:
            repetidos = repetidos.exclude(pk=self.instance.pk)

        if repetidos.exists():
            raise serializers.ValidationError({
                'nombre': f'Ya existe un grupo "{nombre}" en el turno {turno}.'
            })

        return datos
        
class MateriaSerializer(serializers.ModelSerializer):
    class Meta: 
        model = Materia
        fields = ['id', 'nombre', 'clave', 'is_active']
        
class DocenteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Docente
        fields = ['id', 'usuario', 'cedula', 'especialidades']
        
class AlumnoSerializer(serializers.ModelSerializer):

    usuario = UsuarioSerializer()

    class Meta:
        model = Alumno
        fields = ['id', 'usuario', 'grupo', 'matricula']
        
class GrupoMateriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = GrupoMateria
        fields = ['id', 'grupo', 'materia', 'docente', 'is_active']