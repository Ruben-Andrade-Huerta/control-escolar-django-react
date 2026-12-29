import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/authProvider';
import { obtenerRutaDespuesDeLogin } from '../auth/rutasPorRol';

// Para la dirección "/": con sesión, manda a la página de inicio del rol; sin sesión, al login
const RutaInicio = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div>Cargando...</div>;
  }

  if (isAuthenticated) {
    const rutaInicio = obtenerRutaDespuesDeLogin(user);
    if (rutaInicio !== null) {
      return <Navigate to={rutaInicio} replace />;
    }
  }

  return <Navigate to="/login" replace />;
};

export default RutaInicio;
