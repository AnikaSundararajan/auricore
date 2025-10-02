/**
 * This file is the main application component.
 * Sets up routing and other global configurations.
 */

import { BrowserRouter, Routes, Route } from 'react-router-dom'
import HomePage from './pages/index'
import ExampleProduct from './pages/products/example-product'
import Profile from './pages/profile'
import SearchResults from './pages/search-results'
import Login from './pages/login'
import SubmitTransaction from './pages/submit-transaction'
import Feedback from './pages/feedback'
import AdvancedPrice from './pages/products/advanced-pricing'
import SignUp from './pages/signup'
import React, { useEffect, useState } from 'react'
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth'
import { auth } from './services/fb-config'
import ProductPage from './pages/products/product-page'

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
}

// Create context for authentication
export const AuthContext = React.createContext<AuthContextType>({
  user: null,
  loading: true
});

const App: React.FC = () => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Listen for authentication state changes
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });

    // Cleanup subscription on unmount
    return () => unsubscribe();
  }, []);

  // Show loading spinner while checking auth state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={{ user, loading }}>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/products/c9b1a5d3e9f4bb0e8c2fd7d9a0d7f47f0a1b2c3d" element={<ExampleProduct />} />
          {/* Slug-based product routes */}
          <Route path="/products/:slug" element={<ProductPage />} />

          <Route path="/products/advanced-pricing" element={<AdvancedPrice />} />
          <Route path="/search-results" element={<SearchResults />} />
          <Route path="/login" element={<Login />} />
          <Route path="/submit-transaction" element={<SubmitTransaction />} />
          <Route path="/feedback" element={<Feedback />} />
          <Route path="/signup" element={<SignUp />} />
        </Routes>
      </BrowserRouter>
    </AuthContext.Provider>
  );
};

export default App;