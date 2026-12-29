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