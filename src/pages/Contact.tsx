import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Phone,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  MessageSquare
} from 'lucide-react';
import './Contact.css';
import { submitContactForm } from '../services/api';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FieldError: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? (
    <span className="field-error-msg">
      <AlertCircle size={13} /> {msg}
    </span>
  ) : null;

/* --------------------------------------------------------------------------
   General contact form (questions, issues, feedback) — sent to /enquiries/contact
   -------------------------------------------------------------------------- */
interface GeneralData {
  enquiryType: string;
  fullName: string;
  email: string;
  telephone: string;
  message: string;
  privacyConsent: boolean;
}

const initialGeneral: GeneralData = {
  enquiryType: 'Candidate question',
  fullName: '',
  email: '',
  telephone: '',
  message: '',
  privacyConsent: false
};

const GeneralContactForm: React.FC = () => {
  const [data, setData] = useState<GeneralData>(initialGeneral);
  const [errors, setErrors] = useState<Partial<Record<keyof GeneralData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const validate = () => {
    const e: Partial<Record<keyof GeneralData, string>> = {};
    if (!data.fullName.trim()) e.fullName = 'Please enter your name';
    if (!data.email.trim()) e.email = 'Please enter your email';
    else if (!EMAIL_RE.test(data.email)) e.email = 'Please enter a valid email address';
    if (data.message.trim().length < 5) e.message = 'Please tell us a little more (at least 5 characters)';
    if (!data.privacyConsent) e.privacyConsent = 'Please accept the privacy notice to continue';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = ev.target;
    const next = type === 'checkbox' ? (ev.target as HTMLInputElement).checked : value;
    setData(prev => ({ ...prev, [name]: next }));
    if (errors[name as keyof GeneralData]) setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await submitContactForm({
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        telephone: data.telephone.trim(),
        enquiryType: data.enquiryType,
        subject: data.enquiryType,
        message: data.message.trim(),
        privacyConsent: data.privacyConsent
      });
      setSubmittedRef(res?.referenceCode || 'Submitted');
      setData(initialGeneral);
    } catch (err: any) {
      setSubmitError(err?.message || 'We could not send your message. Please try again, or call us directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="form-success-card">
        <div className="success-icon-box">
          <CheckCircle2 size={40} className="text-gold" />
        </div>
        <h3 className="success-title">Message received</h3>
        <p className="success-ref">Reference: <strong>{submittedRef}</strong></p>
        <p className="success-message">Thank you for getting in touch. We aim to reply within one business day.</p>
        <button type="button" className="btn-pill-green" onClick={() => setSubmittedRef(null)} style={{ marginTop: '20px' }}>
          Send another message
        </button>
      </div>
    );
  }

  const input = (name: keyof GeneralData) =>
    `form-field-input ${errors[name] ? 'form-field-input--error' : ''}`;

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      <div className="form-field-group">
        <label className="form-field-label" htmlFor="gen-type">What is it about?</label>
        <div className="select-wrapper">
          <select id="gen-type" name="enquiryType" className="form-field-select" value={data.enquiryType} onChange={handleChange}>
            <option value="Candidate question">A question about a job or my application</option>
            <option value="Website or account issue">A problem with the website or my account</option>
            <option value="Feedback or complaint">Feedback or a complaint</option>
            <option value="Other">Something else</option>
          </select>
        </div>
      </div>

      <div className="form-row-2col">
        <div className="form-field-group">
          <label className="form-field-label" htmlFor="gen-name">
            Your name <span className="required-star">*</span>
          </label>
          <input type="text" id="gen-name" name="fullName" autoComplete="name"
            className={input('fullName')} value={data.fullName} onChange={handleChange} />
          <FieldError msg={errors.fullName} />
        </div>
        <div className="form-field-group">
          <label className="form-field-label" htmlFor="gen-email">
            Email <span className="required-star">*</span>
          </label>
          <input type="email" id="gen-email" name="email" autoComplete="email"
            className={input('email')} value={data.email} onChange={handleChange} />
          <FieldError msg={errors.email} />
        </div>
      </div>

      <div className="form-field-group">
        <label className="form-field-label" htmlFor="gen-phone">Phone (optional)</label>
        <input type="tel" id="gen-phone" name="telephone" autoComplete="tel"
          className="form-field-input" value={data.telephone} onChange={handleChange} />
      </div>

      <div className="form-field-group">
        <label className="form-field-label" htmlFor="gen-message">
          Message <span className="required-star">*</span>
        </label>
        <textarea id="gen-message" name="message" rows={4}
          className={`form-field-textarea ${errors.message ? 'form-field-input--error' : ''}`}
          placeholder="How can we help?" value={data.message} onChange={handleChange} />
        <FieldError msg={errors.message} />
      </div>

      <div className="form-consent-box">
        <label className="consent-checkbox-label">
          <input type="checkbox" name="privacyConsent" checked={data.privacyConsent} onChange={handleChange} />
          <span>
            I agree that LICHT may use this information to reply to me, in line with the{' '}
            <Link to="/privacy-policy" className="consent-privacy-link">Privacy Policy</Link>.
          </span>
        </label>
        {errors.privacyConsent && (
          <span className="field-error-msg" style={{ marginTop: '6px' }}>
            <AlertCircle size={13} /> {errors.privacyConsent}
          </span>
        )}
      </div>

      {submitError && (
        <div className="form-error" role="alert" style={{ marginBottom: '12px' }}>
          {submitError}
        </div>
      )}
      <div className="form-submit-row">
        <button type="submit" className="btn-pill-green contact-submit-btn" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 size={18} className="spinner" />
              <span>Sending...</span>
            </>
          ) : (
            <>
              <span>Send message</span>
              <Send size={16} />
            </>
          )}
        </button>
      </div>
    </form>
  );
};

