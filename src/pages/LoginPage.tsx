import { useState } from 'react';
import { Heart, Users, ShieldCheck, Sparkles, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '@/store/AuthContext';
import type { ProfessionalRole } from '@/types';

const roles: ProfessionalRole[] = [
  'Special Needs Teacher',
  'Occupational Therapist',
  'Speech Therapist',
  'Physiotherapist',
  'Pediatrician',
  'Child Psychologist',
  'Music Therapist',
];

export function LoginPage({ onForgotPassword }: { onForgotPassword: () => void }) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'Special Needs Teacher' as ProfessionalRole,
    qualifications: '',
    specialty: '',
    experience: '',
    bio: '',
  });

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    const { error } = await signIn(loginEmail, loginPassword);
    if (error) setError(error);
    setLoading(false);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName || !form.email || !form.password) {
      setError('Please fill in your name, email, and password.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);
    const { error } = await signUp(form.email, form.password, {
      fullName: form.fullName,
      email: form.email,
      role: form.role,
      qualifications: form.qualifications,
      specialty: form.specialty.split(',').map((s) => s.trim()).filter(Boolean),
      experience: form.experience,
      bio: form.bio,
    });
    if (error) {
      setError(error);
    } else {
      setSuccess('Account created! You are now signed in.');
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left panel — branding */}
      <div className="lg:w-2/5 bg-gradient-to-br from-teal-600 via-teal-700 to-teal-800 text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-teal-500/20 rounded-full blur-3xl -translate-y-1/3 translate-x-1/3" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-400/10 rounded-full blur-2xl translate-y-1/3" />

        <div className="relative">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-11 h-11 bg-white/15 rounded-xl flex items-center justify-center backdrop-blur-sm">
              <Heart className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-xl leading-tight">Children's Collaborative</h1>
              <h1 className="font-display font-bold text-xl leading-tight">Care Portal</h1>
            </div>
          </div>

          <h2 className="font-display font-bold text-3xl lg:text-4xl leading-tight mb-4">
            Every child deserves a connected care team.
          </h2>
          {/* <p className="text-teal-100 text-base leading-relaxed mb-8 max-w-md">
            A secure space where teachers, therapists, and doctors collaborate to support children with developmental needs — with the child at the centre of everything.
          </p> */}

          <div className="space-y-4">
            {[
              { icon: Users, text: 'Connect specialists across disciplines' },
              { icon: ShieldCheck, text: 'Secure authentication & authorised access' },
              { icon: Sparkles, text: 'Child-centred progress tracking' },
            ].map(({ icon: Icon, text }) => (
              <div key={text} className="flex items-center gap-3 text-teal-50">
                <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-sm">{text}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="text-teal-200/60 text-xs relative mt-8">
          All data is stored securely. Access to child records requires authorisation.
        </p>
      </div>

      {/* Right panel — auth */}
      <div className="lg:w-3/5 flex-1 flex items-center justify-center p-6 lg:p-12 bg-sand-50">
        <div className="w-full max-w-md">
          <div className="flex gap-2 p-1 bg-white rounded-xl shadow-soft mb-6">
            <button
              onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mode === 'login' ? 'bg-teal-500 text-white shadow-sm' : 'text-sand-600 hover:text-teal-600'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => { setMode('register'); setError(''); setSuccess(''); }}
              className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mode === 'register' ? 'bg-teal-500 text-white shadow-sm' : 'text-sand-600 hover:text-teal-600'
              }`}
            >
              Create Account
            </button>
          </div>

          {mode === 'login' ? (
            <div className="bg-white rounded-2xl shadow-card p-6 animate-slide-up">
              <h3 className="font-display font-bold text-xl text-sand-900 mb-1">Welcome back</h3>
              <p className="text-sm text-sand-600 mb-6">Sign in with your email and password.</p>

              <form onSubmit={handleSignIn} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-sand-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    className={inputClass}
                    placeholder="you@example.com"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-sand-700 mb-1.5">Password</label>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className={inputClass}
                    placeholder="••••••••"
                    required
                  />
                </div>

                {error && (
                  <div className="bg-accent-50 border border-accent-200 rounded-xl p-3 text-sm text-accent-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 group"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Signing in...</>
                  ) : (
                    <>Sign In <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></>
                  )}
                </button>
              </form>

              <p className="text-center text-sm mt-3">
                <button
                  type="button"
                  onClick={onForgotPassword}
                  className="text-sand-500 hover:text-teal-700 transition-colors"
                >
                  Forgot your password?
                </button>
              </p>

              <p className="text-center text-sm text-sand-500 mt-6 pt-5 border-t border-sand-100">
                New to the portal?{' '}
                <button
                  onClick={() => { setMode('register'); setError(''); setSuccess(''); }}
                  className="text-teal-600 font-semibold hover:text-teal-700 transition-colors"
                >
                  Create an account
                </button>
              </p>
            </div>
          ) : (
            <form
              onSubmit={handleRegister}
              className="bg-white rounded-2xl shadow-card p-6 animate-slide-up max-h-[75vh] overflow-y-auto scrollbar-thin"
            >
              <h3 className="font-display font-bold text-xl text-sand-900 mb-1">Create your professional profile</h3>
              <p className="text-sm text-sand-600 mb-6">Other professionals will use this to find and collaborate with you.</p>

              {error && (
                <div className="bg-accent-50 border border-accent-200 rounded-xl p-3 mb-4 text-sm text-accent-700">
                  {error}
                </div>
              )}
              {success && (
                <div className="bg-teal-50 border border-teal-200 rounded-xl p-3 mb-4 text-sm text-teal-700">
                  {success}
                </div>
              )}

              <div className="space-y-4">
                <Field label="Full name" required>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className={inputClass}
                    placeholder="Dr. Jane Smith"
                  />
                </Field>
                <div className="grid grid-cols-2 gap-4">
                  <Field label="Email" required>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className={inputClass}
                      placeholder="jane@example.com"
                    />
                  </Field>
                  <Field label="Password" required>
                    <input
                      type="password"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className={inputClass}
                      placeholder="••••••••"
                    />
                  </Field>
                </div>
                <Field label="Occupation / professional role">
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value as ProfessionalRole })}
                    className={inputClass}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Qualifications & education">
                  <input
                    type="text"
                    value={form.qualifications}
                    onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
                    className={inputClass}
                    placeholder="M.Ed., B.A. Child Development"
                  />
                </Field>
                <Field label="Areas of speciality (comma-separated)">
                  <input
                    type="text"
                    value={form.specialty}
                    onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                    className={inputClass}
                    placeholder="Autism, Sensory Processing"
                  />
                </Field>
                <Field label="Professional experience">
                  <input
                    type="text"
                    value={form.experience}
                    onChange={(e) => setForm({ ...form, experience: e.target.value })}
                    className={inputClass}
                    placeholder="10 years in paediatric therapy"
                  />
                </Field>
                <Field label="Short biography">
                  <textarea
                    value={form.bio}
                    onChange={(e) => setForm({ ...form, bio: e.target.value })}
                    className={`${inputClass} resize-none`}
                    rows={3}
                    placeholder="Tell other professionals about your approach and passion..."
                  />
                </Field>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 mt-6 group"
              >
                {loading ? (
                  <><Loader2 className="w-4 h-4 animate-spin" /> Creating account...</>
                ) : (
                  <>Create Account & Enter <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" /></>
                )}
              </button>

              <p className="text-center text-sm text-sand-500 mt-5">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
                  className="text-teal-600 font-semibold hover:text-teal-700 transition-colors"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-sand-700 mb-1.5">
        {label}
        {required && <span className="text-accent-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}
