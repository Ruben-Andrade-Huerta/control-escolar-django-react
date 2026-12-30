from rest_framework import viewsets, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework.decorators import api_view, permission_classes, action
from django.db.models import Subquery, OuterRef, Prefetch, Count, Q

from .serializers import GrupoSerializer, AlumnoSerializer, DocenteSerializer, MateriaSerializer, MateriaAdminSerializer, GrupoMateriaSerializer
from .serializers import CicloEscolarSerializer, PeriodoAcademicoSerializer
from .models import Grupo, Materia, Alumno, Docente, GrupoMateria, CicloEscolar, PeriodoAcademico, Calificacion, Asistencia
from . import reglas_ciclos
from .reglas_ciclos import ReglaNoCumplida
from usuarios.models import Usuario

from usuarios.permissions import IsAdminRole, IsDocenteRole, IsAlumnoRole, ReadOnly

# --------- Helpers de obtención segura ----------

def _mensaje_si_tiene_evaluaciones(total_calificaciones, total_asistencias, que_se_borra):
    """Regresa el mensaje de "no se puede borrar" si hay calificaciones o asistencias, o "" si no hay.
    Se usa antes de borrar alumnos, clases y periodos (todos con on_delete=PROTECT)."""
    if total_calificaciones == 0 and total_asistencias == 0:
        return ""
    return (
        f"No se puede eliminar {que_se_borra}: tiene {total_calificaciones} calificación(es) "
        f"y {total_asistencias} asistencia(s) registradas."
    )

def _get_docente_from_user(user):
    # Regresa instancia Docente o None
    try:
        return Docente.objects.get(usuario=user)
    except Docente.DoesNotExist:
        return None

def _get_alumno_from_user(user):
    # Regresa instancia Alumno o None
    try:
        return Alumno.objects.get(usuario=user)
    except Alumno.DoesNotExist:
        return None

# ===============================================
class GrupoView(viewsets.ModelViewSet):
    serializer_class = GrupoSerializer
    queryset = Grupo.objects.all()
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsAdminRole()]
        # Lectura para todos los roles autenticados, pero filtrada
        return [IsAuthenticated(), ReadOnly()]

    def get_queryset(self):
        user = self.request.user
        rol = getattr(user, 'rol', None)

        if rol == 'admin':
            return Grupo.objects.all()

        if rol == 'docente':
            docente = _get_docente_from_user(user)
            if not docente:
                return Grupo.objects.none()
            # Grupos asignados al docente vía GrupoMateria (cualquier materia)
            gm_grupos = GrupoMateria.objects.filter(docente=docente, is_active=True).values('grupo_id')
            return Grupo.objects.filter(id__in=Subquery(gm_grupos)).distinct()

        if rol == 'alumno':
            alumno = _get_alumno_from_user(user)
            if not alumno or not alumno.grupo_id:
                return Grupo.objects.none()
            return Grupo.objects.filter(pk=alumno.grupo_id)
        return Grupo.objects.none()

    def destroy(self, request, *args, **kwargs):
        # "Eliminar protegido": solo se puede borrar un grupo que no tiene nada relacionado.
        # Si tiene alumnos o materias (aunque estén inactivas), solo se puede desactivar.
        grupo = self.get_object()

        total_alumnos = Alumno.objects.filter(grupo=grupo).count()
        total_materias = GrupoMateria.objects.filter(grupo=grupo).count()

        if total_alumnos > 0 or total_materias > 0:
            mensaje = (
                f"No se puede eliminar el grupo {grupo.nombre}: tiene {total_alumnos} alumno(s) "
                f"y {total_materias} materia(s) asignada(s). Puedes desactivarlo."
            )
            return Response({"detail": mensaje}, status=status.HTTP_400_BAD_REQUEST)

        # Futuro (Sprint 7): validar calificaciones y asistencias asociadas al grupo
        return super().destroy(request, *args, **kwargs)

