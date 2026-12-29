'use client';

/* UNIFIED SUPARMALL AUTHENTICATION (prototype)
   One identity, one login, every capability attached later:
   • No account-type choice at registration — customer capability is automatic.
   • Businesses and staff memberships attach to the same identity afterwards.
   • OTP (passwordless) authentication, demo code 1234.
   • After sign-in you land on the unified account home (/account) where you
     switch between personal, business and staff contexts without signing out. */

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Icon from './Icon';
import { useApp } from './AppProviders';
import { DEMO_ACCOUNTS } from '@/lib/demo-accounts';
import {
  registerIdentity, signInExisting, seedDemoIdentity, getIdentity,
} from '@/lib/identity';

const OTP = '1234';

export default function SignInView() {
  const { signIn, notify } = useApp();
  const router = useRouter();

  const [mode, setMode] = useState('signin'); // signin | create
  const [step, setStep] = useState(1);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [channel, setChannel] = useState('email'); // email | phone
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', country: 'Kenya' });

  useEffect(() => {
    if (getIdentity()) router.replace('/account'); // already signed in
  }, [router]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const finish = (identity, label) => {
    const legacy = {
      id: identity.id, role: 'buyer', name: identity.name, email: identity.email,
      initials: (identity.name || 'S').trim()[0].toUpperCase(), accent: 'green', terminal: 'Suparmall account',
      identityId: identity.id,
    };
    signIn(legacy);
    notify(label);
    router.push('/account');
  };

  /* ------------------------------- sign in ------------------------------- */
  const sendCode = (e) => {
    e.preventDefault();
    setError('');
    if (channel === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter the email on your Suparmall account.');
    if (channel === 'phone' && !/^(\+?254|0)[17]\d{8}$/.test(form.phone.replace(/\s/g, ''))) return setError('Enter a valid Kenyan number, e.g. 0712 345 678.');
    setOtpSent(true);
    notify('Verification code sent — demo code is 1234.');
  };

  const verify = (e) => {
    e.preventDefault();
    setError('');
    if (otp.trim() !== OTP) return setError('That code is not correct. The demo code is 1234.');
    const identity = signInExisting({ email: channel === 'email' ? form.email : '', phone: channel === 'phone' ? form.phone : '' });
    finish(identity, 'Signed in — welcome back.');
  };

  /* ------------------------------ registration --------------------------- */
  const createAccount = (e) => {
    e.preventDefault();
    setError('');
    if (step === 1) {
      if (!form.name.trim()) return setError('Enter your full name.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address — your verification code goes there.');
      if (!/^(\+?254|0)[17]\d{8}$/.test(form.phone.replace(/\s/g, ''))) return setError('Enter a valid Kenyan mobile number, e.g. 0712 345 678.');
      setStep(2);
      setOtpSent(true);
      notify('Verification code sent — demo code is 1234.');
      return;
    }
    if (step === 2) {
      if (otp.trim() !== OTP) return setError('Enter the 4-digit demo code: 1234.');
      setStep(3);
      return;
    }
    if (!terms || !privacy) return setError('Accept the Terms of Service and the Privacy Policy to create your account.');
    const identity = registerIdentity(form);
    finish(identity, 'Account created — one identity for buying, selling and working.');
  };

  const usePersona = (a) => {
    signIn(a);
    notify(`Signed in as ${a.name}`);
    router.push(a.href || `/dashboard/${a.role}`);
  };

  const loadUnifiedDemo = () => {
    const d = seedDemoIdentity();
    finish(d, 'Unified demo identity loaded — personal + business + staff in one account.');
  };

  return (
    <div className="auth-page">
      <div className="wrap page-pad">
        <div className="crumbs"><Link href="/">Home</Link><span>›</span><span>Sign in</span></div>

        <div className="auth-shell">
          {/* ------------------------------ brand side ------------------------------ */}
          <div>
            <div className="spread" style={{ marginBottom: 10 }}>
              <span className="brand-img" role="img" aria-label="SuparMall official logo" />
            </div>
            <h1 className="page-title">One account for everything you do on Suparmall.</h1>
            <p className="page-sub">
              Buy, book and review as a customer. Start a business and sell in any marketplace. Work for other
              businesses as staff. One identity, one login — switch context without ever signing out.
            </p>

            <div className="detail-grid" style={{ marginTop: 20 }}>
              <div className="card">
                <span className="status-pill done">Always included</span>
                <b style={{ display: 'block', margin: '8px 0 4px' }}>Personal customer</b>
                <p className="tiny muted">Orders, bookings, enquiries, payments, reviews and wishlist across all six marketplaces — from the moment you register.</p>
              </div>
              <div className="card">
                <span className="status-pill req">Add later</span>
                <b style={{ display: 'block', margin: '8px 0 4px' }}>Business ownership</b>
                <p className="tiny muted">Start one or more businesses from the same account. Each business activates only the marketplaces it is approved for.</p>
              </div>
              <div className="card">
                <span className="status-pill req">Add later</span>
                <b style={{ display: 'block', margin: '8px 0 4px' }}>Staff membership</b>
                <p className="tiny muted">Work for other businesses with scoped roles and permissions. One login covers every business you belong to.</p>
              </div>
            </div>

            <div className="notice green" style={{ marginTop: 16 }}>
              <Icon name="i-shield" />
              <span className="tiny"><b>No password to remember.</b> Suparmall signs you in with a one-time code sent to your email or phone. Verified once, trusted everywhere.</span>
            </div>
          </div>

          {/* ------------------------------ form side ------------------------------ */}
          <div>
            <div className="panel auth-card">
              <div className="row-wrap" style={{ justifyContent: 'center', gap: 8, marginBottom: 14 }}>
                <button className={`chip ${mode === 'signin' ? 'on' : ''}`} onClick={() => { setMode('signin'); setStep(1); setOtpSent(false); setError(''); }}>
                  Sign in
                </button>
                <button className={`chip ${mode === 'create' ? 'on' : ''}`} onClick={() => { setMode('create'); setStep(1); setOtpSent(false); setError(''); }}>
                  Create account
                </button>
                <Link className="chip" href="/bookings">Continue as guest</Link>
              </div>

              {mode === 'signin' ? (
                !otpSent ? (
                  <form onSubmit={sendCode}>
                    <h4 style={{ justifyContent: 'center' }}><Icon name="i-shield" /> Sign in to Suparmall</h4>
                    <p className="small muted" style={{ textAlign: 'center', marginBottom: 14 }}>One code, no password. Customers, business owners and staff all sign in here.</p>

                    <div className="choice-row" style={{ marginBottom: 12 }}>
                      <button type="button" className={`choice ${channel === 'email' ? 'on' : ''}`} onClick={() => setChannel('email')}>
                        <Icon name="i-msg" /> Email
                      </button>
                      <button type="button" className={`choice ${channel === 'phone' ? 'on' : ''}`} onClick={() => setChannel('phone')}>
                        <Icon name="i-phone" /> Phone
                      </button>
                    </div>
                    <div className="field">
                      <label>{channel === 'email' ? 'Email address' : 'Mobile number'}</label>
                      <input
                        type={channel === 'email' ? 'email' : 'tel'}
                        value={channel === 'email' ? form.email : form.phone}
                        onChange={channel === 'email' ? set('email') : set('phone')}
                        placeholder={channel === 'email' ? 'you@example.com' : '0712 345 678'}
                        autoComplete={channel === 'email' ? 'email' : 'tel'}
                      />
                    </div>
                    {error ? <div className="form-error" style={{ marginTop: 12 }}>{error}</div> : null}
                    <button className="btn btn-or" type="submit" style={{ width: '100%', marginTop: 14 }}>
                      <Icon name="i-bolt" /> Send my verification code
                    </button>
                    <p className="tiny muted" style={{ textAlign: 'center', marginTop: 10 }}>
                      Demo code <span className="code-inline">1234</span> · By continuing you accept our <Link href="/terms" target="_blank" className="linkish">Terms</Link> and <Link href="/privacy" target="_blank" className="linkish">Privacy Policy</Link>.
                    </p>
                  </form>
                ) : (
                  <form onSubmit={verify}>
                    <h4 style={{ justifyContent: 'center' }}><Icon name="i-shield" /> Enter your code</h4>
                    <p className="small muted" style={{ textAlign: 'center', marginBottom: 12 }}>
                      We sent a 4-digit code to <b>{channel === 'email' ? form.email : form.phone}</b>. It expires in 10 minutes.
                    </p>
                    <div className="otp-row">
                      <input inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="••••" aria-label="One-time code" autoFocus />
                    </div>
                    {error ? <div className="form-error">{error}</div> : null}
                    <button className="btn btn-or" type="submit" style={{ width: '100%', marginTop: 12 }}>Verify &amp; continue</button>
                    <button className="btn btn-white" type="button" style={{ width: '100%', marginTop: 8 }} onClick={() => { setOtpSent(false); setOtp(''); setError(''); }}>
                      Use a different {channel}
                    </button>
                    <p className="tiny muted" style={{ textAlign: 'center', marginTop: 10 }}>Didn’t get it? The demo code stays <span className="code-inline">1234</span>.</p>
                  </form>
                )
              ) : (
                <form onSubmit={createAccount}>
                  <div className="spread" style={{ marginBottom: 12 }}>
                    <h4 style={{ margin: 0 }}><Icon name="i-plus" /> Create your Suparmall identity</h4>
                    <span className="status-pill req">Step {step} of 3</span>
                  </div>
                  <p className="small muted" style={{ marginBottom: 12 }}>You are not choosing an account type — every capability attaches to this one identity later.</p>

                  {step === 1 && (
                    <div className="form-grid">
                      <div className="field full"><label>Full name</label><input value={form.name} onChange={set('name')} placeholder="As it appears on your ID" autoComplete="name" /></div>
                      <div className="field full"><label>Email</label><input type="email" value={form.email} onChange={set('email')} placeholder="you@example.com" autoComplete="email" /></div>
                      <div className="field full"><label>Kenyan mobile</label><input value={form.phone} onChange={set('phone')} placeholder="0712 345 678" inputMode="tel" autoComplete="tel" /></div>
                      <div className="field full"><label>Country</label><input value={form.country} onChange={set('country')} placeholder="Kenya" /></div>
                    </div>
                  )}

                  {step === 2 && (
                    <>
                      <p className="small muted">We sent a code to <b>{form.email}</b>. Demo code: <span className="code-inline">1234</span>.</p>
                      <div className="otp-row">
                        <input inputMode="numeric" maxLength={4} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} placeholder="••••" aria-label="One-time code" autoFocus />
                      </div>
                    </>
                  )}

                  {step === 3 && (
                    <>
                      <p className="small muted" style={{ marginBottom: 12 }}>Last step — accept the legal documents. The version, date and time are recorded against your identity.</p>
                      <label className="terms-check" style={{ marginBottom: 10 }}>
                        <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
                        <span>I accept the <Link href="/terms" target="_blank">Terms of Service</Link>, including escrow handling, cancellations and dispute rules.</span>
                      </label>
                      <label className="terms-check">
                        <input type="checkbox" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} />
                        <span>I have read the <Link href="/privacy" target="_blank">Privacy Policy</Link> and consent to data processing under the Kenya Data Protection Act, 2019.</span>
                      </label>
                    </>
                  )}

                  {error ? <div className="form-error" style={{ marginTop: 12 }}>{error}</div> : null}

                  <div className="row-wrap" style={{ marginTop: 14 }}>
                    {step > 1 && <button type="button" className="btn btn-white" onClick={() => { setStep(step - 1); setError(''); }}>Back</button>}
                    <button type="submit" className="btn btn-or" style={{ flex: 1 }}>
                      {step === 1 ? 'Send my code' : step === 2 ? 'Verify code' : 'Create my identity'}
                    </button>
                  </div>
                  <p className="tiny muted" style={{ textAlign: 'center', marginTop: 10 }}>
                    Already registered? <button type="button" className="linkish" onClick={() => { setMode('signin'); setOtpSent(false); setError(''); }}>Sign in instead</button>
                  </p>
                </form>
              )}
            </div>

            {/* prototype shortcuts */}
            <div className="panel" style={{ marginTop: 14 }}>
              <h4><Icon name="i-bolt" /> Prototype shortcuts</h4>
              <p className="tiny muted" style={{ marginBottom: 10 }}>Testing personas from the earlier build — one click signs you in. In production only OTP sign-in exists.</p>
              <div className="persona-grid">
                {DEMO_ACCOUNTS.map((a) => (
                  <button key={a.id} className="persona" onClick={() => usePersona(a)} style={{ cursor: 'pointer' }}>
                    <em>{a.terminal}</em>
                    <b>{a.name}</b>
                    <span>{a.email}</span>
                  </button>
                ))}
                <button className="persona" onClick={loadUnifiedDemo} style={{ cursor: 'pointer' }}>
                  <em>Unified demo identity</em>
                  <b>Amina Wanjiru · Kaunda Enterprises</b>
                  <span>Personal + business + staff in one account — best demo of context switching.</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
