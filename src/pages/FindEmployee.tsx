import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ShieldCheck,
  ClipboardList
} from 'lucide-react';
import './Contact.css';
import { submitEmployerStaffingForm } from '../services/api';

/* --------------------------------------------------------------------------
   Staffing requirements form (employers / recruiters)
   Sent to /enquiries/employer. Shift pattern and pay have no column of their
   own, so they are written into the message alongside any extra notes.
   -------------------------------------------------------------------------- */
interface RequirementsData {
  organisationName: string;
  sector: string;
  fullName: string;
  email: string;
  telephone: string;
  workLocation: string;
  jobTitle: string;
  numberOfVacancies: string;
  recruitmentType: string;
  expectedStartDate: string;
  shiftPattern: string;
  payRate: string;
  requiredExperience: string;
  notes: string;
  privacyConsent: boolean;
}

const initialRequirements: RequirementsData = {
  organisationName: '',
  sector: 'Care homes',
  fullName: '',
  email: '',
  telephone: '',
  workLocation: '',
  jobTitle: '',
  numberOfVacancies: '1',
  recruitmentType: 'Permanent',
  expectedStartDate: '',
  shiftPattern: '',
  payRate: '',
  requiredExperience: '',
  notes: '',
  privacyConsent: false
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FieldError: React.FC<{ msg?: string }> = ({ msg }) =>
  msg ? (
    <span className="field-error-msg">
      <AlertCircle size={13} /> {msg}
    </span>
  ) : null;

const RequirementsForm: React.FC = () => {
  const [data, setData] = useState<RequirementsData>(initialRequirements);
  const [errors, setErrors] = useState<Partial<Record<keyof RequirementsData, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const validate = () => {
    const e: Partial<Record<keyof RequirementsData, string>> = {};
    if (!data.organisationName.trim()) e.organisationName = 'Please enter your organisation name';
    if (!data.fullName.trim()) e.fullName = 'Please enter your name';
    if (!data.email.trim()) e.email = 'Please enter your work email';
    else if (!EMAIL_RE.test(data.email)) e.email = 'Please enter a valid email address';
    if (!data.telephone.trim()) e.telephone = 'Please enter a contact number';
    else if (data.telephone.replace(/\D/g, '').length < 7) e.telephone = 'Please enter a valid contact number';
    if (!data.workLocation.trim()) e.workLocation = 'Please enter the town, city or postcode';
    if (!data.jobTitle.trim()) e.jobTitle = 'Please enter the role you need';
    const count = Number(data.numberOfVacancies);
    if (!Number.isInteger(count) || count < 1 || count > 50) e.numberOfVacancies = 'Enter a number from 1 to 50';
    if (!data.privacyConsent) e.privacyConsent = 'Please accept the privacy notice to continue';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (ev: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = ev.target;
    const next = type === 'checkbox' ? (ev.target as HTMLInputElement).checked : value;
    setData(prev => ({ ...prev, [name]: next }));
    if (errors[name as keyof RequirementsData]) setErrors(prev => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) return;

    const message = [
      data.shiftPattern.trim() && `Shift pattern / hours: ${data.shiftPattern.trim()}`,
      data.payRate.trim() && `Pay rate / salary: ${data.payRate.trim()}`,
      data.notes.trim() && `Additional details:\n${data.notes.trim()}`
    ].filter(Boolean).join('\n\n');

    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await submitEmployerStaffingForm({
        organisationName: data.organisationName.trim(),
        sector: data.sector,
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        telephone: data.telephone.trim(),
        workLocation: data.workLocation.trim(),
        jobTitle: data.jobTitle.trim(),
        numberOfVacancies: data.numberOfVacancies,
        recruitmentType: data.recruitmentType,
        expectedStartDate: data.expectedStartDate.trim(),
        requiredExperience: data.requiredExperience.trim(),
        enquiryType: 'Staffing requirement',
        subject: `${data.jobTitle.trim()} – ${data.organisationName.trim()}`,
        message,
        privacyConsent: data.privacyConsent
      });
      // Only the server-issued reference proves the requirement was stored
      setSubmittedRef(res?.referenceCode || 'Submitted');
      setData(initialRequirements);
    } catch (err: any) {
      setSubmitError(err?.message || 'We could not send your requirements. Please try again, or call us directly.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="form-success-card">
        <div className="success-icon-box">
          <CheckCircle2 size={44} className="text-gold" />
        </div>
        <h3 className="success-title">Requirements received</h3>
        <p className="success-ref">Reference: <strong>{submittedRef}</strong></p>
        <p className="success-message">
          Thank you. A LICHT consultant will review your requirements and contact you within one business day to agree the next steps.
        </p>
        <button
          type="button"
          className="btn-pill-green"
          onClick={() => setSubmittedRef(null)}
          style={{ marginTop: '20px' }}
        >
          Submit another requirement
        </button>
      </div>
    );
  }

  const input = (name: keyof RequirementsData) =>
    `form-field-input ${errors[name] ? 'form-field-input--error' : ''}`;

  return (
    <form className="contact-form" onSubmit={handleSubmit} noValidate>
      <div className="form-header-banner">
        <div className="banner-icon-box">
          <ClipboardList size={20} className="text-gold" />
        </div>
        <div>
          <h2 className="banner-title">Tell us about the employee you need</h2>
          <p className="banner-desc">Tell us about your organisation and the role you need to fill.</p>
        </div>
      </div>

      {/* Part 1: organisation */}
      <div className="form-section" role="group" aria-labelledby="req-part-1">
        <h3 className="form-section-title" id="req-part-1"><span>01</span> Your organisation</h3>

        <div className="form-row-2col">
          <div className="form-field-group">
            <label className="form-field-label" htmlFor="organisationName">
              Organisation name <span className="required-star">*</span>
            </label>
            <input type="text" id="organisationName" name="organisationName" autoComplete="organization"
              className={input('organisationName')} placeholder="e.g. Orchard View Care Home"
              value={data.organisationName} onChange={handleChange} />
            <FieldError msg={errors.organisationName} />
          </div>

          <div className="form-field-group">
            <label className="form-field-label" htmlFor="sector">
              Sector <span className="required-star">*</span>
            </label>
            <div className="select-wrapper">
              <select id="sector" name="sector" className="form-field-select" value={data.sector} onChange={handleChange}>
                <option value="Care homes">Care homes</option>
                <option value="Healthcare">Healthcare providers</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-row-2col">
          <div className="form-field-group">
            <label className="form-field-label" htmlFor="fullName">
              Your name <span className="required-star">*</span>
            </label>
            <input type="text" id="fullName" name="fullName" autoComplete="name"
              className={input('fullName')} placeholder="e.g. Eleanor Vance"
              value={data.fullName} onChange={handleChange} />
            <FieldError msg={errors.fullName} />
          </div>

          <div className="form-field-group">
            <label className="form-field-label" htmlFor="email">
              Work email <span className="required-star">*</span>
            </label>
            <input type="email" id="email" name="email" autoComplete="email"
              className={input('email')} placeholder="e.g. manager@orchardview.co.uk"
              value={data.email} onChange={handleChange} />
            <FieldError msg={errors.email} />
          </div>
        </div>

        <div className="form-row-2col">
          <div className="form-field-group">
            <label className="form-field-label" htmlFor="telephone">
              Contact number <span className="required-star">*</span>
            </label>
            <input type="tel" id="telephone" name="telephone" autoComplete="tel"
              className={input('telephone')} placeholder="e.g. 020 7946 0192"
              value={data.telephone} onChange={handleChange} />
            <FieldError msg={errors.telephone} />
          </div>

          <div className="form-field-group">
            <label className="form-field-label" htmlFor="workLocation">
              Workplace location <span className="required-star">*</span>
            </label>
            <input type="text" id="workLocation" name="workLocation" autoComplete="address-level2"
              className={input('workLocation')} placeholder="Town, city or postcode"
              value={data.workLocation} onChange={handleChange} />
            <FieldError msg={errors.workLocation} />
          </div>
        </div>
      </div>

      {/* Part 2: the role */}
      <div className="form-section" role="group" aria-labelledby="req-part-2">
        <h3 className="form-section-title" id="req-part-2"><span>02</span> The role</h3>

        <div className="form-row-2col form-row-2col--wide-first">
          <div className="form-field-group">
            <label className="form-field-label" htmlFor="jobTitle">
              Role needed <span className="required-star">*</span>
            </label>
            <input type="text" id="jobTitle" name="jobTitle"
              className={input('jobTitle')} placeholder="e.g. Senior Care Assistant"
              value={data.jobTitle} onChange={handleChange} />
            <FieldError msg={errors.jobTitle} />
          </div>

          <div className="form-field-group">
            <label className="form-field-label" htmlFor="numberOfVacancies">
              Number of people
            </label>
            <input type="number" id="numberOfVacancies" name="numberOfVacancies" min={1} max={50}
              className={input('numberOfVacancies')}
              value={data.numberOfVacancies} onChange={handleChange} />
            <FieldError msg={errors.numberOfVacancies} />
          </div>
        </div>

        <div className="form-row-2col">
          <div className="form-field-group">
            <label className="form-field-label" htmlFor="recruitmentType">
              Type of requirement
            </label>
            <div className="select-wrapper">
              <select id="recruitmentType" name="recruitmentType" className="form-field-select"
                value={data.recruitmentType} onChange={handleChange}>
                <option value="Permanent">Permanent placement</option>
                <option value="Temporary">Temporary / shift cover</option>
                <option value="Contract">Fixed-term contract</option>
                <option value="Unsure">Not sure yet</option>
              </select>
            </div>
          </div>

          <div className="form-field-group">
            <label className="form-field-label" htmlFor="expectedStartDate">
              Start date
            </label>
            <input type="text" id="expectedStartDate" name="expectedStartDate"
              className="form-field-input" placeholder="e.g. As soon as possible / 1 March"
              value={data.expectedStartDate} onChange={handleChange} />
          </div>
        </div>

        <div className="form-row-2col">
          <div className="form-field-group">
            <label className="form-field-label" htmlFor="shiftPattern">
              Shift pattern / hours
            </label>
            <input type="text" id="shiftPattern" name="shiftPattern"
              className="form-field-input" placeholder="e.g. 3 long days a week, nights"
              value={data.shiftPattern} onChange={handleChange} />
          </div>

          <div className="form-field-group">
            <label className="form-field-label" htmlFor="payRate">
              Pay rate / salary
            </label>
            <input type="text" id="payRate" name="payRate"
              className="form-field-input" placeholder="e.g. £13.50 / hour or £28,000 / year"
              value={data.payRate} onChange={handleChange} />
          </div>
        </div>

        <div className="form-field-group">
          <label className="form-field-label" htmlFor="requiredExperience">
            Essential qualifications &amp; experience
          </label>
          <textarea id="requiredExperience" name="requiredExperience" rows={3}
            className="form-field-textarea"
            placeholder="e.g. NVQ Level 3, medication training, 1 year in a care home, driver"
            value={data.requiredExperience} onChange={handleChange} />
        </div>

        <div className="form-field-group">
          <label className="form-field-label" htmlFor="notes">
            Anything else we should know?
          </label>
          <textarea id="notes" name="notes" rows={3}
            className="form-field-textarea"
            placeholder="Job description, team details, best time to call you..."
            value={data.notes} onChange={handleChange} />
        </div>
      </div>

      <div className="form-consent-box">
        <label className="consent-checkbox-label">
          <input type="checkbox" name="privacyConsent" checked={data.privacyConsent} onChange={handleChange} />
          <span>
            I agree that LICHT Recruitment Services Limited may use this information to respond to my staffing requirement, in line with the{' '}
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
              <span>Submit requirements</span>
              <Send size={16} />
            </>
          )}
        </button>
        <div className="form-privacy-note">
          <ShieldCheck size={16} className="text-gold" />
          <span>Confidential. UK GDPR protected.</span>
        </div>
      </div>
    </form>
  );
};

