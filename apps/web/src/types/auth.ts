export interface AuthUser {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  status: string;
}