import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/instant path.png';
import heroImage from '../assets/money.png';
import '../App.css';

const INTEREST_RATE = 0.3;
const NAMFISA_FEE_RATE = 0.01;

const formatCurrency = (value, digits = 2) =>
  `N$ ${value.toLocaleString('en-NA', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

const testimonials = [
  {
    quote:
      'The application process was seamless. Funds were in my account before lunch. Truly the fastest in Namibia!',
    name: 'Maria N.',
  },
  {
    quote:
      'As a freelancer, cash flow can be tricky. Instant Path helped me bridge the gap without the bank bureaucracy.',
    name: 'James K.',
  },
  {
    quote:
      'Transparent fees and an easy calculator. I knew exactly what I was getting into. Highly recommended.',
    name: 'Sarah L.',
  },
];

function LandingPage() {
  const [loanAmount, setLoanAmount] = useState(5000);
  const [months, setMonths] = useState(3);
  const [activeTestimonial, setActiveTestimonial] = useState(1);

  const summary = useMemo(() => {
    const interest = loanAmount * INTEREST_RATE;
    const namfisaFee = loanAmount * NAMFISA_FEE_RATE;
    const totalRepayable = loanAmount + interest + namfisaFee;
    const monthly = totalRepayable / months;

    return { interest, namfisaFee, totalRepayable, monthly };
  }, [loanAmount, months]);

  const shiftTestimonials = (direction) => {
    setActiveTestimonial((current) => {
      const next = current + direction;
      if (next < 0) return testimonials.length - 1;
      if (next >= testimonials.length) return 0;
      return next;
    });
  };

  return (
    <div className="page">
      <div
        className="page-bg"
        aria-hidden="true"
        style={{ backgroundImage: `url(${logo})` }}
      />

      <header className="nav">
        <Link to="/" className="nav-brand">
          <img src={logo} alt="Instant Path Cash Loan" className="nav-logo" />
        </Link>

        <nav className="nav-links" aria-label="Primary">
          <a href="#home" className="is-active">
            Home
          </a>
          <a href="#calculator">How it Works</a>
          <a href="#stories">Success Stories</a>
        </nav>

        <Link to="/login" className="btn btn-primary btn-nav">
          Apply Now
        </Link>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-copy">
            <span className="hero-badge">
              <svg className="hero-badge-icon" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M13 2 4 14h6l-1 8 10-14h-6l0-6z"
                />
              </svg>
              Fastest Approval in Namibia
            </span>

            <h1>
              Instant Funds for Your <span>Next Path</span>.
            </h1>

            <p className="hero-text">
              Transparent, digital lending designed for the modern Namibian. Get the
              capital you need with a fixed rate and lightning-fast approval.
            </p>

            <div className="hero-actions">
              <Link to="/login" className="btn btn-primary btn-lg">
                Get Started
                <span aria-hidden="true">→</span>
              </Link>

              
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-glow" aria-hidden="true" />
            <div className="hero-card">
              <img
                className="hero-photo"
                src={heroImage}
                alt="Customer checking Instant Path loan approval on her phone"
              />
              <div className="hero-metrics">
                <div className="metric">
                  <span className="metric-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
                      <path d="M12 7v5l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                    </svg>
                  </span>
                  <div>
                    <strong>24 hours</strong>
                    <span>Avg. Approval</span>
                  </div>
                </div>
                <div className="metric">
                  <span className="metric-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24">
                      <path
                        d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6l-7-3z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <div>
                    <strong>100% Safe</strong>
                    <span>Bank Grade Security</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="calculator-section" id="calculator">
          <div className="section-intro">
            <h2>Plan Your Path</h2>
            <p>
              Calculate your repayment instantly. Fixed 30% interest rate and a 1%
              NAMFISA fee.
            </p>
          </div>

          <div className="calculator-card">
            <div className="calculator-controls">
              <div className="slider-block">
                <div className="slider-head">
                  <label htmlFor="loan-amount">Loan Amount</label>
                  <strong>{formatCurrency(loanAmount, 0)}</strong>
                </div>
                <input
                  id="loan-amount"
                  type="range"
                  min="500"
                  max="50000"
                  step="500"
                  value={loanAmount}
                  onChange={(event) => setLoanAmount(Number(event.target.value))}
                  style={{
                    background: `linear-gradient(90deg, #f58220 ${
                      ((loanAmount - 500) / (50000 - 500)) * 100
                    }%, #eceff3 ${((loanAmount - 500) / (50000 - 500)) * 100}%)`,
                  }}
                />
                <div className="slider-ends">
                  <span>N$ 500</span>
                  <span>N$ 50,000</span>
                </div>
              </div>

              <div className="slider-block">
                <div className="slider-head">
                  <label htmlFor="repayment-period">Repayment Period</label>
                  <strong>
                    {months} Month{months > 1 ? 's' : ''}
                  </strong>
                </div>
                <input
                  id="repayment-period"
                  type="range"
                  min="1"
                  max="3"
                  step="1"
                  value={months}
                  onChange={(event) => setMonths(Number(event.target.value))}
                  style={{
                    background: `linear-gradient(90deg, #f58220 ${
                      ((months - 1) / 2) * 100
                    }%, #eceff3 ${((months - 1) / 2) * 100}%)`,
                  }}
                />
                <div className="slider-ends">
                  <span>1 Month</span>
                  <span>3 Months</span>
                </div>
              </div>
            </div>

            <div className="repayment-summary">
              <h3>Repayment Summary</h3>

              <div className="summary-rows">
                <div className="summary-row">
                  <span>Principal</span>
                  <strong>{formatCurrency(loanAmount)}</strong>
                </div>
                <div className="summary-row">
                  <span>Total Interest (30%)</span>
                  <strong>{formatCurrency(summary.interest)}</strong>
                </div>
                <div className="summary-row">
                  <span>NAMFISA Fee (1%)</span>
                  <strong>{formatCurrency(summary.namfisaFee)}</strong>
                </div>
              </div>

              <div className="summary-total">
                <span>Total Repayable</span>
                <strong>{formatCurrency(summary.totalRepayable)}</strong>
              </div>

              <div className="summary-monthly">
                <span>Monthly</span>
                <strong>{formatCurrency(summary.monthly, 3)}</strong>
              </div>

              <Link to="/login" className="btn btn-primary btn-block">
                Apply for this Loan
              </Link>
            </div>
          </div>
        </section>

        <section className="stories-section" id="stories">
          <div className="stories-header">
            <div>
              <h2>Hear from the Pathfinders</h2>
              <p>Real stories from Namibians who took the Instant Path.</p>
            </div>

            <div className="carousel-controls">
              <button
                type="button"
                aria-label="Previous testimonial"
                onClick={() => shiftTestimonials(-1)}
              >
                ←
              </button>
              <button
                type="button"
                aria-label="Next testimonial"
                onClick={() => shiftTestimonials(1)}
              >
                →
              </button>
            </div>
          </div>

          <div className="stories-grid">
            {testimonials.map((item, index) => {
              const isActive = index === activeTestimonial;

              return (
                <article
                  key={item.name}
                  className={`story-card${isActive ? ' is-active' : ''}`}
                >
                  <div className="stars" aria-label="5 out of 5 stars">
                    ★★★★★
                  </div>
                  <p>“{item.quote}”</p>
                  <div className="story-author">
                    <strong>{item.name}</strong>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section className="final-cta">
          <h2>Ready to Take the First Step?</h2>
          <p>
            Join thousands of satisfied customers who trust Instant Path for their
            financial needs. Application takes less than 5 minutes.
          </p>
          <div className="final-cta-actions">
            <Link to="/login" className="btn btn-primary btn-lg">
              Start Your Application
            </Link>
            <a href="#footer" className="btn btn-outline btn-lg">
              Contact Advisor
            </a>
          </div>
        </section>
      </main>

      <footer className="footer" id="footer">
        <div className="footer-grid">
          <div className="footer-brand">
            <img src={logo} alt="Instant Path Cash Loan" />
            <p>
              Empowering Namibia with transparent, digital-first financial solutions.
              Fast, fair, and focused on your path forward.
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
            <a href="#footer">About Us</a>
            <a href="#footer">Our Mission</a>
            <a href="#footer">Contact</a>
            <a href="#footer">Careers</a>
          </div>

          <div>
            <h4>Product</h4>
            <a href="#calculator">Cash Loans</a>
            <a href="#calculator">Loan Calculator</a>
            <a href="#calculator">Application Process</a>
            <a href="#stories">FAQ</a>
          </div>

          <div>
            <h4>Legal</h4>
            <a href="#footer">Privacy Policy</a>
            <a href="#footer">Terms of Service</a>
            <a href="#footer">Regulatory Status</a>
            <a href="#footer">Complaints</a>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2024 Instant Path Cash Loans. All rights reserved.</span>
          <span className="compliant-badge">NAMFISA Compliant</span>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