# ===============================================
class MateriaView(viewsets.ModelViewSet):
    serializer_class = MateriaSerializer
    queryset = Materia.objects.all()
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsAdminRole()]
        return [IsAuthenticated(), ReadOnly()]

    def get_serializer_class(self):
        # El admin recibe además la lista de grupos y docentes de cada materia
        rol = getattr(self.request.user, 'rol', None)
        if rol == 'admin':
            return MateriaAdminSerializer
        return MateriaSerializer

    def get_queryset(self):
        user = self.request.user
        rol = getattr(user, 'rol', None)

        if rol == 'admin':
            # prefetch_related: trae de una vez los GrupoMateria activos de todas las materias
            # (con su grupo y su docente), en lugar de hacer consultas por cada materia
            asignaciones_activas = Prefetch(
                'grupomateria_set',
                queryset=GrupoMateria.objects.filter(is_active=True).select_related('grupo', 'docente__usuario'),
            )
            return Materia.objects.all().prefetch_related(asignaciones_activas)

        if rol == 'docente':
            docente = _get_docente_from_user(user)
            if not docente:
                return Materia.objects.none()
            gm_mats = GrupoMateria.objects.filter(docente=docente, is_active=True).values('materia_id')
            return Materia.objects.filter(id__in=Subquery(gm_mats)).distinct()

        if rol == 'alumno':
            alumno = _get_alumno_from_user(user)
            if not alumno or not alumno.grupo_id:
                return Materia.objects.none()
            gm_mats = GrupoMateria.objects.filter(grupo_id=alumno.grupo_id, is_active=True).values('materia_id')
            return Materia.objects.filter(id__in=Subquery(gm_mats)).distinct()

        return Materia.objects.none()

    def destroy(self, request, *args, **kwargs):
        # "Eliminar protegido": solo se puede borrar una materia que nunca se asignó a un grupo.
        # Cuenta también las asignaciones inactivas, porque pueden tener historial.
        materia = self.get_object()

        total_asignaciones = GrupoMateria.objects.filter(materia=materia).count()

        if total_asignaciones > 0:
            mensaje = (
                f"No se puede eliminar la materia {materia.nombre}: está asignada a "
                f"{total_asignaciones} grupo(s). Puedes desactivarla."
            )
            return Response({"detail": mensaje}, status=status.HTTP_400_BAD_REQUEST)

        # Futuro (Sprint 7): validar calificaciones ligadas a la materia
        return super().destroy(request, *args, **kwargs)

# ===============================================
class AlumnoView(viewsets.ModelViewSet):
    serializer_class = AlumnoSerializer
    queryset = Alumno.objects.all()
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        # Admin: CRUD. Docente/Alumno: solo lectura; Alumno solo puede verse a sí mismo.
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsAdminRole()]
        return [IsAuthenticated(), ReadOnly()]

    def get_queryset(self):
        user = self.request.user
        rol = getattr(user, 'rol', None)

        if rol == 'admin':
            alumnos = Alumno.objects.all()

            # Filtro opcional por grupo: /api/gestion/alumnos/?grupo=5
            grupo_id = self.request.query_params.get('grupo')
            if grupo_id:
                alumnos = alumnos.filter(grupo_id=grupo_id)

            return alumnos

        if rol == 'docente':
            docente = _get_docente_from_user(user)
            if not docente:
                return Alumno.objects.none()
            # Alumnos de los grupos donde el docente está asignado (vía GrupoMateria activa)
            gm_grupos = GrupoMateria.objects.filter(docente=docente, is_active=True).values('grupo_id')
            return Alumno.objects.filter(grupo_id__in=Subquery(gm_grupos)).distinct()

        if rol == 'alumno':
            alumno = _get_alumno_from_user(user)
            if not alumno:
                return Alumno.objects.none()
            return Alumno.objects.filter(pk=alumno.pk)

        return Alumno.objects.none()

    def destroy(self, request, *args, **kwargs):
        # Un alumno con calificaciones o asistencias no se borra (on_delete=PROTECT)
        alumno = self.get_object()
        mensaje = _mensaje_si_tiene_evaluaciones(
            alumno.calificaciones.count(),
            alumno.asistencias.count(),
            "a este alumno",
        )
        if mensaje:
            return Response({"detail": mensaje}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)

# ===============================================
class DocenteView(viewsets.ModelViewSet):
    serializer_class = DocenteSerializer
    queryset = Docente.objects.all()
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        # Solo admin puede crear/editar/eliminar/listar docentes
        if self.action in ['create', 'update', 'partial_update', 'destroy', 'list']:
            return [IsAuthenticated(), IsAdminRole()]
        # retrieve: docente puede verse a sí mismo; admin cualquiera
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if getattr(user, 'rol', None) == 'admin':
            return Docente.objects.all()
        # Permitir que el docente vea su propio objeto para retrieve
        docente = _get_docente_from_user(user)
        if docente:
            return Docente.objects.filter(pk=docente.pk)
        return Docente.objects.none()
        # # Docente/Alumno no pueden listar (bloqueado en get_permissions)
        # return Docente.objects.none()

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        if getattr(request.user, 'rol', None) == 'admin':
            return super().retrieve(request, *args, **kwargs)
        docente = _get_docente_from_user(request.user)
        if not docente or docente.pk != instance.pk:
            return Response({"detail": "No tienes permiso para ver este docente."},
                            status=status.HTTP_403_FORBIDDEN)
        return super().retrieve(request, *args, **kwargs)

