from rest_framework.routers import DefaultRouter
from django.urls import path
from .views import GrupoView, MateriaView, AlumnoView, DocenteView, GrupoMateriaView, resumen_dashboard, resumen_docente, resumen_alumno, CicloEscolarView, PeriodoAcademicoView, ciclo_activo

#api versioning
router = DefaultRouter()
router.register(r'grupos', GrupoView)
router.register(r'alumnos', AlumnoView)
router.register(r'docentes', DocenteView)
router.register(r'materias', MateriaView)
router.register(r'grupomaterias', GrupoMateriaView)
router.register(r'ciclos', CicloEscolarView)
router.register(r'periodos', PeriodoAcademicoView)

# El resumen es una función (no un ViewSet), por eso se registra a mano con path()
urlpatterns = [
    path('dashboard/', resumen_dashboard),
    path('docente/resumen/', resumen_docente),
    path('alumno/resumen/', resumen_alumno),
    path('ciclo-activo/', ciclo_activo),
] + router.urls