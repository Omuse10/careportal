import { useState } from 'react';
import { Settings, Mail, Lock, User, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@/store/AuthContext';
import { Avatar } from '@/components/Avatar';

export function AccountSettings() {
  const { profile, updateEmail, updatePassword, updateProfileName } = useAuth();
  const [name, setName] = useState(profile?.fullName ?? '');
  const [email, setEmail] = useState(profile?.email ?? '');
  const [emailPassword, setEmailPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [savingName, setSavingName] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const [nameMsg, setNameMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [emailMsg, setEmailMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [pwMsg, setPwMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!profile) return null;

  const handleSaveName = async () => {
    if (!name.trim()) return;
    setSavingName(true);
    setNameMsg(null);
    const result = await updateProfileName(name.trim());
    setSavingName(false);
    if (result.error) {
      setNameMsg({ type: 'error', text: result.error });
    } else {
      setNameMsg({ type: 'success', text: 'Display name updated successfully.' });
    }
  };

  const handleSaveEmail = async () => {
    if (!email.trim() || !emailPassword) return;
    setSavingEmail(true);
    setEmailMsg(null);
    const result = await updateEmail(email.trim(), emailPassword);
    setSavingEmail(false);
    if (result.error) {
      setEmailMsg({ type: 'error', text: result.error });
    } else {
      setEmailMsg({ type: 'success', text: 'Email updated successfully. Use your new email to sign in next time.' });
      setEmailPassword('');
    }
  };

  const handleSavePassword = async () => {
    if (!currentPassword) {
      setPwMsg({ type: 'error', text: 'Please enter your current password.' });
      return;
    }
    if (newPassword.length < 6) {
      setPwMsg({ type: 'error', text: 'Password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setSavingPassword(true);
    setPwMsg(null);
    const result = await updatePassword(currentPassword, newPassword);
    setSavingPassword(false);
    if (result.error) {
      setPwMsg({ type: 'error', text: result.error });
    } else {
      setPwMsg({ type: 'success', text: 'Password updated successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-2xl">
      <div>
        <h1 className="font-display font-bold text-2xl text-sand-900 mb-1">Account Settings</h1>
        <p className="text-sm text-sand-500">Update your login email, password, and display name.</p>
      </div>

      {/* Profile preview */}
      <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5">
        <div className="flex items-center gap-4">
          <Avatar professional={profile} size="xl" />
          <div>
            <p className="font-display font-bold text-lg text-sand-900">{profile.fullName}</p>
            <p className="text-sm text-teal-600 font-medium">{profile.role}</p>
            <p className="text-xs text-sand-500 mt-0.5">{profile.email}</p>
          </div>
        </div>
      </div>

      {/* Display name */}
      <SettingsCard icon={User} title="Display Name" description="The name shown across the portal to other professionals.">
        <div className="flex gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => { setName(e.target.value); setNameMsg(null); }}
            className={inputClass}
            placeholder="Your full name"
          />
          <button
            onClick={handleSaveName}
            disabled={!name.trim() || name.trim() === profile.fullName || savingName}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            {savingName ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Save
          </button>
        </div>
        {nameMsg && <StatusMessage msg={nameMsg} />}
      </SettingsCard>

      {/* Email */}
      <SettingsCard icon={Mail} title="Login Email" description="The email address you use to sign in. After changing this, use the new email to log in.">
        <div className="flex gap-2">
          <input
            type="email"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setEmailMsg(null); }}
            className={inputClass}
            placeholder="your.email@example.com"
          />
          <button
            onClick={handleSaveEmail}
            disabled={!email.trim() || email.trim() === profile.email || !emailPassword || savingEmail}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 whitespace-nowrap"
          >
            {savingEmail ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
            Save
          </button>
        </div>
        <input
          type="password"
          value={emailPassword}
          onChange={(e) => { setEmailPassword(e.target.value); setEmailMsg(null); }}
          className={`${inputClass} mt-3 w-full`}
          placeholder="Current password (required to change email)"
          autoComplete="current-password"
        />
        {emailMsg && <StatusMessage msg={emailMsg} />}
      </SettingsCard>

      {/* Password */}
      <SettingsCard icon={Lock} title="Password" description="Set a new password for your account. Must be at least 6 characters.">
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-sand-500 mb-1.5">Current Password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => { setCurrentPassword(e.target.value); setPwMsg(null); }}
              className={inputClass}
              placeholder="Enter current password"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-sand-500 mb-1.5">New Password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => { setNewPassword(e.target.value); setPwMsg(null); }}
              className={inputClass}
              placeholder="Enter new password"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-sand-500 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => { setConfirmPassword(e.target.value); setPwMsg(null); }}
              className={inputClass}
              placeholder="Re-enter new password"
            />
          </div>
          <button
            onClick={handleSavePassword}
            disabled={!currentPassword || !newPassword || !confirmPassword || savingPassword}
            className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 disabled:bg-sand-300 text-white text-sm font-semibold rounded-xl transition-colors flex items-center gap-2"
          >
            {savingPassword ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
            Update Password
          </button>
        </div>
        {pwMsg && <StatusMessage msg={pwMsg} />}
      </SettingsCard>
    </div>
  );
}

function SettingsCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof Settings;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-2xl shadow-card border border-sand-200/50 p-5">
      <div className="flex items-center gap-2.5 mb-1">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-teal-50">
          <Icon className="w-4 h-4 text-teal-600" />
        </div>
        <h3 className="font-display font-bold text-sm text-sand-900">{title}</h3>
      </div>
      <p className="text-xs text-sand-500 mb-4 leading-relaxed">{description}</p>
      {children}
    </div>
  );
}

function StatusMessage({ msg }: { msg: { type: 'success' | 'error'; text: string } }) {
  return (
    <div
      className={`mt-3 flex items-start gap-2 px-3 py-2.5 rounded-lg text-sm ${
        msg.type === 'success'
          ? 'bg-teal-50 border border-teal-200 text-teal-700'
          : 'bg-rose-50 border border-rose-200 text-rose-600'
      }`}
    >
      {msg.type === 'success' ? (
        <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
      ) : (
        <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
      )}
      <span>{msg.text}</span>
    </div>
  );
}

const inputClass =
  'flex-1 px-4 py-2.5 rounded-xl border border-sand-300 bg-sand-50 text-sand-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-400 focus:border-teal-400 transition-all placeholder:text-sand-400';
