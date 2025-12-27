
import { IAuthProvider, AuthUser, AuthStateCallback } from './types';

export class MockAuthProvider implements IAuthProvider {
  readonly name = "Mock";
  private currentUser: AuthUser | null = null;
  private listeners: AuthStateCallback[] = [];

  async signInWithGoogle(): Promise<AuthUser> {
    return new Promise((resolve) => {
      setTimeout(() => {
        this.currentUser = {
          uid: "mock-123",
          email: "guest@graphmind.ai",
          displayName: "Guest Researcher",
          photoURL: "https://api.dicebear.com/7.x/bottts/svg?seed=Graph"
        };
        this.notify();
        resolve(this.currentUser);
      }, 800);
    });
  }

  async signOut(): Promise<void> {
    this.currentUser = null;
    this.notify();
  }

  onAuthStateChanged(callback: AuthStateCallback): () => void {
    this.listeners.push(callback);
    callback(this.currentUser);
    return () => {
      this.listeners = this.listeners.filter(l => l !== callback);
    };
  }

  getCurrentUser(): AuthUser | null {
    return this.currentUser;
  }

  private notify() {
    this.listeners.forEach(l => l(this.currentUser));
  }
}
