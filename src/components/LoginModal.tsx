
import React, { useState } from 'react';
import { auth, googleProvider } from '../services/firebase';

interface LoginModalProps {
    isOpen: boolean;
    onClose: () => void;
}

const GoogleIcon = () => (
    <svg className="w-5 h-5" aria-hidden="true" focusable="false" data-prefix="fab" data-icon="google" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512">
        <path fill="currentColor" d="M488 261.8C488 403.3 381.5 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 126 23.4 172.9 61.9l-76.3 76.3c-24.2-22.3-56.2-35.4-96.6-35.4-73.6 0-134.3 60.5-134.3 134.3s60.7 134.3 134.3 134.3c84.2 0 112.5-62.7 115.8-92.4H248v-89.8h239.1c1.3 12.8 2.2 26.1 2.2 39.9z"></path>
    </svg>
);

const LoginModal: React.FC<LoginModalProps> = ({ isOpen, onClose }) => {
    const [view, setView] = useState<'login' | 'signup' | 'reset'>('login');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [loading, setLoading] = useState(false);

    const resetStateAndClose = () => {
        setView('login');
        setEmail('');
        setPassword('');
        setName('');
        setError('');
        setSuccess('');
        setLoading(false);
        onClose();
    };
    
    const switchView = (newView: 'login' | 'signup' | 'reset') => {
        setView(newView);
        setError('');
        setSuccess('');
        setPassword(''); // Clear password on view switch
    };

    const handleGoogleLogin = async () => {
        setLoading(true);
        setError('');
        try {
            await auth.signInWithPopup(googleProvider);
            resetStateAndClose();
        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleEmailAuth = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            if (view === 'signup') {
                if (!name) {
                    setError('Please enter your name.');
                    setLoading(false);
                    return;
                }
                const userCredential = await auth.createUserWithEmailAndPassword(email, password);
                if (userCredential.user) {
                  await userCredential.user.updateProfile({ displayName: name });
                }
            } else {
                await auth.signInWithEmailAndPassword(email, password);
            }
            resetStateAndClose();
        } catch (err: any) {
            switch(err.code) {
                case 'auth/invalid-credential':
                case 'auth/user-not-found':
                case 'auth/wrong-password':
                    setError('Invalid email or password. Please try again.');
                    break;
                case 'auth/email-already-in-use':
                    setError('This email is already registered. Please log in.');
                    break;
                case 'auth/weak-password':
                    setError('Password should be at least 6 characters.');
                    break;
                default:
                    setError('An error occurred. Please try again.');
                    console.error(err);
            }
        } finally {
            setLoading(false);
        }
    };
    
    const handlePasswordReset = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!email) {
            setError("Please enter your email address.");
            return;
        }
        setLoading(true);
        setError('');
        setSuccess('');
        try {
            await auth.sendPasswordResetEmail(email);
            setSuccess("A password reset link has been sent to your email.");
        } catch (err: any) {
            if (err.code === 'auth/user-not-found') {
                setError("No account found with this email address.");
            } else {
                setError("An error occurred. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={resetStateAndClose}>
            <div 
                className="bg-black/80 backdrop-blur-md rounded-2xl p-8 border border-sky-800/50 glow-border w-full max-w-sm"
                onClick={e => e.stopPropagation()}
            >
                {view === 'reset' ? (
                    <>
                        <h2 className="text-2xl font-bold text-white mb-2 text-center">Reset Password</h2>
                        <p className="text-gray-400 mb-6 text-center text-sm">Enter your email to receive a reset link.</p>
                        <form onSubmit={handlePasswordReset} className="space-y-4">
                            <input
                                type="email"
                                placeholder="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                                required
                            />
                            {error && <p className="text-red-400 text-xs text-center bg-red-500/10 p-2 rounded-md">{error}</p>}
                            {success && <p className="text-green-400 text-xs text-center bg-green-500/10 p-2 rounded-md">{success}</p>}
                            <button type="submit" disabled={loading} className="w-full bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-sky-600 transition-colors shadow-lg shadow-sky-500/30 disabled:opacity-50">
                                {loading ? 'Sending...' : 'Send Reset Link'}
                            </button>
                        </form>
                        <p className="text-center text-xs text-gray-400 mt-6">
                            Remembered your password?{' '}
                            <button onClick={() => switchView('login')} className="font-semibold text-sky-400 hover:text-sky-300">
                                Back to Login
                            </button>
                        </p>
                    </>
                ) : (
                    <>
                        <h2 className="text-2xl font-bold text-white mb-2 text-center">{view === 'signup' ? 'Create Account' : 'Welcome Back'}</h2>
                        <p className="text-gray-400 mb-6 text-center text-sm">{view === 'signup' ? 'Join to manage your portfolio.' : 'Log in to continue.'}</p>
                        
                        <form onSubmit={handleEmailAuth} className="space-y-4">
                            {view === 'signup' && (
                                <input
                                    type="text"
                                    placeholder="Your Name"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                                    required
                                />
                            )}
                            <input
                                type="email"
                                placeholder="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                                required
                            />
                            <input
                                type="password"
                                placeholder="Password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-gray-800/50 border border-sky-800/50 text-white px-3 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                                required
                            />

                            {view === 'login' && (
                                <div className="text-right text-xs -mt-2 mb-4">
                                    <button type="button" onClick={() => switchView('reset')} className="font-semibold text-sky-400 hover:text-sky-300">
                                        Forgot Password?
                                    </button>
                                </div>
                            )}

                            {error && <p className="text-red-400 text-xs text-center bg-red-500/10 p-2 rounded-md">{error}</p>}
                            
                            <button type="submit" disabled={loading} className="w-full bg-sky-500 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-sky-600 transition-all duration-300 shadow-lg shadow-sky-500/30 disabled:opacity-50 disabled:cursor-not-allowed">
                                {loading ? 'Processing...' : (view === 'signup' ? 'Sign Up' : 'Login')}
                            </button>
                        </form>

                        <div className="relative flex py-5 items-center">
                            <div className="flex-grow border-t border-gray-700"></div>
                            <span className="flex-shrink mx-4 text-gray-400 text-xs">OR CONTINUE WITH</span>
                            <div className="flex-grow border-t border-gray-700"></div>
                        </div>
                        
                        <button onClick={handleGoogleLogin} disabled={loading} className="w-full flex justify-center items-center gap-3 bg-gray-800/80 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-gray-700 transition-all duration-300 disabled:opacity-50">
                           <GoogleIcon />
                           Sign in with Google
                        </button>

                        <p className="text-center text-xs text-gray-400 mt-6">
                            {view === 'signup' ? 'Already have an account? ' : "Don't have an account? "}
                            <button onClick={() => switchView(view === 'signup' ? 'login' : 'signup')} className="font-semibold text-sky-400 hover:text-sky-300">
                                {view === 'signup' ? 'Log In' : 'Sign Up'}
                            </button>
                        </p>
                    </>
                )}
            </div>
        </div>
    );
};

export default LoginModal;
