import React, { createContext, useContext, useState, useEffect } from 'react';
import { login as loginService, logout as logoutService, refreshToken, getRefreshToken, getMe } from './authService';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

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
      } catch (err) {
        logoutService();
        setUser(null);
      } finally {
        setIsLoading(false); 
      }
    };

    init();
  }, []);

  const login = async (email, password) => {
    await loginService(email, password);
    // Con el token ya guardado, se piden los datos del usuario que inició sesión
    const me = await getMe();
    setUser(me);
  };

  const logout = () => {
    logoutService();
    setUser(null);
  };

  // Auto-refresh (Cada 4 minutos)
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        await refreshToken();
      } catch {
        logout();
      }
    }, 4 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <AuthContext.Provider value={{ user, login, logout ,isAuthenticated: !!user, isLoading}}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);