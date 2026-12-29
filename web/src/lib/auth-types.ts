export interface UserInfo {
  id: string;
  fullName: string;
  email: string;
  isSuperAdmin: boolean;
}

export interface LoginResponse {
  accessToken: string;
  expiresIn: number;
  user: UserInfo;
  requiresMfa: boolean;
  challengeId: string | null;
  refreshToken?: string | null;
}

export interface RegisterCandidateResponse {
  userId: string;
  email: string;
  emailVerified: boolean;
  accessToken: string;
  expiresIn: number;
}

export interface CompanySummary {
  id: string;
  name: string;
  role: "owner" | "admin" | "recruiter" | "viewer";
}