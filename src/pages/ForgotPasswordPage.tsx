import { useState } from 'react';
import { Heart, KeyRound, Loader2, ArrowLeft, MailCheck } from 'lucide-react';
import { useAuth } from '@/store/AuthContext';

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';

export function ForgotPasswordPage({ onBackToSignIn }: { onBackToSignIn: () => void }) {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) {
      setError('Please enter the email address on your account.');
      return;
    }
    setError('');
    setLoading(true);
    const { error: resetError } = await resetPassword(email.trim());
    setLoading(false);
    if (resetError) {
      setError(resetError);
      return;
    }
    setSentTo(email.trim());
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Left panel — branding, matches the sign-in screen */}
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
            Let's get you back into your account.
          </h2>

          <div className="space-y-4">
            {[
              { icon: KeyRound, text: 'Reset link sent straight to your inbox' },
              { icon: MailCheck, text: 'Choose a new password in one quick step' },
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

      {/* Right panel — request reset */}
      <div className="lg:w-3/5 flex-1 flex items-center justify-center p-6 lg:p-12 bg-sand-50">
        <div className="w-full max-w-md">
          {sentTo ? (
            <div className="bg-white rounded-2xl shadow-card p-8 animate-slide-up text-center">
              <div className="w-14 h-14 bg-teal-50 rounded-2xl flex items-center justify-center mx-auto mb-5">
                <MailCheck className="w-7 h-7 text-teal-600" />
              </div>
              <h3 className="font-display font-bold text-xl text-sand-900 mb-2">Check your email</h3>
              <p className="text-sm text-sand-600 leading-relaxed mb-6">
                We sent a password reset link to <span className="font-semibold text-sand-900">{sentTo}</span>.
                Open it on this device and follow the steps to choose a new password.
              </p>
              <p className="text-xs text-sand-500 mb-6">
                Didn't receive it? Check your spam folder, or wait a minute and try again.
              </p>
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => { setSentTo(null); setEmail(''); }}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-semibold py-3 rounded-xl transition-all"
                >
                  Resend to a different email
                </button>
                <button
                  onClick={onBackToSignIn}
                  className="w-full text-sand-600 hover:text-teal-700 font-semibold py-2.5 rounded-xl text-sm transition-colors"
                >
                  Back to sign in
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl shadow-card p-6 animate-slide-up">
              <button
                onClick={onBackToSignIn}
                className="flex items-center gap-1.5 text-sm text-sand-500 hover:text-teal-700 font-medium mb-5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Back to sign in
              </button>

              <div className="w-12 h-12 bg-teal-50 rounded-xl flex items-center justify-center mb-4">
                <KeyRound className="w-6 h-6 text-teal-600" />
              </div>
              <h3 className="font-display font-bold text-xl text-sand-900 mb-1">Forgot your password?</h3>
              <p className="text-sm text-sand-600 mb-6">
                Enter the email address on your account and we'll send you a link to set a new password.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-sand-700 mb-1.5">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputClass}
                    placeholder="you@example.com"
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
                  className="w-full bg-teal-600 hover:bg-teal-700 disabled:bg-teal-400 text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Sending reset link...</>
                  ) : (
                    'Send reset link'
                  )}
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
