import { Link } from 'react-router-dom';
import logo from '../assets/instant path.png';
import WhatsAppIcon from './WhatsAppIcon';
import { WHATSAPP_NOTE, WHATSAPP_NUMBER_DISPLAY, WHATSAPP_URL } from '../content/contactDetails';

function SiteFooter() {
  return (
    <footer className="footer" id="footer">
      <div className="footer-grid">
        <div className="footer-brand">
          <img src={logo} alt="Instant Path Cash Loan" />
          <p>
            Empowering Namibia with transparent, digital-first financial solutions.
            Fast, fair, and focused on your path forward.
          </p>
          <a
            className="footer-whatsapp"
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            <WhatsAppIcon size={20} />
            <span>WhatsApp: {WHATSAPP_NUMBER_DISPLAY}</span>
          </a>
          <p className="footer-whatsapp-note">
            <strong>Please note:</strong> {WHATSAPP_NOTE}
          </p>
          <div className="social-links">
            <a href="#footer" aria-label="Facebook">
              f
            </a>
            <a href="#footer" aria-label="Instagram">
              ○
            </a>
            <a href="mailto:support@instantpath.com.na" aria-label="Email">
              ✉
            </a>
          </div>
        </div>

        <div>
          <h4>Company</h4>
          <Link to="/about-us">About Us</Link>
          <Link to="/our-mission">Our Mission</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/careers">Careers</Link>
        </div>

        <div>
          <h4>Product</h4>
          <Link to="/#calculator">Cash Loans</Link>
          <Link to="/#calculator">Loan Calculator</Link>
          <Link to="/login">Application Process</Link>
          <Link to="/#stories">Success Stories</Link>
        </div>

        <div>
          <h4>Legal</h4>
          <Link to="/privacy-policy">Privacy Policy</Link>
          <Link to="/terms-of-service">Terms of Service</Link>
          <Link to="/regulatory-status">Regulatory Status</Link>
          <Link to="/complaints">Complaints</Link>
        </div>
      </div>

      <div className="footer-bottom">
        <span>© 2026 Instant Path Cash Loans. All rights reserved.</span>
        <span className="compliant-badge">NAMFISA Compliant</span>
      </div>
    </footer>
  );
}

export default SiteFooter;
