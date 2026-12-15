import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Loader2, Mail, User } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useEmployer } from '../context/EmployerContext';
import {
  ApiError,
  consumeKingsChatState,
  kingsChatCompleteApi,
  kingsChatLoginApi,
  startKingsChatLogin
} from '../services/api';
import './KingsChatCallback.css';

export const KingsChatCallback: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { completeExternalCandidateSession } = useAuth();
  const { completeExternalEmployerSession } = useEmployer();

  const processedRef = useRef(false);

  const [status, setStatus] = useState<'verifying' | 'needs_email' | 'error'>('verifying');
  const [role, setRole] = useState<'candidate' | 'employer'>('candidate');
  const [returnTo, setReturnTo] = useState<string>('/profile');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [redirectHintPath, setRedirectHintPath] = useState<string | null>(null);
  const [setupToken, setSetupToken] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);

  useEffect(() => {
    if (processedRef.current) return;
    processedRef.current = true;

    const navState = (location.state || null) as {
      setupToken?: string;
      name?: string;
      phone?: string;
      role?: 'candidate' | 'employer';
      returnTo?: string;
    } | null;

    if (navState?.setupToken) {
      const stateRole = navState.role === 'employer' ? 'employer' : 'candidate';
      setRole(stateRole);
      setReturnTo(navState.returnTo || (stateRole === 'employer' ? '/employer' : '/profile'));
      setSetupToken(navState.setupToken);
      setFullName(navState.name || '');
      setPhone(navState.phone || '');
      setStatus('needs_email');
      return;
    }

    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
    const queryParams = new URLSearchParams(location.search);

    const code = (hashParams.get('code') || queryParams.get('code') || '').trim();
    const accessToken = (
      hashParams.get('token') || queryParams.get('token') ||
      hashParams.get('accessToken') || queryParams.get('accessToken') || ''
    ).trim();
    const returnedOrigin = hashParams.get('origin') || queryParams.get('origin');
    const oauthError = hashParams.get('error') || queryParams.get('error');

    // Immediately scrub single-use credentials from URL bar / history
    window.history.replaceState(null, '', '/kingschat/callback');

    const { valid, state } = consumeKingsChatState(returnedOrigin);
    const resolvedRole = state?.role || 'candidate';
    const resolvedReturn = state?.returnTo || (resolvedRole === 'employer' ? '/employer' : '/profile');
    setRole(resolvedRole);
    setReturnTo(resolvedReturn);

    if (oauthError) {
      setStatus('error');
      setErrorMsg('KingsChat sign-in was cancelled or denied.');
      return;
    }

    if (!code && !accessToken) {
      setStatus('error');
      setErrorMsg('No authorization credential was returned from KingsChat. Please try signing in again.');
      return;
    }

    if (!valid) {
      setStatus('error');
      setErrorMsg('For your security, this KingsChat login session could not be verified or has expired. Please start sign-in from the website again.');
      return;
    }

    (async () => {
      try {
        const res = await kingsChatLoginApi(
          code ? { code, role: resolvedRole } : { accessToken, role: resolvedRole }
        );
        if (res?.needsEmail && res?.setupToken) {
          setSetupToken(res.setupToken);
          setFullName(res.name || res.username || '');
          setPhone(res.phone || '');
          setStatus('needs_email');
          return;
        }

        if (resolvedRole === 'employer' && res?.token) {
          const empRes = await completeExternalEmployerSession(res.token);
          if (empRes.success) {
            navigate('/employer', { replace: true });
            return;
          }
          setStatus('error');
          setErrorMsg(empRes.message || 'Could not sign in to the Employer Portal.');
          return;
        }

        if (res?.token && res?.user) {
          const candRes = await completeExternalCandidateSession(res.token, res.user);
          if (candRes.success) {
            navigate(resolvedReturn, { replace: true });
            return;
          }
          setStatus('error');
          setErrorMsg(candRes.message || 'Could not complete your candidate session.');
          return;
        }

        setStatus('error');
        setErrorMsg('Unexpected response from authentication server.');
      } catch (err: any) {
        setStatus('error');
        if (err instanceof ApiError && err.data?.redirectPath) {
          setRedirectHintPath(err.data.redirectPath);
        }
        setErrorMsg(err?.message || 'Unable to verify your KingsChat sign-in. Please try again.');
      }
    })();
  }, [location.hash, location.search, completeExternalCandidateSession, completeExternalEmployerSession, navigate]);

  const handleCompleteProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!fullName.trim()) {
      setErrorMsg('Please enter your full name.');
      return;
    }

    setIsCompleting(true);
    try {
      const res = await kingsChatCompleteApi({
        setupToken,
        email: cleanEmail,
        fullName: fullName.trim(),
        phone: phone.trim() || undefined
      });
      if (res?.token && res?.user) {
        const candRes = await completeExternalCandidateSession(res.token, res.user);
        if (candRes.success) {
          navigate(returnTo || '/profile', { replace: true });
          return;
        }
      }
      setErrorMsg('Could not finish creating your profile. Please try again.');
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not complete registration.');
    } finally {
      setIsCompleting(false);
    }
  };

  return (
    <div className="kc-callback-page">
      <div className="kc-callback-card">
        <div className="kc-callback-brand">
          <BrandLogo variant="dark" />
        </div>

        {status === 'verifying' && (
          <div className="kc-callback-state">
            <Loader2 size={36} className="kc-spinner" />
            <h1>Signing you in with KingsChat…</h1>
            <p>Verifying your KingsChat credentials and opening your LICHT Recruitment account.</p>
          </div>
        )}

        {status === 'needs_email' && (
          <div className="kc-callback-form-wrap">
            <h1>Finish Your LICHT Profile</h1>
            <p>
              Your KingsChat account does not include an email address. Enter your details below to finish signing in.
            </p>

            {errorMsg && (
              <div className="kc-error-box" role="alert">
                <AlertCircle size={18} />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleCompleteProfile} className="kc-form" noValidate>
              <div className="form-field">
                <label htmlFor="kc-fullname" className="field-label">Full Name *</label>
                <div className="input-with-icon">
                  <User size={18} className="field-icon" />
                  <input
                    id="kc-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Sarah Jenkins"
                    className="auth-input"
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="kc-email" className="field-label">Email Address *</label>
                <div className="input-with-icon">
                  <Mail size={18} className="field-icon" />
                  <input
                    id="kc-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.co.uk"
                    className="auth-input"
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-pill-green kc-submit-btn" disabled={isCompleting}>
                {isCompleting ? 'Completing sign-in…' : 'Continue to LICHT Profile'} <ArrowRight size={17} />
              </button>
            </form>
          </div>
        )}

        {status === 'error' && (
          <div className="kc-callback-state">
            <div className="kc-error-icon">
              <AlertCircle size={32} />
            </div>
            <h1>Could not complete KingsChat sign-in</h1>
            <p>{errorMsg}</p>

            <div className="kc-callback-actions">
              <button
                type="button"
                className="btn-pill-green"
                onClick={() => startKingsChatLogin(role, returnTo)}
              >
                Try KingsChat Again ↗
              </button>
              {redirectHintPath ? (
                <Link to={redirectHintPath} className="btn-pill-outline">
                  Register Facility ↗
                </Link>
              ) : (
                <Link to={role === 'employer' ? '/employer/login' : '/login'} className="btn-pill-outline">
                  Return to Sign In
                </Link>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
export default KingsChatCallback;
