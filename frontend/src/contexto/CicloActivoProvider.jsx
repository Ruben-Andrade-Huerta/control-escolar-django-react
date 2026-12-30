import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../auth/authProvider";
import { fetchCicloActivo } from "../services/ciclos";
import { CicloActivoContexto, textoCicloActivo } from "./cicloActivo";

// Pide a la API el ciclo y el periodo activos cuando hay sesión, y los comparte con toda la app.
// recargarCicloActivo() se llama después de activar o cerrar algo, para que el navbar se actualice.
export function CicloActivoProvider({ children }) {
  const { user } = useAuth();

  const [ciclo, setCiclo] = useState(null);
  const [periodo, setPeriodo] = useState(null);

  // useCallback: la misma función entre renders (se usa dentro de un useEffect)
  const recargarCicloActivo = useCallback(async () => {
    try {
      const datos = await fetchCicloActivo();
      setCiclo(datos.ciclo);
      setPeriodo(datos.periodo);
    } catch (error) {
      // Si falla, el navbar dice "Sin ciclo activo"; el resto de la app sigue funcionando
      console.error(error);
      setCiclo(null);
      setPeriodo(null);
    }
  }, []);

  useEffect(() => {
    // Sin sesión no se puede pedir (el endpoint requiere estar autenticado)
    if (!user) {
      setCiclo(null);
      setPeriodo(null);
      return;
    }
    recargarCicloActivo();
  }, [user, recargarCicloActivo]);

  const valor = {
    ciclo,
    periodo,
    texto: textoCicloActivo(ciclo, periodo),
    recargarCicloActivo,
  };

  return <CicloActivoContexto.Provider value={valor}>{children}</CicloActivoContexto.Provider>;
}
