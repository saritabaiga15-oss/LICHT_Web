import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, MessageCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useEmployer } from '../../context/EmployerContext';
import {
  ApiError,
  fetchKingsChatSdkSession,
  kingsChatLoginApi,
  startKingsChatLogin
} from '../../services/api';
import './KingsChatButton.css';

interface KingsChatButtonProps {
  role: 'candidate' | 'employer';
  returnTo?: string;
  label?: string;
}

export const KingsChatButton: React.FC<KingsChatButtonProps> = ({
  role,
  returnTo,
  label = 'Continue with KingsChat'
}) => {
  const navigate = useNavigate();
  const { completeExternalCandidateSession } = useAuth();
  const { completeExternalEmployerSession } = useEmployer();

  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [redirectHintPath, setRedirectHintPath] = useState<string | null>(null);

  const resolvedReturn = returnTo || (role === 'employer' ? '/employer' : '/profile');

  const handleKingsChatClick = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setRedirectHintPath(null);

    try {
      const sdkSession = await fetchKingsChatSdkSession();
      const res = await kingsChatLoginApi({
        accessToken: sdkSession.accessToken,
        token: sdkSession.accessToken,
        email: sdkSession.email,
        firstName: sdkSession.firstName,
        lastName: sdkSession.lastName,
        username: sdkSession.username,
        phone: sdkSession.phone,
        role
      });

      if (res?.needsEmail && res?.setupToken) {
        navigate('/kingschat/callback', {
          replace: true,
          state: {
            setupToken: res.setupToken,
            name: res.name || res.username || '',
            phone: res.phone || '',
            role,
            returnTo: resolvedReturn
          }
        });
        return;
      }

      if (role === 'employer' && res?.token) {
        const empRes = await completeExternalEmployerSession(res.token);
        if (empRes.success) {
          navigate('/employer', { replace: true });
          return;
        }
        setErrorMsg(empRes.message || 'Could not sign in to the Employer Portal.');
        return;
      }

      if (res?.token && res?.user) {
        const candRes = await completeExternalCandidateSession(res.token, res.user);
        if (candRes.success) {
          navigate(resolvedReturn, { replace: true });
          return;
        }
        setErrorMsg(candRes.message || 'Could not complete your candidate session.');
        return;
      }

      setErrorMsg('Unexpected response from authentication server.');
    } catch (err: any) {
      if (err instanceof ApiError && err.data?.redirectPath) {
        setRedirectHintPath(err.data.redirectPath);
      }
      const rawMessage = err?.message || '';
      if (typeof rawMessage === 'string' && rawMessage.toLowerCase().includes('popup')) {
        setErrorMsg('Popup was blocked by your browser. Allow popups or use the redirect option below.');
      } else {
        setErrorMsg(rawMessage || 'KingsChat sign-in was cancelled or could not be completed.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="kc-oauth-wrap">
      <button
        type="button"
        className="kc-oauth-btn"
        onClick={handleKingsChatClick}
        disabled={isLoading}
      >
        <span className="kc-oauth-icon" aria-hidden="true">
          {isLoading ? <Loader2 size={16} className="kc-btn-spinner" /> : <MessageCircle size={17} />}
        </span>
        <span>{isLoading ? 'Signing in with KingsChat…' : label}</span>
      </button>

      <p className="kc-oauth-tip">
        Tip: In the KingsChat popup, stay on the <strong>Phone</strong> tab (country code + phone number) rather than &ldquo;Username or email&rdquo;.
      </p>

      {errorMsg && (
        <div className="kc-oauth-error" role="alert">
          <span>{errorMsg}</span>
          <div className="kc-oauth-error-actions">
            {redirectHintPath && (
              <Link to={redirectHintPath} className="kc-oauth-fallback-link">
                Register Facility ↗
              </Link>
            )}
            <button
              type="button"
              className="kc-oauth-fallback-link"
              onClick={() => startKingsChatLogin(role, resolvedReturn)}
            >
              Use KingsChat redirect instead ↗
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
