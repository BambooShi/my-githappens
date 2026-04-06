import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Cookies from 'js-cookie';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    const token = Cookies.get('accessToken');

    if (!token) {
      setRole(null);
      setLoading(false);
      return null;
    }

    setLoading(true);
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/me/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        Cookies.remove('accessToken');
        setRole(null);
        return null;
      }

      const data = await res.json();
      setRole(data.role ?? null);
      return data;
    } catch (error) {
      setRole(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  return (
    <AuthContext.Provider value={{ role, loading, refreshUser, setRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