# ===============================================
class GrupoMateriaView(viewsets.ModelViewSet):
    serializer_class = GrupoMateriaSerializer
    queryset = GrupoMateria.objects.all()
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        # Admin: CRUD completo
        if self.action in ['create', 'update', 'partial_update', 'destroy']:
            return [IsAuthenticated(), IsAdminRole()]
        # Docente/Alumno: solo lectura
        return [IsAuthenticated(), ReadOnly()]

    def get_queryset(self):
        user = self.request.user
        rol = getattr(user, 'rol', None)

        if rol == 'admin':
            # Admin puede ver activas e inactivas
            return GrupoMateria.objects.all()

        if rol == 'docente':
            docente = _get_docente_from_user(user)
            if not docente:
                return GrupoMateria.objects.none()
            return GrupoMateria.objects.filter(docente=docente, is_active=True)

        if rol == 'alumno':
            alumno = _get_alumno_from_user(user)
            if not alumno or not alumno.grupo_id:
                return GrupoMateria.objects.none()
            return GrupoMateria.objects.filter(grupo_id=alumno.grupo_id, is_active=True)

        return GrupoMateria.objects.none()

    def destroy(self, request, *args, **kwargs):
        # Una clase con calificaciones o asistencias (aunque estén anuladas) no se borra: es historial.
        # Sin esta revisión, on_delete=PROTECT haría fallar el borrado con un error 500.
        clase = self.get_object()
        mensaje = _mensaje_si_tiene_evaluaciones(
            Calificacion.objects.filter(grupo_materia=clase).count(),
            Asistencia.objects.filter(grupo_materia=clase).count(),
            "esta clase",
        )
        if mensaje:
            return Response({"detail": mensaje}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)

# ===============================================
# Resumen para el Dashboard del admin
# Una sola petición con todos los números, en lugar de pedir listas completas y contarlas en React.
@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAdminRole])
def resumen_dashboard(request):
    # ----- Alumnos (usuarios con rol alumno) -----
    alumnos = Usuario.objects.filter(rol='alumno')
    alumnos_activos = alumnos.filter(is_active=True)
    # Sin grupo: no tienen perfil Alumno, o lo tienen pero sin grupo. Q(...) | Q(...) = "o"
    alumnos_sin_grupo = alumnos_activos.filter(Q(alumno__isnull=True) | Q(alumno__grupo__isnull=True))

    # ----- Docentes (usuarios con rol docente) -----
    docentes = Usuario.objects.filter(rol='docente')
    docentes_activos = docentes.filter(is_active=True)

    # ----- Grupos -----
    grupos_activos = Grupo.objects.filter(is_active=True)
    # El nivel depende del grado: 1–3 Secundaria, 4–6 Preparatoria (igual que Grupo.nivel())
    grupos_secundaria = grupos_activos.filter(grado__lte=3)
    grupos_preparatoria = grupos_activos.filter(grado__gte=4)

    # ----- Materias -----
    materias = Materia.objects.all()
    materias_activas = materias.filter(is_active=True)

    # ----- Alumnos por grupo (para la gráfica) -----
    # annotate + Count: la base de datos cuenta los alumnos de cada grupo en una sola consulta
    # (solo los alumnos cuyo usuario está activo)
    grupos_con_conteo = grupos_activos.annotate(
        total_alumnos=Count('alumno', filter=Q(alumno__usuario__is_active=True))
    ).order_by('grado', 'letra', 'turno')

    alumnos_por_grupo = []
    for grupo in grupos_con_conteo:
        alumnos_por_grupo.append({
            'id': grupo.id,
            'nombre': grupo.nombre,
            'turno': grupo.turno,
            'total_alumnos': grupo.total_alumnos,
        })

    # ----- Últimos usuarios registrados -----
    ultimos = Usuario.objects.order_by('-date_joined', '-id')[:6]
    ultimos_usuarios = []
    for usuario in ultimos:
        ultimos_usuarios.append({
            'id': usuario.id,
            'first_name': usuario.first_name,
            'last_name': usuario.last_name,
            'rol': usuario.rol,
            'date_joined': usuario.date_joined,
        })

    return Response({
        'alumnos': {
            'total': alumnos.count(),
            'activos': alumnos_activos.count(),
            'sin_grupo': alumnos_sin_grupo.count(),
        },
        'docentes': {
            'total': docentes.count(),
            'activos': docentes_activos.count(),
        },
        'grupos': {
            'total': Grupo.objects.count(),
            'activos': grupos_activos.count(),
            'secundaria': grupos_secundaria.count(),
            'preparatoria': grupos_preparatoria.count(),
        },
        'materias': {
            'total': materias.count(),
            'activas': materias_activas.count(),
            'inactivas': materias.count() - materias_activas.count(),
        },
        'alumnos_por_grupo': alumnos_por_grupo,
        'ultimos_usuarios': ultimos_usuarios,
    })


