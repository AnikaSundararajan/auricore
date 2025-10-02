import React, { useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import { signInWithEmail, signInWithGoogle } from '../services/authService';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';

interface LoginState {
  email: string;
  password: string;
  error: string;
  loading: boolean;
}

const Login: React.FC = () => {
  const [formData, setFormData] = useState<LoginState>({
    email: '',
    password: '',
    error: '',
    loading: false
  });

  const navigate = useNavigate();

  const { email, password, error, loading } = formData;

  const updateFormData = (field: keyof LoginState, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleEmailLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      updateFormData('loading', true);
      updateFormData('error', '');
      const user: User = await signInWithEmail(email, password);
      console.log('Login successful:', user);
      // Only navigate if login is successful
      navigate('/profile');
      console.log('Navigate to profile page');
    } catch (error: any) {
      console.error('Login error:', error);
      updateFormData('error', 'Failed to log in. Please check your credentials.');
      // Don't navigate - stay on login page
    } finally {
      updateFormData('loading', false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      updateFormData('loading', true);
      updateFormData('error', '');
      const user: User = await signInWithGoogle();
      console.log('Google login successful:', user);
      // Only navigate if login is successful
      navigate('/profile');
      console.log('Navigate to profile page');
    } catch (error: any) {
      console.error('Google login error:', error);
      updateFormData('error', 'Failed to log in with Google.');
      // Don't navigate - stay on login page
    } finally {
      updateFormData('loading', false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    updateFormData(name as keyof LoginState, value);
  };

  const handleCreateAccount = () => {
    navigate('/signup');
    console.log('Navigate to signup page');
  };

  return (
    <>
      <Navbar displace={false} />
      <div className="flex flex-col items-center justify-center h-screen bg-white px-4">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold text-center mb-8">SIGN IN</h1>

          {error && <div className="text-red-600 text-sm mb-4 text-center">{error}</div>}

          <form onSubmit={handleEmailLogin} className="space-y-4">
            <input
              type="email"
              name="email"
              placeholder="Email Address"
              value={email}
              onChange={handleInputChange}
              disabled={loading}
              required
              className="w-full px-4 py-2 rounded-md bg-blue-100 text-black placeholder-gray-600 focus:outline-none"
            />
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={password}
              onChange={handleInputChange}
              disabled={loading}
              required
              className="w-full px-4 py-2 rounded-md bg-blue-100 text-black placeholder-gray-600 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 rounded-md transition-colors"
            >
              {loading ? 'Logging in...' : 'LOG IN'}
            </button>
          </form>

          <div className="text-center mt-3">
            <button
              onClick={handleCreateAccount}
              className="text-sm text-blue-600 underline"
            >
              Create an account
            </button>
          </div>

          <div className="mt-6">
            <button
              onClick={handleGoogleLogin}
              className="w-full bg-white text-black border border-gray-300 hover:bg-neutral-100 font-medium py-2 rounded-md transition-colors"
              disabled={loading}
              type="button"
            >
              {loading ? 'Logging in...' : 'Log In with Google'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Login;