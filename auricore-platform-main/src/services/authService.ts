// src/services/authService.ts
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  updateProfile,
  type User,
  type UserCredential,
  type ConfirmationResult,
  type Unsubscribe
} from 'firebase/auth';
import { auth, googleProvider } from './fb-config';

// Type definitions
export type AuthStateCallback = (user: User | null) => void;

// ✅ Sign up with email, password, and name
export const signUpWithEmail = async (
  email: string,
  password: string,
  name: string
): Promise<User> => {
  try {
    const userCredential: UserCredential = await createUserWithEmailAndPassword(auth, email, password);

    // ✅ Set the display name
    await updateProfile(userCredential.user, {
      displayName: name
    });

    return userCredential.user;
  } catch (error: any) {
    console.error('Error signing up with email:', error);
    throw error;
  }
};

// Sign in with email and password
export const signInWithEmail = async (email: string, password: string): Promise<User> => {
  try {
    const userCredential: UserCredential = await signInWithEmailAndPassword(auth, email, password);
    return userCredential.user;
  } catch (error: any) {
    console.error('Error signing in with email:', error);
    throw error;
  }
};

// Sign in with Google
export const signInWithGoogle = async (): Promise<User> => {
  try {
    const result: UserCredential = await signInWithPopup(auth, googleProvider);
    return result.user;
  } catch (error: any) {
    console.error('Error signing in with Google:', error);
    throw error;
  }
};

// ✅ Sign out
export const logout = async (): Promise<void> => {
  try {
    await signOut(auth);
  } catch (error: any) {
    console.error('Error signing out:', error);
    throw error;
  }
};

// Listen to auth state changes
export const onAuthStateChange = (callback: AuthStateCallback): Unsubscribe => {
  return onAuthStateChanged(auth, callback);
};

// Setup reCAPTCHA
export const setupRecaptcha = (containerId: string): RecaptchaVerifier => {
  if (!window.recaptchaVerifier) {
    window.recaptchaVerifier = new RecaptchaVerifier(auth, containerId, {
      'size': 'normal',
      'callback': (_response: any) => {
        console.log('reCAPTCHA solved');
      },
      'expired-callback': () => {
        console.log('reCAPTCHA expired');
      }
    });
  }
  return window.recaptchaVerifier;
};

// Phone verification
export const sendVerificationCode = async (
  phoneNumber: string,
  recaptchaVerifier: RecaptchaVerifier
): Promise<ConfirmationResult> => {
  try {
    return await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
  } catch (error: any) {
    console.error('Error sending verification code:', error);
    throw error;
  }
};

export const verifyPhoneNumber = async (
  confirmationResult: ConfirmationResult,
  verificationCode: string
): Promise<User> => {
  try {
    const result: UserCredential = await confirmationResult.confirm(verificationCode);
    return result.user;
  } catch (error: any) {
    console.error('Error verifying phone number:', error);
    throw error;
  }
};

export const cleanupRecaptcha = (): void => {
  if (window.recaptchaVerifier) {
    window.recaptchaVerifier.clear();
    window.recaptchaVerifier = null;
  }
};

declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier | null;
  }
}
