export type Role = 'ADMIN' | 'SELLER';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
}

/** Response of POST /api/admin/auth/login. */
export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresAt: string;
  user: SessionUser & { active: boolean; createdAt: string };
}

export interface Session {
  token: string;
  expiresAt: number;
  user: SessionUser;
}
