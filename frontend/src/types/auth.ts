export type UserRole =
  | 'founder'
  | 'director'
  | 'sales'
  | 'warehouse'
  | 'procurement'
  | 'logistics'
  | 'cash'
  | 'brigadier'
  | 'accounting';

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  phone: string;
  isActive: boolean;
  createdAt: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse {
  success: boolean;
  data: {
    user: User;
    accessToken: string;
    refreshToken: string;
  };
  message: string;
}

export interface MeResponse {
  success: boolean;
  data: User;
}