# ===============================================
# Resumen para el Dashboard del docente: sus clases (grupo + materia) y cuántos alumnos tiene
@api_view(['GET'])
@permission_classes([IsAuthenticated, IsDocenteRole])
def resumen_docente(request):
    docente = _get_docente_from_user(request.user)

    # Un docente sin perfil (no se le capturó su número de empleado) todavía no tiene clases
    if docente is None:
        return Response({
            'tiene_perfil': False,
            'numero_empleado': None,
            'clases': [],
            'total_grupos': 0,
            'total_materias': 0,
            'total_alumnos': 0,
        })

    # Sus clases activas. annotate cuenta los alumnos activos del grupo de cada clase
    asignaciones = (
        GrupoMateria.objects
        .filter(docente=docente, is_active=True)
        .select_related('grupo', 'materia')
        .annotate(total_alumnos=Count(
            'grupo__alumno',
            filter=Q(grupo__alumno__usuario__is_active=True),
        ))
        .order_by('grupo__grado', 'grupo__letra', 'materia__nombre')
    )

    clases = []
    grupos_distintos = {}
    materias_distintas = set()
    for asignacion in asignaciones:
        clases.append({
            'id': asignacion.id,
            'grupo': asignacion.grupo.nombre,
            'turno': asignacion.grupo.turno,
            'materia': asignacion.materia.nombre,
            'clave': asignacion.materia.clave,
            'total_alumnos': asignacion.total_alumnos,
        })
        # Un docente puede dar varias materias al mismo grupo: los alumnos de ese grupo se cuentan una vez
        grupos_distintos[asignacion.grupo.id] = asignacion.total_alumnos
        materias_distintas.add(asignacion.materia.id)

    return Response({
        'tiene_perfil': True,
        'numero_empleado': docente.numero_empleado,
        'clases': clases,
        'total_grupos': len(grupos_distintos),
        'total_materias': len(materias_distintas),
        'total_alumnos': sum(grupos_distintos.values()),
    })


# ===============================================
# Resumen para el Dashboard del alumno: su grupo y las materias que lleva (con su docente)
@api_view(['GET'])
@permission_classes([IsAuthenticated, IsAlumnoRole])
def resumen_alumno(request):
    alumno = _get_alumno_from_user(request.user)

    if alumno is None:
        return Response({
            'tiene_perfil': False,
            'matricula': None,
            'grupo': None,
            'materias': [],
        })

    grupo = None
    materias = []
    if alumno.grupo:
        grupo = {
            'nombre': alumno.grupo.nombre,
            'turno': alumno.grupo.turno,
            'nivel': alumno.grupo.nivel(),
        }

        asignaciones = (
            GrupoMateria.objects
            .filter(grupo=alumno.grupo, is_active=True)
            .select_related('materia', 'docente__usuario')
            .order_by('materia__nombre')
        )
        for asignacion in asignaciones:
            usuario_docente = asignacion.docente.usuario
            materias.append({
                'id': asignacion.id,
                'materia': asignacion.materia.nombre,
                'clave': asignacion.materia.clave,
                'docente': f"{usuario_docente.first_name} {usuario_docente.last_name}".strip(),
            })

    return Response({
        'tiene_perfil': True,
        'matricula': alumno.matricula,
        'grupo': grupo,
        'materias': materias,
    })


# ===============================================
# Ciclos escolares y periodos académicos

def _respuesta_regla(error):
    # Una regla no cumplida (ver reglas_ciclos.py) se responde como error 400 con su mensaje
    return Response({"detail": error.mensaje}, status=status.HTTP_400_BAD_REQUEST)


