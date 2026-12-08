import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { ArrowUpRight, CalendarDays, Clock3, Video } from 'lucide-react';
import { useAuth } from '../AuthContext';
import { api } from '../api';

export default function LoginPage() {
  const { role, token, login } = useAuth();
  const [register, setRegister] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (token) return <Navigate to={role === 'doctor' ? '/doctor' : '/my-appointments'} replace />;

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setError('');
    setBusy(true);
    try {
      if (register) await api('/auth/register', { method: 'POST', body });
      login(await api('/auth/login', { method: 'POST', body: { email: body.email, password: body.password } }));
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  return <main className="shell login-layout">
    <section className="cover"><CalendarDays size={31} aria-hidden="true" /><h1>Care that<br />fits your <em>day.</em></h1>
      <p>Book a clinic or video visit and keep every appointment in one place.</p>
      <div className="cover-footer"><span><Clock3 size={18} /> Morning appointments</span><span><Video size={18} /> Video visits</span></div>
    </section>
    <section className="signin"><h2>{register ? 'Create your account' : 'Welcome back'}</h2><p>{register ? 'Set up your patient account to book a visit.' : 'Sign in to your MediSlot account.'}</p>
      <form className="field-stack" onSubmit={submit}>
        {register && <><label>Full name<input name="name" autoComplete="name" required /></label><label>Mobile number<input name="phone" autoComplete="tel" inputMode="numeric" pattern="[0-9]{10}" title="Enter 10 digits" required /></label></>}
        <label>Email address<input name="email" type="email" autoComplete="email" placeholder="you@example.com" required /></label>
        <label>Password<input name="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} required /></label>
        {error && <p className="message error" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Please wait…' : register ? 'Create account' : 'Sign in'}<ArrowUpRight size={18} /></button>
      </form>
      <button className="quiet switch" disabled={busy} onClick={() => { setRegister(!register); setError(''); }}>{register ? 'Back to sign in' : 'New patient? Create an account'}</button>
    </section>
  </main>;
}
