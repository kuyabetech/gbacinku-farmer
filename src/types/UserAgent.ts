export type UserRole = 'admin' | 'agent';

export type UserAgent = {
  id: string;
  email: string | null;
  role: UserRole;
  displayName?: string;
  photoURL?: string;
  createdAt: Date;
  lastLogin: Date;
};

export const getDefaultUserAgent = (id: string, email: string | null): UserAgent => ({
  id,
  email,
  role: 'agent', // default to agent instead of guest
  createdAt: new Date(),
  lastLogin: new Date()
});
