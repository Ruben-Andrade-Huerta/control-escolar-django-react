import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/authProvider';
import { obtenerRutaInicio, RUTA_CAMBIAR_PASSWORD } from '../auth/rutasPorRol';

// Protege una página:
// 1. Sin sesión → al login.
// 2. Con sesión pero de otro rol → a la página de inicio de SU rol.
//
// Props:
// - rolesPermitidos: ["admin"], ["docente"]... Si no se manda, cualquier usuario con sesión puede entrar.
// - permitirPasswordTemporal: true solo en la página de cambiar contraseña. En las demás,
//   un usuario con contraseña temporal es mandado primero a cambiarla.
const PrivateRoute = ({ children, rolesPermitidos, permitirPasswordTemporal = false }) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  // Mientras se revisa el token, no redirigir
  if (isLoading) {
    return <div>Cargando...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Con contraseña temporal no se puede usar el sistema hasta cambiarla
  if (user.debe_cambiar_password && !permitirPasswordTemporal) {
    return <Navigate to={RUTA_CAMBIAR_PASSWORD} replace />;
  }

  if (rolesPermitidos && !rolesPermitidos.includes(user.rol)) {
    const rutaInicio = obtenerRutaInicio(user.rol);

    // Un rol desconocido no tiene a dónde ir (redirigir a /login haría un ciclo infinito)
    if (rutaInicio === null) {
      return <div className="p-8 text-[14px]">Tu cuenta no tiene un rol válido. Contacta al administrador.</div>;
    }

    // replace: la página prohibida no queda en el historial (el botón "atrás" no regresa a ella)
    return <Navigate to={rutaInicio} replace />;
  }

  return children;
};

export default PrivateRoute;