/* --------------------------------------------------------------------------
   Page: employers tell us who they need
   -------------------------------------------------------------------------- */
export const FindEmployee: React.FC = () => {
  return (
    <div className="contact-page">
      {/* 1. HERO */}
      <section className="contact-hero">
        <div className="container contact-hero-container">
          <nav className="contact-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span className="contact-breadcrumb-sep">/</span>
            <span>Find an employee</span>
          </nav>

          <div className="contact-eyebrow">
            <span className="contact-gold-dash" />
            <span>For care homes &amp; healthcare providers</span>
          </div>

          <h1 className="contact-hero-title">
            Find the right <span className="contact-text-gold">employee.</span>
          </h1>

          <p className="contact-hero-lead">
            Tell us about the person you need. A LICHT consultant will come back to you within one business day with a clear plan to fill the role.
          </p>
        </div>
      </section>

      {/* 2. STAFFING REQUIREMENTS */}
      <section className="contact-main-section">
        <div className="container contact-grid">
          <div className="contact-form-column">
            <div className="contact-form-card">
              <RequirementsForm />
            </div>
          </div>

          <aside className="contact-details-column">
            <div className="contact-side-card">
              <h3 className="side-card-title">What happens next</h3>
              <p className="side-card-subtitle">From your brief to the right people, without the guesswork.</p>

              <ol className="next-steps-list">
                <li className="next-step">
                  <span className="next-step-num">1</span>
                  <div>
                    <span className="next-step-title">We review your brief</span>
                    <span className="next-step-desc">A consultant reads your requirements the same or next business day.</span>
                  </div>
                </li>
                <li className="next-step">
                  <span className="next-step-num">2</span>
                  <div>
                    <span className="next-step-title">We call to confirm the details</span>
                    <span className="next-step-desc">Shifts, pay, start date and any compliance needs for your setting.</span>
                  </div>
                </li>
                <li className="next-step">
                  <span className="next-step-num">3</span>
                  <div>
                    <span className="next-step-title">You meet matched candidates</span>
                    <span className="next-step-desc">Every candidate we put forward has DBS and right-to-work checks.</span>
                  </div>
                </li>
              </ol>
            </div>
          </aside>
        </div>
      </section>

      <p className="find-employee-contact-note">
        Have a different question? <Link to="/contact">Contact us</Link>.
      </p>
    </div>
  );
};
export default FindEmployee;
