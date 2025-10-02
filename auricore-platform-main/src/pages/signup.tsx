import React, { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { signUpWithEmail, signInWithGoogle } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import { createUser, getBusiness, updateBusiness } from '../services/api';
import Navbar from '../components/Navbar';

interface SignUpState {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  businessId: string;
  error: string;
  loading: boolean;
}

const SignUp: React.FC = () => {
  const [formData, setFormData] = useState<SignUpState>({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessId: '',
    error: '',
    loading: false
  });

  const [showPinModal, setShowPinModal] = useState(false);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState('');

  const navigate = useNavigate();

  const updateFormData = (field: keyof SignUpState, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const { name, value } = e.target;
    updateFormData(name as keyof SignUpState, value);
  };

  const validatePinAndCreate = async (businessId: string, pin: string) => {
    try {
      // First, validate the PIN using the business API
      const busn_details = await getBusiness(businessId);

      // Check if PIN is valid
      if (busn_details.busn_pin !== pin) {
        throw new Error('Incorrect PIN');
      }

      // PIN is valid - now create Firebase user
      const { name, email, password } = formData;
      let user: User;

      try {
        user = await signUpWithEmail(email, password, name);
      } catch (firebaseError: any) {
        console.error('Firebase user creation failed:', firebaseError);

        // Handle specific Firebase error codes
        let errorMessage = 'Failed to create account. Please try again.';
        if (firebaseError.code === 'auth/email-already-in-use') {
          errorMessage = 'An account with this email already exists. Please use a different email or log in.';
        } else if (firebaseError.code === 'auth/invalid-email') {
          errorMessage = 'Invalid email address. Please check your email and try again.';
        } else if (firebaseError.code === 'auth/weak-password') {
          errorMessage = 'Password is too weak. Please use a stronger password.';
        } else if (firebaseError.code === 'auth/operation-not-allowed') {
          errorMessage = 'Email/password accounts are not enabled. Please contact support.';
        } else if (firebaseError.message) {
          errorMessage = firebaseError.message;
        }

        throw new Error(errorMessage);
      }

      // Firebase user created successfully - now create user in your backend
      try {
        await createUser(user.uid, user.displayName || "", user.email || "", businessId);
      } catch (backendError: any) {
        console.error('Backend user creation failed:', backendError);

        // If backend user creation fails, clean up Firebase user
        try {
          await user.delete();
        } catch (deleteErr) {
          console.error('Failed to delete Firebase user after backend failure:', deleteErr);
        }

        let errorMessage = 'Failed to complete account setup. Please try again.';
        if (backendError.message) {
          errorMessage = backendError.message;
        }

        throw new Error(errorMessage);
      }

      // Everything successful - close modal and navigate to profile
      setShowPinModal(false);
      setEnteredPin('');
      setPinError('');
      navigate('/profile');

    } catch (err: any) {
      console.error('PIN validation or user creation failed:', err);

      // Set error message for display in PIN modal
      setPinError(err.message || 'Something went wrong. Please try again.');
    } finally {
      updateFormData('loading', false);
    }
  };

  const handleEmailSignUp = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const { name, email, password, confirmPassword, businessId } = formData;

    if (password !== confirmPassword) {
      updateFormData('error', 'Passwords do not match');
      return;
    }

    if (password.length < 6) {
      updateFormData('error', 'Password must be at least 6 characters');
      return;
    }

    updateFormData('error', '');

    if (businessId.trim()) {
      // Show PIN modal first if business ID is provided
      setShowPinModal(true);
    } else {
      // No business ID - create Firebase user and backend user directly
      try {
        updateFormData('loading', true);
        let user: User;

        try {
          user = await signUpWithEmail(email, password, name);
        } catch (firebaseError: any) {
          console.error('Firebase user creation failed:', firebaseError);

          // Handle specific Firebase error codes
          let errorMessage = 'Failed to create account. Please try again.';
          if (firebaseError.code === 'auth/email-already-in-use') {
            errorMessage = 'An account with this email already exists. Please use a different email or log in.';
          } else if (firebaseError.code === 'auth/invalid-email') {
            errorMessage = 'Invalid email address. Please check your email and try again.';
          } else if (firebaseError.code === 'auth/weak-password') {
            errorMessage = 'Password is too weak. Please use a stronger password.';
          } else if (firebaseError.code === 'auth/operation-not-allowed') {
            errorMessage = 'Email/password accounts are not enabled. Please contact support.';
          } else if (firebaseError.message) {
            errorMessage = firebaseError.message;
          }

          throw new Error(errorMessage);
        }

        try {
          await createUser(user.uid, user.displayName || "", user.email || "", businessId);
        } catch (backendError: any) {
          console.error('Backend user creation failed:', backendError);

          // If backend user creation fails, clean up Firebase user
          try {
            await user.delete();
          } catch (deleteErr) {
            console.error('Failed to delete Firebase user after backend failure:', deleteErr);
          }

          let errorMessage = 'Failed to complete account setup. Please try again.';
          if (backendError.message) {
            errorMessage = backendError.message;
          }

          throw new Error(errorMessage);
        }

        navigate('/profile');
      } catch (error: any) {
        console.error('Sign up error:', error);
        updateFormData('error', error.message || 'Failed to create account');
      } finally {
        updateFormData('loading', false);
      }
    }
  };

  const handlePinSubmit = async () => {
    if (formData.businessId.trim()) {
      updateFormData('loading', true);
      setPinError(''); // Clear previous errors
      await validatePinAndCreate(formData.businessId.trim(), enteredPin);
    }
  };

  const validatePinAndCreateForGoogle = async (businessId: string, pin: string) => {
    try {
      // First, validate the PIN using the business API
      const busn_details = await getBusiness(businessId);

      // Check if PIN is valid
      if (busn_details.busn_pin !== pin) {
        throw new Error('Incorrect PIN');
      }

      // PIN is valid - now create Firebase user
      let user: User;

      try {
        user = await signInWithGoogle();
      } catch (firebaseError: any) {
        console.error('Google sign in failed:', firebaseError);

        // Handle specific Firebase error codes
        let errorMessage = 'Failed to sign in with Google. Please try again.';
        if (firebaseError.code === 'auth/popup-closed-by-user') {
          errorMessage = 'Sign in was cancelled. Please try again.';
        } else if (firebaseError.code === 'auth/popup-blocked') {
          errorMessage = 'Popup was blocked. Please allow popups and try again.';
        } else if (firebaseError.code === 'auth/cancelled-popup-request') {
          errorMessage = 'Sign in was cancelled. Please try again.';
        } else if (firebaseError.code === 'auth/account-exists-with-different-credential') {
          errorMessage = 'An account already exists with this email using a different sign-in method.';
        } else if (firebaseError.message) {
          errorMessage = firebaseError.message;
        }

        throw new Error(errorMessage);
      }

      // Create user in your backend
      try {
        await createUser(user.uid, user.displayName || "", user.email || "", businessId);
      } catch (backendError: any) {
        console.error('Backend user creation failed:', backendError);

        // If backend user creation fails, clean up Firebase user
        try {
          await user.delete();
        } catch (deleteErr) {
          console.error('Failed to delete Firebase user after backend failure:', deleteErr);
        }

        let errorMessage = 'Failed to complete account setup. Please try again.';
        if (backendError.message) {
          errorMessage = backendError.message;
        }

        throw new Error(errorMessage);
      }

      // Everything successful - navigate to profile
      navigate('/profile');

    } catch (err: any) {
      console.error('PIN validation or user creation failed:', err);
      throw err; // Re-throw to be handled by the caller
    }
  };

  const handleGoogleSignUp = async (): Promise<void> => {
    try {
      updateFormData('loading', true);
      updateFormData('error', '');

      const input = window.prompt('Enter a Business ID to join one, or leave blank to create your own');
      const trimmed = input?.trim();

      if (trimmed) {
        const pin = window.prompt('Enter the PIN for the business');
        if (!pin) throw new Error('PIN required');

        await validatePinAndCreateForGoogle(trimmed, pin);
      } else {
        let user: User;

        try {
          user = await signInWithGoogle();
        } catch (firebaseError: any) {
          console.error('Google sign in failed:', firebaseError);

          // Handle specific Firebase error codes
          let errorMessage = 'Failed to sign in with Google. Please try again.';
          if (firebaseError.code === 'auth/popup-closed-by-user') {
            errorMessage = 'Sign in was cancelled. Please try again.';
          } else if (firebaseError.code === 'auth/popup-blocked') {
            errorMessage = 'Popup was blocked. Please allow popups and try again.';
          } else if (firebaseError.code === 'auth/cancelled-popup-request') {
            errorMessage = 'Sign in was cancelled. Please try again.';
          } else if (firebaseError.code === 'auth/account-exists-with-different-credential') {
            errorMessage = 'An account already exists with this email using a different sign-in method.';
          } else if (firebaseError.message) {
            errorMessage = firebaseError.message;
          }

          throw new Error(errorMessage);
        }

        try {
          await createUser(user.uid, user.displayName || "", user.email || "", '');
        } catch (backendError: any) {
          console.error('Backend user creation failed:', backendError);

          // If backend user creation fails, clean up Firebase user
          try {
            await user.delete();
          } catch (deleteErr) {
            console.error('Failed to delete Firebase user after backend failure:', deleteErr);
          }

          let errorMessage = 'Failed to complete account setup. Please try again.';
          if (backendError.message) {
            errorMessage = backendError.message;
          }

          throw new Error(errorMessage);
        }

        navigate('/profile');
      }
    } catch (error: any) {
      console.error('Google sign up error:', error);
      updateFormData('error', error.message || 'Failed to sign up with Google');
    } finally {
      updateFormData('loading', false);
    }
  };

  const { name, email, password, confirmPassword, businessId, error, loading } = formData;

  return (
    <>
      <Navbar displace={false} />
      <div className="flex flex-col items-center justify-center h-screen bg-white px-4">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold text-center mb-8">SIGN UP</h1>

          {error && <div className="text-red-600 text-sm mb-4 text-center">{error}</div>}

          <form onSubmit={handleEmailSignUp} className="space-y-4">
            <input
              type="text"
              name="name"
              placeholder="Full Name"
              value={name}
              onChange={handleInputChange}
              disabled={loading}
              required
              className="w-full px-4 py-2 rounded-md bg-blue-100"
            />
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={email}
              onChange={handleInputChange}
              disabled={loading}
              required
              className="w-full px-4 py-2 rounded-md bg-blue-100"
            />
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={password}
              onChange={handleInputChange}
              disabled={loading}
              required
              minLength={6}
              className="w-full px-4 py-2 rounded-md bg-blue-100"
            />
            <input
              type="password"
              name="confirmPassword"
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={handleInputChange}
              disabled={loading}
              required
              minLength={6}
              className="w-full px-4 py-2 rounded-md bg-blue-100"
            />
            <input
              type="text"
              name="businessId"
              placeholder="Business ID (optional)"
              value={businessId}
              onChange={handleInputChange}
              disabled={loading}
              className="w-full px-4 py-2 rounded-md bg-blue-100"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 rounded-md transition-colors"
            >
              {loading ? 'Creating Account...' : 'SIGN UP'}
            </button>
          </form>

          <div className="mt-6">
            <button
              onClick={handleGoogleSignUp}
              className="w-full bg-white text-black border border-gray-300 hover:bg-neutral-100 font-medium py-2 rounded-md transition-colors"
              disabled={loading}
              type="button"
            >
              {loading ? 'Signing up...' : 'Sign Up with Google'}
            </button>
          </div>

          <div className="text-center mt-4">
            <a href="/login" className="text-sm text-blue-600 underline">
              Already have an account? Log In
            </a>
          </div>
        </div>

        {/* PIN Modal */}
        {showPinModal && (
          <div className="fixed inset-0 bg-black bg-opacity-30 flex justify-center items-center z-10">
            <div className="bg-white p-6 rounded-lg shadow-lg w-96">
              <h2 className="text-xl font-semibold mb-4">Enter Business PIN</h2>
              <input
                type="text"
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value)}
                className="w-full px-3 py-2 border rounded-md"
                placeholder="PIN"
              />
              {pinError && <p className="text-red-600 text-sm mt-2">{pinError}</p>}
              <div className="flex justify-end mt-4 gap-2">
                <button
                  className="px-4 py-2 bg-gray-300 rounded"
                  onClick={() => {
                    setShowPinModal(false);
                    setEnteredPin('');
                    setPinError('');
                  }}
                >
                  Cancel
                </button>
                <button
                  className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                  onClick={handlePinSubmit}
                  disabled={loading}
                >
                  {loading ? 'Submitting...' : 'Submit'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default SignUp;