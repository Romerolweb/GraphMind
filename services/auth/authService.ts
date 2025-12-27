
import { IAuthProvider } from './types';
import { FirebaseAuthProvider } from './firebaseProvider';
import { MockAuthProvider } from './mockProvider';

export type ProviderType = 'firebase' | 'mock';

class AuthServiceFactory {
  private static instance: IAuthProvider;

  static getInstance(type: ProviderType = 'mock'): IAuthProvider {
    if (!this.instance) {
      switch (type) {
        case 'firebase':
          this.instance = new FirebaseAuthProvider();
          break;
        case 'mock':
        default:
          this.instance = new MockAuthProvider();
          break;
      }
    }
    return this.instance;
  }
}

// Current active provider - change this string to 'firebase' to enable real auth
export const authService = AuthServiceFactory.getInstance('mock');
