from rest_framework import serializers
from .models import Grupo, Materia, Docente, Alumno, GrupoMateria
from usuarios.serializers import UsuarioSerializer

class GrupoSerializer(serializers.ModelSerializer):
    # Campo calculado: cuántos alumnos tiene el grupo (no existe en el modelo, se cuenta)
    total_alumnos = serializers.SerializerMethodField()

    class Meta:
        model = Grupo
        # "nombre" es de solo lectura (editable=False en el modelo): se arma con grado y letra
        fields = ['id', 'nombre', 'grado', 'letra', 'turno', 'is_active', 'total_alumnos']
        # Se apaga la validación automática de DRF para la regla grado + letra + turno,
        # porque su mensaje sale en inglés; la hacemos nosotros en validate() con un mensaje claro
        validators = []

    def get_total_alumnos(self, grupo):
        # alumno_set = todos los Alumno cuyo campo "grupo" apunta a este grupo
        return grupo.alumno_set.count()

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