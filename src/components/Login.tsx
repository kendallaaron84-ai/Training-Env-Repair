import React, { useState } from 'react';
import { auth } from '../firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { Lock, AlertCircle, Loader2 } from 'lucide-react';

export const Login: React.FC = () => {
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    const provider = new GoogleAuthProvider();

    try {
      await signInWithPopup(auth, provider);
      // App.tsx listener will handle the redirect automatically
    } catch (err: any) {
      console.error("Login Error:", err);
      if (err.code === 'auth/popup-closed-by-user') {
        setError("Sign-in cancelled.");
      } else if (err.code === 'auth/configuration-not-found') {
        setError("Google Sign-In is not enabled in the Firebase Console.");
      } else {
        setError("Failed to sign in. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-black border border-gray-800 p-8 rounded-lg shadow-2xl w-full max-w-md animate-fade-in">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-ramp-gold mb-2">R.A.M.P.</h1>
          <p className="text-gray-500 text-sm tracking-widest uppercase">Accelerator Portal</p>
        </div>

        <div className="space-y-6">
          <div className="bg-gray-900/50 p-4 rounded border border-gray-800 text-center">
             <Lock className="w-8 h-8 text-gray-500 mx-auto mb-2" />
             <p className="text-xs text-gray-400">Secure Access Required</p>
          </div>

          {error && (
            <div className="bg-red-900/20 border border-red-900/50 p-3 rounded flex items-center text-red-400 text-sm">
              <AlertCircle className="w-4 h-4 mr-2 flex-shrink-0" />
              {error}
            </div>
          )}

          <button
            onClick={handleGoogleLogin}
            disabled={loading}
            className="w-full bg-white text-black font-bold py-3 rounded hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-3"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
                Sign in with Google
              </>
            )}
          </button>
        </div>

        <div className="mt-6 text-center">
          <p className="text-xs text-gray-600">
            Protected System. Authorized Personnel Only.<br />
            Contact System Admin for access.
          </p>
        </div>
      </div>
    </div>
  );
};