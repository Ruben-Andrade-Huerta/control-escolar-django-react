from django.db import models
from django.db.models.functions import Lower
from usuarios.models import Usuario

# Create your models here.
class Grupo(models.Model):
    
    TURNOS = (
        ('matutino', 'Matutino'),
        ('vespertino', 'Vespertino'),
    )
    
    GRADOS = [(i, str(i)) for i in range(1,7)]
    
    nombre = models.CharField(max_length=50)
    grado = models.PositiveSmallIntegerField(choices=GRADOS) #1 al 6
    turno = models.CharField(max_length=20, choices=TURNOS)
    is_active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            # No puede haber dos grupos con el mismo nombre en el mismo turno.
            # Lower('nombre') hace que "Grupo 5A" y "grupo 5a" cuenten como el mismo.
            models.UniqueConstraint(
                Lower('nombre'),
                'turno',
                name='grupo_nombre_turno_unico',
            ),
        ]
    
    def nivel(self):
        if 1<= self.grado <=3:
            return "Secundaria"
        elif 4<= self.grado <=6:
            return "Preparatoria"
        return "Desconocido"
    
    def __str__(self):
        return f"{self.nombre} - {self.grado}° - ({self.nivel()}) - {self.turno}"
    
    
class Alumno(models.Model):
    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE)
    grupo = models.ForeignKey(Grupo, on_delete=models.SET_NULL, null=True, blank=True)
    matricula = models.CharField(max_length=20, unique=True, db_index=True)

    def clean(self):
        super().clean()
        if getattr(self.usuario, 'rol', None) != 'alumno':
            from django.core.exceptions import ValidationError
            raise ValidationError('Solo se pueden dar de alta usuarios con rol alumno como Alumno.')

    def __str__(self):
        return f"{self.usuario.first_name} {self.usuario.last_name} - ({self.matricula}) - {self.grupo}"
    
    
class Especialidad(models.Model):
    materia = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.materia
    
    
    
class Docente(models.Model):
    usuario = models.OneToOneField(Usuario, on_delete=models.CASCADE, related_name="perfil_docente")
    cedula = models.CharField(max_length=30, unique=True, db_index=True)
    especialidades = models.ManyToManyField(
        Especialidad,
        related_name="docentes",
        blank=True,
    )

    def clean(self):
        super().clean()
        if getattr(self.usuario, 'rol', None) != 'docente':
            from django.core.exceptions import ValidationError
            raise ValidationError('Solo se pueden dar de alta usuarios con rol docente como Docente.')

    def __str__(self):
        especialidades = ", ".join([e.materia for e in self.especialidades.all()])
        return f"{self.usuario.first_name} {self.usuario.last_name} - {especialidades}"
     
    
class Materia(models.Model):
    nombre = models.CharField(max_length=100)
    clave = models.CharField(max_length=20, unique=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.nombre
    
class GrupoMateria(models.Model):
    grupo = models.ForeignKey(Grupo, on_delete=models.CASCADE)
    materia = models.ForeignKey(Materia, on_delete=models.CASCADE)
    docente = models.ForeignKey(Docente, on_delete=models.CASCADE)
    is_active = models.BooleanField(default=True)
    
    class Meta:
        unique_together = ('grupo', 'materia')
    
    def __str__(self):
        return f"{self.grupo} - {self.materia} ({self.docente})"