import React from 'react';
import { Link } from 'react-router-dom';
import './EmployerLoginNote.css';

/** Pointer for job seekers' pages: "Looking for an employee?" → employer login. */
export const EmployerLoginNote: React.FC<{ className?: string }> = ({ className }) => (
  <Link to="/employer/login" className={`employer-login-note${className ? ` ${className}` : ''}`}>
    <span className="employer-login-note__label">Looking for an employee?</span>
    <span className="employer-login-note__text">Sign in to the Employer Portal →</span>
  </Link>
);
