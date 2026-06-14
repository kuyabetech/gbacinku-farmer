// src/hooks/useAuth.ts
import { useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { offlineStorage } from '../utils/offlineStorage';
import { getAuth, signInWithEmailAndPassword, signOut, User } from 'firebase/auth';
import { app } from '../firebase/firebase'; // your firebase initialization file

const auth = getAuth(app);

type OfflineUser = {
  uid: string;
  email: string;
  displayName?: string;
};

export const useAuth = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    const unsubscribeNet = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected ?? false);
    });

    const unsubscribeAuth = auth.onAuthStateChanged(currentUser => {
      setUser(currentUser);
      setLoading(false);
    });

    return () => {
      unsubscribeNet();
      unsubscribeAuth();
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      if (isOnline) {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const userData: OfflineUser = {
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || undefined,
        };

        await offlineStorage.saveUserOffline(userData);
        await offlineStorage.saveCredentials(email, password);
        setUser(user);
      } else {
        const savedCreds = await offlineStorage.getCredentials();
        if (savedCreds?.email === email && savedCreds?.password === password) {
          const offlineUser = await offlineStorage.getOfflineUser();
          if (offlineUser) {
            setUser({
              uid: offlineUser.uid,
              email: offlineUser.email,
              displayName: offlineUser.displayName,
            } as any);
          } else {
            throw new Error('No offline user data found');
          }
        } else {
          throw new Error('Invalid credentials or no saved login');
        }
      }
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  };

  const logout = async () => {
    try {
      if (isOnline) await signOut(auth);
      await offlineStorage.clearOfflineData();
      setUser(null);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  return { user, login, logout, loading, isOnline };
};
