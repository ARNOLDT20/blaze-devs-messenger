import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api, { setAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    restoreSession();
  }, []);

  async function restoreSession() {
    try {
      const savedToken = await AsyncStorage.getItem('blaze_token');

      if (!savedToken) {
        setLoading(false);
        return;
      }

      setAuthToken(savedToken);

      const response = await api.get('/api/auth/me');

      if (response.data.success) {
        setToken(savedToken);
        setUser(response.data.user);
      } else {
        await logout();
      }
    } catch {
      await AsyncStorage.removeItem('blaze_token');
      setAuthToken(null);
    } finally {
      setLoading(false);
    }
  }

  async function login(username, password) {
    const response = await api.post('/api/auth/login', {
      username,
      password
    });

    const newToken = response.data.token;

    await AsyncStorage.setItem('blaze_token', newToken);

    setAuthToken(newToken);
    setToken(newToken);
    setUser(response.data.user);

    return response.data;
  }

  async function register(data) {
    const response = await api.post('/api/auth/register', data);

    const newToken = response.data.token;

    await AsyncStorage.setItem('blaze_token', newToken);

    setAuthToken(newToken);
    setToken(newToken);
    setUser(response.data.user);

    return response.data;
  }

  async function logout() {
    await AsyncStorage.removeItem('blaze_token');

    setAuthToken(null);
    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        register,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
