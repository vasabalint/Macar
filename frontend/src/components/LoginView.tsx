import React, { useState } from 'react';
import { KeyRound, UtensilsCrossed } from 'lucide-react';
import { store } from '../services/store';

export function LoginView() {
  const [email, setEmail] = useState('bilal@macar.az');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await store.loginWithCredentials(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#11100E] text-[#FBF9F5] grid place-items-center p-6">
      <form onSubmit={submit} className="glass-panel w-full max-w-md rounded-2xl p-8 space-y-5">
        <UtensilsCrossed className="w-10 h-10 text-[#D97043]" />
        <h1 className="text-3xl font-serif">Welcome to Macar</h1>
        <p className="text-sm text-[#C5BCB1]">Sign in to manage restaurant operations.</p>
        <label className="block text-sm">Email
          <input aria-label="Email" type="email" autoComplete="username" required value={email} onChange={e => setEmail(e.target.value)} className="glass-input block w-full rounded-xl px-3 py-3 mt-2" />
        </label>
        <label className="block text-sm">Password
          <input aria-label="Password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} className="glass-input block w-full rounded-xl px-3 py-3 mt-2" />
        </label>
        {error && <p role="alert" className="text-sm text-[#E0796B]">{error}</p>}
        <button disabled={busy} className="w-full bg-[#D97043] hover:bg-[#C25E34] disabled:opacity-60 rounded-xl py-3 flex items-center justify-center gap-2">
          <KeyRound className="w-4 h-4" />{busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="text-xs text-[#8C847A]">Use a demo account from the project README. Your role determines which actions you can perform.</p>
      </form>
    </main>
  );
}