class CicloEscolarView(viewsets.ModelViewSet):
    serializer_class = CicloEscolarSerializer
    queryset = CicloEscolar.objects.all()
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        # Ver: cualquier usuario con sesión. Crear, editar, borrar, activar y cerrar: solo admin
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminRole()]

    def destroy(self, request, *args, **kwargs):
        # Eliminar protegido: solo si está "Próximo" y no tiene periodos (decisión del 29 dic 2026)
        ciclo = self.get_object()
        if ciclo.estado != 'proximo':
            return Response(
                {"detail": f"Solo se puede eliminar un ciclo en estado Próximo. El ciclo {ciclo.nombre} está {ciclo.get_estado_display().lower()}."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        total_periodos = ciclo.periodos.count()
        if total_periodos > 0:
            return Response(
                {"detail": f"No se puede eliminar el ciclo {ciclo.nombre}: tiene {total_periodos} periodo(s). Elimínalos primero."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return super().destroy(request, *args, **kwargs)

    # POST /api/gestion/ciclos/<id>/activar/
    @action(detail=True, methods=['post'])
    def activar(self, request, pk=None):
        ciclo = self.get_object()
        try:
            reglas_ciclos.activar_ciclo(ciclo)
        except ReglaNoCumplida as error:
            return _respuesta_regla(error)
        return Response(self.get_serializer(ciclo).data)

    # POST /api/gestion/ciclos/<id>/cerrar/
    @action(detail=True, methods=['post'])
    def cerrar(self, request, pk=None):
        ciclo = self.get_object()
        try:
            reglas_ciclos.cerrar_ciclo(ciclo)
        except ReglaNoCumplida as error:
            return _respuesta_regla(error)
        return Response(self.get_serializer(ciclo).data)


class PeriodoAcademicoView(viewsets.ModelViewSet):
    serializer_class = PeriodoAcademicoSerializer
    queryset = PeriodoAcademico.objects.all()
    permission_classes = [IsAuthenticated]

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsAdminRole()]

    def get_queryset(self):
        periodos = PeriodoAcademico.objects.all().select_related('ciclo')
        # ?ciclo=<id>: solo los periodos de ese ciclo
        ciclo_id = self.request.query_params.get('ciclo')
        if ciclo_id:
            periodos = periodos.filter(ciclo_id=ciclo_id)
        return periodos

    def destroy(self, request, *args, **kwargs):
        # Eliminar protegido: solo si está "Próximo".
        # Futuro (bloques 3–5): además, sin calificaciones ni asistencias (on_delete=PROTECT)
        periodo = self.get_object()
        if periodo.estado != 'proximo':
            return Response(
                {"detail": f"Solo se puede eliminar un periodo en estado Próximo. {periodo.nombre} está {periodo.get_estado_display().lower()}."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        mensaje = _mensaje_si_tiene_evaluaciones(
            periodo.calificaciones.count(),
            periodo.asistencias.count(),
            f"el periodo {periodo.nombre}",
        )
        if mensaje:
            return Response({"detail": mensaje}, status=status.HTTP_400_BAD_REQUEST)
        return super().destroy(request, *args, **kwargs)

    # POST /api/gestion/periodos/<id>/activar/
    @action(detail=True, methods=['post'])
    def activar(self, request, pk=None):
        periodo = self.get_object()
        try:
            reglas_ciclos.activar_periodo(periodo)
        except ReglaNoCumplida as error:
            return _respuesta_regla(error)
        return Response(self.get_serializer(periodo).data)

    # POST /api/gestion/periodos/<id>/cerrar/
    @action(detail=True, methods=['post'])
    def cerrar(self, request, pk=None):
        periodo = self.get_object()
        try:
            reglas_ciclos.cerrar_periodo(periodo)
        except ReglaNoCumplida as error:
            return _respuesta_regla(error)
        return Response(self.get_serializer(periodo).data)


# GET /api/gestion/ciclo-activo/  (cualquier usuario con sesión; lo usará el navbar)
# Regresa { ciclo: {...} o null, periodo: {...} o null }
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def ciclo_activo(request):
    ciclo = CicloEscolar.objects.filter(estado='activo').first()
    periodo = PeriodoAcademico.objects.filter(estado='activo').select_related('ciclo').first()

    datos_ciclo = None
    if ciclo:
        datos_ciclo = CicloEscolarSerializer(ciclo).data

    datos_periodo = None
    if periodo:
        datos_periodo = PeriodoAcademicoSerializer(periodo).data

    return Response({'ciclo': datos_ciclo, 'periodo': datos_periodo})

