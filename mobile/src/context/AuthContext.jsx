import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { getMe } from '../services/api';

const Ctx = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser]       = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    SecureStore.getItemAsync('ros_token').then(token => {
      if (token) getMe().then(setUser).catch(() => SecureStore.deleteItemAsync('ros_token')).finally(() => setLoading(false));
      else setLoading(false);
    });
  }, []);

  const loginUser = async (token, userData) => {
    await SecureStore.setItemAsync('ros_token', token);
    setUser(userData);
  };

  const logoutUser = async () => {
    await SecureStore.deleteItemAsync('ros_token');
    setUser(null);
  };

  const refreshUser = async () => {
    const u = await getMe();
    setUser(u);
    return u;
  };

  return <Ctx.Provider value={{ user, loading, loginUser, logoutUser, refreshUser, setUser }}>{children}</Ctx.Provider>;
};

export const useAuth = () => useContext(Ctx);
