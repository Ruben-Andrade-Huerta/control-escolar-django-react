import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { login as loginService, logout as logoutService, refreshToken, getRefreshToken, getMe } from './authService';
import { configurarCierreDeSesion } from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Por qué se cerró la sesión la última vez: null (la cerró el usuario o no ha iniciado),
  // "expirada" (el token venció) o "inactividad" (pasó mucho tiempo sin usar el sistema).
  // La pantalla de login lo usa para mostrar un aviso.
  const [motivoCierre, setMotivoCierre] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        const refresh = getRefreshToken();

        if (refresh) {
          // El access token dura 5 minutos y puede estar vencido al recargar,
          // por eso primero se renueva y después se piden los datos del usuario
          await refreshToken();
          const me = await getMe();
          setUser(me);
        } else {
          setUser(null);
        }
      } catch {
        logoutService();
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, []);

  // Se le pasa a axios la función para cerrar sesión cuando el token ya no se puede renovar.
  // Al quedar user en null, PrivateRoute manda al usuario a /login.
  useEffect(() => {
    configurarCierreDeSesion(() => {
      setUser(null);
      setMotivoCierre("expirada");
    });
  }, []);

  // Regresa los datos del usuario para que la pantalla de login sepa a dónde mandarlo según su rol
  const login = async (email, password) => {
    await loginService(email, password);
    // Con el token ya guardado, se piden los datos del usuario que inició sesión
    const me = await getMe();
    setUser(me);
    setMotivoCierre(null);
    return me;
  };

  // Vuelve a pedir los datos del usuario a /me (por ejemplo, después de cambiar su contraseña,
  // para que debe_cambiar_password ya venga en false)
  const recargarUsuario = async () => {
    const me = await getMe();
    setUser(me);
    return me;
  };

  // Cerrar sesión a propósito (botón "Cerrar sesión")
  const logout = () => {
    logoutService();
    setUser(null);
    setMotivoCierre(null);
  };

  // Cierre automático por no usar el sistema (lo llama ControlInactividad).
  // useCallback hace que sea SIEMPRE la misma función entre renders: ControlInactividad la usa
  // dentro de un useEffect, y si cambiara en cada render, su contador se reiniciaría sin razón.
  const cerrarSesionPorInactividad = useCallback(() => {
    logoutService();
    setUser(null);
    setMotivoCierre("inactividad");
  }, []);

  // Auto-refresh (Cada 4 minutos)
  useEffect(() => {
    const interval = setInterval(async () => {
      // Solo si hay sesión: sin refresh token no hay nada que renovar
      if (!getRefreshToken()) {
        return;
      }
      try {
        await refreshToken();
      } catch {
        logoutService();
        setUser(null);
        setMotivoCierre("expirada");
      }
    }, 4 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout, recargarUsuario, cerrarSesionPorInactividad, isAuthenticated: !!user, isLoading, motivoCierre }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
