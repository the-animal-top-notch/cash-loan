import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import InfoPageLayout from '../components/InfoPageLayout';
import { INFO_PAGES } from '../content/infoPages';
import { submitContactForm, submitComplaintForm } from '../api/inquiries';
import { getApiErrorMessage } from '../services/authStorage';

function InfoSection({ section }) {
  return (
    <article className="info-section">
      <h2>{section.heading}</h2>
      {section.paragraphs?.map((paragraph) => (
        <p key={paragraph.slice(0, 40)}>{paragraph}</p>
      ))}
      {section.list && (
        <ul>
          {section.list.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

function ContactForm() {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    const formData = new FormData(event.target);
    const payload = Object.fromEntries(formData.entries());

    try {
      await submitContactForm(payload);
      setSubmitted(true);
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'Unable to send your message. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <p className="info-form-message info-form-message--success">
        Thank you for your message. Our team will respond within 2 business days.
      </p>
    );
  }

  return (
    <form className="info-form" onSubmit={handleSubmit}>
      {error && <p className="info-form-message info-form-message--error">{error}</p>}
      <div className="info-form-grid">
        <label>
          Full Name
          <input type="text" name="name" required placeholder="Your full name" />
        </label>
        <label>
          Email
          <input type="email" name="email" required placeholder="you@email.com" />
        </label>
        <label>
          Phone Number
          <input type="tel" name="phone" required placeholder="+264 81 000 0000" />
        </label>
        <label>
          Subject
          <select name="subject" required defaultValue="">
            <option value="" disabled>
              Select a subject
            </option>
            <option value="general">General Enquiry</option>
            <option value="account">Account Support</option>
            <option value="application">Loan Application</option>
            <option value="partnership">Partnership</option>
          </select>
        </label>
      </div>
      <label>
        Message
        <textarea
          name="message"
          rows={5}
          required
          placeholder="How can we help you?"
        />
      </label>
      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
        {isSubmitting ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  );
}

function ComplaintsForm() {
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    const formData = new FormData(event.target);
    const payload = Object.fromEntries(formData.entries());

    try {
      await submitComplaintForm(payload);
      setSubmitted(true);
    } catch (submitError) {
      setError(getApiErrorMessage(submitError, 'Unable to submit your complaint. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <p className="info-form-message info-form-message--success">
        Your complaint has been submitted. We will acknowledge it within 2 business days.
      </p>
    );
  }

  return (
    <form className="info-form" onSubmit={handleSubmit}>
      {error && <p className="info-form-message info-form-message--error">{error}</p>}
      <div className="info-form-grid">
        <label>
          Full Name
          <input type="text" name="name" required placeholder="Your full name" />
        </label>
        <label>
          Email
          <input type="email" name="email" required placeholder="you@email.com" />
        </label>
        <label>
          Phone Number
          <input type="tel" name="phone" required placeholder="+264 81 000 0000" />
        </label>
        <label>
          Account Reference
          <input type="text" name="reference" placeholder="Optional" />
        </label>
      </div>
      <label>
        Complaint Type
        <select name="type" required defaultValue="">
          <option value="" disabled>
            Select complaint type
          </option>
          <option value="service">Customer Service</option>
          <option value="loan-decision">Loan Decision</option>
          <option value="repayment">Repayment Issue</option>
          <option value="fees">Fees or Charges</option>
          <option value="privacy">Data or Privacy</option>
          <option value="other">Other</option>
        </select>
      </label>
      <label>
        Description
        <textarea
          name="description"
          rows={5}
          required
          placeholder="Describe your complaint in detail..."
        />
      </label>
      <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
        {isSubmitting ? 'Submitting...' : 'Submit Complaint'}
      </button>
    </form>
  );
}

function InfoPage({ pageKey }) {
  const page = INFO_PAGES[pageKey];

  if (!page) {
    return <Navigate to="/" replace />;
  }

  return (
    <InfoPageLayout title={page.title} subtitle={page.subtitle}>
      {page.sections.map((section) => (
        <InfoSection key={section.heading} section={section} />
      ))}

      {page.form === 'contact' && (
        <section className="info-section">
          <h2>Send Us a Message</h2>
          <ContactForm />
        </section>
      )}

      {page.form === 'complaints' && (
        <section className="info-section">
          <h2>Submit a Complaint</h2>
          <ComplaintsForm />
        </section>
      )}
    </InfoPageLayout>
  );
}

export default InfoPage;
