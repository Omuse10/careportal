import { useState } from 'react';
import { Heart, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '@/store/AuthContext';

const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';

export function ResetPasswordPage() {
  const { completePasswordReset } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    const { error: resetError } = await completePasswordReset(newPassword);
    setLoading(false);
    if (resetError) setError(resetError);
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
            Choose a new password for your account.
          </h2>

          <div className="flex items-center gap-3 text-teal-50">
            <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center flex-shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <span className="text-sm">Pick something only you would know</span>
          </div>
        </div>

        <p className="text-teal-200/60 text-xs relative mt-8">
          All data is stored securely. Access to child records requires authorisation.
        </p>
      </div>

      {/* Right panel — set new password */}
      <div className="lg:w-3/5 flex-1 flex items-center justify-center p-6 lg:p-12 bg-sand-50">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-card p-6 animate-slide-up">
            <h3 className="font-display font-bold text-xl text-sand-900 mb-1">Set a new password</h3>
            <p className="text-sm text-sand-600 mb-6">
              Your reset link was verified. Choose a new password below.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-sand-700 mb-1.5">New password</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className={inputClass}
                  placeholder="At least 6 characters"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-sand-700 mb-1.5">Confirm new password</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={inputClass}
                  placeholder="Repeat the new password"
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
                  <><Loader2 className="w-4 h-4 animate-spin" /> Updating password...</>
                ) : (
                  'Save new password'
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
