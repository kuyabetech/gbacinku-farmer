import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { auth as firebaseAuth } from '../firebase/firebase';

type User = {
  id: string;
  email?: string | null;
} | null;

type AuthContextValue = {
  user: User;
  setUser: (u: User) => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  setUser: () => {},
  // placeholders to satisfy shape; real impl provided in provider
  login: async () => {},
  logout: async () => {},
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User>(null);

  useEffect(() => {
    if (!firebaseAuth) return;
    const unsubscribe = onAuthStateChanged(firebaseAuth as any, (fbUser: FirebaseUser | null) => {
      if (fbUser) setUser({ id: fbUser.uid, email: fbUser.email ?? null });
      else setUser(null);
    });
    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    if (!firebaseAuth) throw new Error('Firebase auth not initialized');
    const result = await signInWithEmailAndPassword(firebaseAuth as any, email, password);
    setUser({ id: result.user.uid, email: result.user.email ?? null });
  };

  const logout = async () => {
    if (!firebaseAuth) throw new Error('Firebase auth not initialized');
    await signOut(firebaseAuth as any);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, setUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

// default export
export default AuthProvider;
