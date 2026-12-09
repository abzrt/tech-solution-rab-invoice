import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import { AlertCircle, CheckCircle2, KeyRound, Lock, Mail, UserPlus } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { installFirebaseWebApi, isElectronRuntime } from '../lib/webApi';
import { OFFICIAL_TECH_SOLUTION_LOGO } from '../assets/officialLogo';

interface AuthGateProps {
  children: (props: { userEmail?: string | null; onLogout?: () => void }) => React.ReactNode;
}

function mapFirebaseAuthError(code?: string): string {
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Email atau password tidak sesuai.';
    case 'auth/invalid-email':
      return 'Format alamat email tidak valid.';
    case 'auth/email-already-in-use':
      return 'Email ini sudah terdaftar. Silakan masuk.';
    case 'auth/weak-password':
      return 'Password terlalu lemah (minimal 6 karakter).';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan login. Silakan coba beberapa saat lagi.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan Anda.';
    default:
      return 'Terjadi kesalahan autentikasi. Silakan coba lagi.';
  }
}

export default function AuthGate({ children }: AuthGateProps) {
  const electronMode = isElectronRuntime();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(!electronMode);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (electronMode || !auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, (currentUser) => {
      if (currentUser) {
        installFirebaseWebApi(currentUser.uid);
      }
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsub();
  }, [electronMode]);

  if (electronMode) {
    return <>{children({})}</>;
  }

  if (!isFirebaseConfigured || !auth) {
    return (
      <div className="min-h-screen ambient-canvas flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl border border-[#E5E7EB] shadow-sm p-7 space-y-4">
          <div className="flex items-center gap-3">
            <img
              src={OFFICIAL_TECH_SOLUTION_LOGO}
              alt="TECH SOLUTION"
              className="w-11 h-11 object-contain"
            />
            <div>
              <h1 className="text-base font-bold text-[#141517]">TECH SOLUTION</h1>
              <p className="text-xs text-[#6E7480]">Konfigurasi Firebase Diperlukan</p>
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            Environment variables Firebase (<code className="font-mono">VITE_FIREBASE_*</code>)
            belum diatur. Pastikan variabel konfigurasi Firebase telah diisi di{' '}
            <code className="font-mono">.env</code> atau Vercel Project Settings.
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen ambient-canvas flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <img
            src={OFFICIAL_TECH_SOLUTION_LOGO}
            alt="TECH SOLUTION"
            className="w-14 h-14 object-contain animate-pulse"
          />
          <p className="text-xs font-medium text-[#6E7480]">Memuat aplikasi...</p>
        </div>
      </div>
    );
  }

  if (user) {
    const handleLogout = () => {
      if (auth) {
        void signOut(auth);
      }
    };
    return <>{children({ userEmail: user.email, onLogout: handleLogout })}</>;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      const cleanEmail = email.trim();
      if (mode === 'login') {
        await signInWithEmailAndPassword(auth, cleanEmail, password);
      } else {
        await createUserWithEmailAndPassword(auth, cleanEmail, password);
      }
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapFirebaseAuthError(code));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async () => {
    if (!auth) return;
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError('Masukkan alamat email terlebih dahulu untuk reset password.');
      return;
    }
    setError(null);
    setInfo(null);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      setInfo('Link reset password telah dikirim ke email Anda.');
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      setError(mapFirebaseAuthError(code));
    }
  };

  return (
    <div className="min-h-screen ambient-canvas flex items-center justify-center p-6">
      <div className="w-full max-w-[420px] bg-white rounded-3xl border border-[#E5E7EB] shadow-sm p-8">
        {/* Brand Header */}
        <div className="flex items-center gap-3 mb-6">
          <img
            src={OFFICIAL_TECH_SOLUTION_LOGO}
            alt="TECH SOLUTION"
            className="w-12 h-12 object-contain shrink-0"
          />
          <div className="leading-tight">
            <h1 className="text-lg font-bold tracking-tight text-[#141517]">TECH SOLUTION</h1>
            <p className="text-xs text-[#6E7480] font-medium">RAB &amp; Invoice Suite — Web Cloud</p>
          </div>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-[#F3F4F6] mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
              setInfo(null);
            }}
            className={`h-9 rounded-full text-xs font-semibold transition-all ${
              mode === 'login'
                ? 'bg-[#232528] text-[#DDF730] shadow-sm'
                : 'text-[#6E7480] hover:text-[#141517]'
            }`}
          >
            Masuk
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
              setInfo(null);
            }}
            className={`h-9 rounded-full text-xs font-semibold transition-all ${
              mode === 'register'
                ? 'bg-[#232528] text-[#DDF730] shadow-sm'
                : 'text-[#6E7480] hover:text-[#141517]'
            }`}
          >
            Daftar Akun Baru
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#374151]">Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@techsolution.co.id"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] text-sm text-[#141517] focus:bg-white focus:border-[#232528] focus:outline-none transition-colors"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#374151]">Password</label>
              {mode === 'login' && (
                <button
                  type="button"
                  onClick={handleResetPassword}
                  className="text-[11px] font-medium text-[#4B5563] hover:text-[#141517] underline"
                >
                  Lupa password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] text-sm text-[#141517] focus:bg-white focus:border-[#232528] focus:outline-none transition-colors"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-full bg-[#232528] hover:bg-[#141517] text-[#DDF730] font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-50 shadow-sm"
          >
            {mode === 'login' ? (
              <>
                <KeyRound className="w-4 h-4" />
                {submitting ? 'Memproses...' : 'Masuk ke Workspace'}
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" />
                {submitting ? 'Mendaftar...' : 'Buat Akun & Masuk'}
              </>
            )}
          </button>
        </form>

        <p className="mt-5 text-center text-[11px] text-[#6E7480]">
          Data RAB, Invoice, dan Klien tersimpan aman di Firebase Cloud Firestore milik akun Anda.
        </p>
      </div>
    </div>
  );
}
