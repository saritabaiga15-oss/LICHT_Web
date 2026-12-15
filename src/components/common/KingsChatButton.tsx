import React, { useState } from 'react';
import { Loader2, MessageCircle } from 'lucide-react';
import { startKingsChatLogin } from '../../services/api';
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
  const [isRedirecting, setIsRedirecting] = useState(false);

  const resolvedReturn = returnTo || (role === 'employer' ? '/employer' : '/profile');

  const handleKingsChatClick = () => {
    setIsRedirecting(true);
    // Uses KingsChat's modern Form POST OAuth portal (accounts.kingschat.online/log-in)
    // registered for Client ID 3c807cd0-2ea4-46f2-968c-5f6e111a00a5 instead of legacy kingschat-web-sdk.
    startKingsChatLogin(role, resolvedReturn);
  };

  return (
    <div className="kc-oauth-wrap">
      <button
        type="button"
        className="kc-oauth-btn"
        onClick={handleKingsChatClick}
        disabled={isRedirecting}
      >
        <span className="kc-oauth-icon" aria-hidden="true">
          {isRedirecting ? <Loader2 size={16} className="kc-btn-spinner" /> : <MessageCircle size={17} />}
        </span>
        <span>{isRedirecting ? 'Connecting to KingsChat…' : label}</span>
      </button>
    </div>
  );
};