/* --------------------------------------------------------------------------
   Page
   -------------------------------------------------------------------------- */
export const Contact: React.FC = () => {
  return (
    <div className="contact-page">
      {/* 1. HERO */}
      <section className="contact-hero">
        <div className="container contact-hero-container">
          <nav className="contact-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span className="contact-breadcrumb-sep">/</span>
            <span>Contact</span>
          </nav>

          <div className="contact-eyebrow">
            <span className="contact-gold-dash" />
            <span>Get in touch</span>
          </div>

          <h1 className="contact-hero-title">
            Let's start a <span className="contact-text-gold">conversation.</span>
          </h1>

          <p className="contact-hero-lead">
            Questions about a job, your application, the website or your account, or feedback for us. We are here to help.
          </p>
        </div>
      </section>

      {/* 2. CONTACT DETAILS & MESSAGE FORM */}
      <section className="contact-help-section contact-help-section--main" id="get-in-touch">
        <div className="container contact-help-grid">
          <div className="contact-help-intro">
            <h2 className="contact-help-title">Speak to our team</h2>
            <p className="contact-help-lead">
              Call, email or send a message and we will get back to you within one business day.
            </p>

            <div className="contact-side-card contact-help-channels">
              <div className="side-channel-item">
                <div className="side-channel-icon">
                  <Mail size={18} className="text-gold" />
                </div>
                <div>
                  <span className="side-channel-label">Email</span>
                  <a href="mailto:info@lichtrecruitmentservices.com" className="side-channel-val side-channel-link">
                    info@lichtrecruitmentservices.com
                  </a>
                </div>
              </div>

              <div className="side-channel-item">
                <div className="side-channel-icon">
                  <Phone size={18} className="text-gold" />
                </div>
                <div>
                  <span className="side-channel-label">Telephone</span>
                  <a href="tel:+447831082965" className="side-channel-val side-channel-link">
                    07831 082965
                  </a>
                </div>
              </div>

              <div className="side-channel-item">
                <div className="side-channel-icon">
                  <Clock size={18} className="text-gold" />
                </div>
                <div>
                  <span className="side-channel-label">Opening hours</span>
                  <span className="side-channel-val">Monday – Friday, 9:00 AM – 5:30 PM</span>
                  <span className="side-channel-sub">Excluding UK bank holidays</span>
                </div>
              </div>

              <div className="side-channel-item">
                <div className="side-channel-icon">
                  <MapPin size={18} className="text-gold" />
                </div>
                <div>
                  <span className="side-channel-label">Coverage</span>
                  <span className="side-channel-val">London &amp; UK wide</span>
                  <span className="side-channel-sub">England, Wales &amp; Scotland</span>
                </div>
              </div>
            </div>

            <Link to="/find-an-employee" className="contact-hire-note">
              <span className="contact-hire-note__label">Looking for staff?</span>
              <span className="contact-hire-note__text">Tell us about the employee you need →</span>
            </Link>
          </div>

          <div className="contact-form-card contact-help-form-card">
            <div className="form-header-banner form-header-banner--light">
              <div className="banner-icon-box">
                <MessageSquare size={20} className="text-gold" />
              </div>
              <div>
                <h3 className="banner-title">Send us a message</h3>
                <p className="banner-desc">We aim to reply within one business day.</p>
              </div>
            </div>
            <GeneralContactForm />
          </div>
        </div>
      </section>
    </div>
  );
};
export default Contact;
