from django.contrib import admin
from .models import Alumno, Docente, Grupo, GrupoMateria, Materia, Especialidad, CicloEscolar, PeriodoAcademico, Calificacion, Asistencia, EvaluacionAuditLog
from usuarios.models import Usuario
from django import forms

@admin.register(Alumno)
class AlumnoAdmin(admin.ModelAdmin):
    # si tu modelo Alumno tiene FK/OneToOne llamado 'usuario'
    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == "usuario":
            # Solo usuarios con rol alumno y que aún no estén ligados a un Alumno
            kwargs["queryset"] = (
                Usuario.objects
                .filter(rol="alumno")
                .filter(alumno__isnull=True)   # quita esta línea si no es OneToOne/único
            )
        return super().formfield_for_foreignkey(db_field, request, **kwargs)

@admin.register(Docente)
class DocenteAdmin(admin.ModelAdmin):
    readonly_fields = ('usuario',)
    def formfield_for_foreignkey(self, db_field, request, **kwargs):
        if db_field.name == "usuario":
            kwargs["queryset"] = (
                Usuario.objects
                .filter(rol="docente")
                #.filter(docente__isnull=True)  # quita esta línea si no es OneToOne/único
            )
        return super().formfield_for_foreignkey(db_field, request, **kwargs)



# Register your models here.
admin.site.register(Grupo)
admin.site.register(GrupoMateria)
admin.site.register(Materia)
admin.site.register(Especialidad)
admin.site.register(CicloEscolar)
admin.site.register(PeriodoAcademico)
admin.site.register(Calificacion)
admin.site.register(Asistencia)


@admin.register(EvaluacionAuditLog)
class EvaluacionAuditLogAdmin(admin.ModelAdmin):
    # La bitácora de auditoría solo se consulta: no se agrega, no se edita y no se borra a mano
    list_display = ('fecha_hora', 'accion', 'calificacion', 'asistencia', 'valor', 'usuario', 'motivo')
    list_filter = ('accion',)

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
