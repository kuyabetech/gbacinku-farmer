export type UserRole = 'farmer' | 'agent' | 'admin';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  displayName?: string;
  phoneNumber?: string;
  createdAt: Date;
}
