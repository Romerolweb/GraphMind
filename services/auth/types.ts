
export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

export type AuthStateCallback = (user: AuthUser | null) => void;

/**
 * Interface for Authentication Providers
 * Implement this to add new services (Auth0, Supabase, Firebase etc.)
 */
export interface IAuthProvider {
  readonly name: string;
  
  signInWithGoogle(): Promise<AuthUser>;
  signOut(): Promise<void>;
  onAuthStateChanged(callback: AuthStateCallback): () => void;
  getCurrentUser(): AuthUser | null;
}
