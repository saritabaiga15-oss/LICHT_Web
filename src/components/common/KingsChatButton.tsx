import React from 'react';
import { MessageCircle } from 'lucide-react';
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
  return (
    <button
      type="button"
      className="kc-oauth-btn"
      onClick={() => startKingsChatLogin(role, returnTo)}
    >
      <span className="kc-oauth-icon" aria-hidden="true">
        <MessageCircle size={17} />
      </span>
      <span>{label}</span>
    </button>
  );
};
