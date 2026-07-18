import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { LogIn, UserPlus, ShieldAlert } from 'lucide-react';

const AuthPanel = () => {
  const { login, register, authError, currentUser, logout } = useApp();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'fan' });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const fieldLabelId = mode === 'login' ? 'auth-panel-login-title' : 'auth-panel-register-title';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');

    let success = false;
    if (mode === 'login') {
      success = await login(form.email, form.password);
    } else {
      success = await register(form);
    }

    if (success) {
      setMessage(mode === 'login' ? 'Signed in successfully.' : 'Account created successfully.');
      setForm({ name: '', email: '', password: '', role: 'fan' });
    }

    setSubmitting(false);
  };

  if (currentUser) {
    return (
      <div className="glass-panel rounded-2xl p-6 border border-slate-800 flex flex-col gap-3" aria-live="polite">
        <h3 className="text-lg font-bold">Authenticated Session</h3>
        <p className="text-xs text-slate-400">Signed in as {currentUser.name || currentUser.email}</p>
        <p className="text-xs text-slate-400">Role: {currentUser.role}</p>
        <button
          type="button"
          onClick={logout}
          aria-label="Log out of the current session"
          className="mt-2 w-full py-2 rounded-lg bg-slate-800 text-slate-100 text-xs font-bold"
        >
          Log out
        </button>
      </div>
    );
  }

  return (
    <div className="glass-panel rounded-2xl p-6 border border-slate-800">
      <div className="flex gap-2 mb-4" role="tablist" aria-label="Authentication mode selector">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'login'}
          aria-controls="auth-panel-form"
          onClick={() => setMode('login')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold ${mode === 'login' ? 'bg-[#00F2FE] text-slate-950' : 'bg-slate-900 text-slate-300'}`}
        >
          <span className="inline-flex items-center gap-1"><LogIn size={14} /> Login</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'register'}
          aria-controls="auth-panel-form"
          onClick={() => setMode('register')}
          className={`flex-1 py-2 rounded-lg text-xs font-bold ${mode === 'register' ? 'bg-[#00F2FE] text-slate-950' : 'bg-slate-900 text-slate-300'}`}
        >
          <span className="inline-flex items-center gap-1"><UserPlus size={14} /> Register</span>
        </button>
      </div>

      <form id="auth-panel-form" onSubmit={handleSubmit} className="space-y-3" aria-labelledby={fieldLabelId}>
        {mode === 'register' && (
          <label className="block text-[10px] font-semibold text-slate-300">
            <span className="mb-1 block">Full name</span>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Full name"
              autoComplete="name"
              aria-label="Full name"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 outline-none"
              required
            />
          </label>
        )}

        <label className="block text-[10px] font-semibold text-slate-300">
          <span className="mb-1 block">Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="Email"
            autoComplete="email"
            aria-label="Email"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 outline-none"
            required
          />
        </label>

        <label className="block text-[10px] font-semibold text-slate-300">
          <span className="mb-1 block">Password</span>
          <input
            type="password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="Password"
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            aria-label="Password"
            minLength="8"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 outline-none"
            required
          />
        </label>

        {mode === 'register' && (
          <label className="block text-[10px] font-semibold text-slate-300">
            <span className="mb-1 block">Role</span>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              aria-label="Choose account role"
              className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-xs text-slate-100 outline-none"
            >
              <option value="fan">Fan</option>
              <option value="organizer">Organizer</option>
            </select>
          </label>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#00F2FE] to-[#00C6FF] text-slate-950 font-bold text-xs"
        >
          {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
        </button>

        {authError && (
          <div className="text-[10px] text-red-400 flex items-center gap-1" role="alert" aria-live="assertive">
            <ShieldAlert size={12} /> {authError}
          </div>
        )}

        {message && (
          <div className="text-[10px] text-emerald-400" role="status" aria-live="polite">{message}</div>
        )}
      </form>
    </div>
  );
};

export default AuthPanel;
