
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { IAuthProvider, AuthUser, AuthStateCallback } from './types';

// Replace with your actual Firebase config or use environment variables
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "SENDER_ID",
  appId: "APP_ID"
};

export class FirebaseAuthProvider implements IAuthProvider {
  readonly name = "Firebase";
  private auth;

  constructor() {
    // Check if window exists to prevent SSR issues, although this is a client app
    try {
      const app = initializeApp(firebaseConfig);
      this.auth = getAuth(app);
    } catch (e) {
      console.warn("Firebase initialization failed. Ensure config is valid.");
    }
  }

  private mapUser(user: User | null): AuthUser | null {
    if (!user) return null;
    return {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      photoURL: user.photoURL
    };
  }

  async signInWithGoogle(): Promise<AuthUser> {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(this.auth, provider);
    return this.mapUser(result.user)!;
  }

  async signOut(): Promise<void> {
    await signOut(this.auth);
  }

  onAuthStateChanged(callback: AuthStateCallback): () => void {
    return onAuthStateChanged(this.auth, (user) => {
      callback(this.mapUser(user));
    });
  }

  getCurrentUser(): AuthUser | null {
    return this.mapUser(this.auth.currentUser);
  }
}
