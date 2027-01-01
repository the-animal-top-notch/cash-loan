import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/instant path.png';
import heroImage from '../assets/money.png';
import SiteFooter from '../components/SiteFooter';
import { getLoanFees } from '../api/public';
import '../App.css';

const INTEREST_RATE = 0.3;

const formatCurrency = (value, digits = 2) =>
  `N$ ${value.toLocaleString('en-NA', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`;

const responsibleBorrowingTips = [
  {
    title: 'Borrow only what you need',
    text: 'Request the amount that solves the need, not the maximum you qualify for. A smaller loan costs less in interest and fees.',
  },
  {
    title: 'Check the full repayment first',
    text: 'Use the calculator above before you apply. Every loan carries 30% interest plus the NAMFISA fee, and the total repayable is shown before you submit.',
  },
  {
    title: 'Make sure the repayment fits your salary',
    text: 'Your loan is limited to a share of your salary for your tier. Leave enough after the repayment for rent, food, transport and your other commitments.',
  },
  {
    title: 'Know your deduction dates',
    text: 'Once your loan is approved, the deduction dates appear on your dashboard. Make sure the money is available on each date.',
  },
  {
    title: 'Repay to grow your limit',
    text: 'Each installment you repay counts towards the next tier, which raises both your loan limit and the share of salary you can borrow.',
  },
  {
    title: 'Finish one loan before the next',
    text: 'You can hold only one application or loan at a time. A new application opens once your current loan is fully repaid.',
  },
  {
    title: 'Give true information',
    text: 'Enter your real salary and upload genuine documents. Incorrect details can lead to a declined application or a loan you cannot afford.',
  },
  {
    title: 'Ask early if you may miss a payment',
    text: 'If something changes, contact us before the deduction date. Our WhatsApp line is for enquiries only, and applications are accepted only through this website.',
  },
];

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

const howItWorksSteps = [
  {
    number: '01',
    title: 'Register with your phone',
    description: 'Verify your cellphone with a one-time code and create your Instant Path account in minutes.',
  },
  {
    number: '02',
    title: 'Apply for a loan',
    description: 'Enter your salary and request amount. Tier 1 allows up to 50% of salary, Tier 2 up to 60%, and Tier 3 up to 70%.',
  },
  {
    number: '03',
    title: 'Get reviewed and paid',
    description: 'All applications are reviewed within 24 hours or less. Once approved, funds are paid to your account or EFT.',
  },
  {
    number: '04',
    title: 'Repay and unlock higher tiers',
    description: 'Tier 1 starts at N$500–N$9,999. Complete repayments to unlock Tier 2 (60% of salary) and Tier 3 (70% of salary).',
  },
];

function LandingPage() {
  const [loanAmount, setLoanAmount] = useState(5000);
  const months = loanAmount >= 20000 ? 3 : loanAmount >= 10000 ? 2 : 1;
  const [activeTestimonial, setActiveTestimonial] = useState(1);
  // Set by the admin and loaded from the API; null until it is known.
  const [namfisaFeeRate, setNamfisaFeeRate] = useState(null);
  const [namfisaFeePercent, setNamfisaFeePercent] = useState(null);
  const [feeLoadFailed, setFeeLoadFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadLoanFees() {
      try {
        const response = await getLoanFees();
        const rate = Number(response?.data?.namfisaFeeRate ?? NaN);
        const percent = Number(response?.data?.namfisaFeePercent ?? NaN);

        if (cancelled) {
          return;
        }

        if (!Number.isFinite(rate) || rate < 0) {
          setFeeLoadFailed(true);
          return;
        }

        setNamfisaFeeRate(rate);
        setNamfisaFeePercent(
          Number.isFinite(percent) ? percent : Math.round(rate * 10000) / 100
        );
      } catch {
        if (!cancelled) {
          setFeeLoadFailed(true);
        }
      }
    }

    loadLoanFees();

    return () => {
      cancelled = true;
    };
  }, []);

  const summary = useMemo(() => {
    const interest = loanAmount * INTEREST_RATE;

    if (namfisaFeeRate === null) {
      return { interest, namfisaFee: null, totalRepayable: null, monthly: null };
    }

    const namfisaFee = loanAmount * namfisaFeeRate;
    const totalRepayable = loanAmount + interest + namfisaFee;
    const monthly = totalRepayable / months;

    return { interest, namfisaFee, totalRepayable, monthly };
  }, [loanAmount, months, namfisaFeeRate]);

  const namfisaFeeText =
    namfisaFeePercent === null ? 'NAMFISA fee' : `${namfisaFeePercent}% NAMFISA fee`;
  const formatFeeDependent = (value, digits) => {
    if (value !== null) return formatCurrency(value, digits);
    return feeLoadFailed ? 'Unavailable' : 'Loading...';
  };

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
          <a href="#how-it-works">How it Works</a>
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

        <section className="how-it-works-section" id="how-it-works">
          <div className="section-intro">
            <h2>How It Works</h2>
            <p>
              Four clear steps from registration to repayment. All loans attract a fixed 30% interest
              plus a {namfisaFeeText}.
            </p>
          </div>

          <ol className="how-it-works-steps">
            {howItWorksSteps.map((step) => (
              <li key={step.number} className="how-it-works-step">
                <span className="how-it-works-step__number" aria-hidden="true">
                  {step.number}
                </span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="calculator-section" id="calculator">
          <div className="section-intro">
            <h2>Plan Your Path</h2>
            <p>
              Calculate your repayment instantly. All loans attract a fixed 30% interest,
              plus a {namfisaFeeText}. Borrow up to 50%, 60%, or 70% of your salary depending on your tier.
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
                  max="100000"
                  step="500"
                  value={loanAmount}
                  onChange={(event) => setLoanAmount(Number(event.target.value))}
                  style={{
                    background: `linear-gradient(90deg, #f58220 ${
                      ((loanAmount - 500) / (100000 - 500)) * 100
                    }%, #eceff3 ${((loanAmount - 500) / (100000 - 500)) * 100}%)`,
                  }}
                />
                <div className="slider-ends">
                  <span>N$ 500</span>
                  <span>N$ 100,000</span>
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
                  disabled
                  style={{
                    background: `linear-gradient(90deg, #f58220 ${
                      ((months - 1) / 2) * 100
                    }%, #eceff3 ${((months - 1) / 2) * 100}%)`,
                  }}
                />
                <div className="slider-ends">
                  <span>N$500–N$9,999: 1 mo</span>
                  <span>N$10k–N$19,999: 2 mo</span>
                  <span>N$20k–N$100k: 3 mo</span>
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
                  <span>NAMFISA Fee{namfisaFeePercent === null ? '' : ` (${namfisaFeePercent}%)`}</span>
                  <strong>{formatFeeDependent(summary.namfisaFee)}</strong>
                </div>
              </div>

              <div className="summary-total">
                <span>Total Repayable</span>
                <strong>{formatFeeDependent(summary.totalRepayable)}</strong>
              </div>

              <div className="summary-monthly">
                <span>Monthly</span>
                <strong>{formatFeeDependent(summary.monthly, 3)}</strong>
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
            <Link to="/contact" className="btn btn-outline btn-lg">
              Contact Advisor
            </Link>
          </div>
        </section>

        <section className="responsible-tips" aria-labelledby="responsible-tips-title">
          <div className="responsible-tips-header">
            <h2 id="responsible-tips-title">Tips to Be a Responsible Loan Client</h2>
            <p>
              A loan should make life easier, not harder. These tips help you borrow
              safely and build a stronger borrowing record with Instant Path.
            </p>
          </div>

          <ol className="responsible-tips-grid">
            {responsibleBorrowingTips.map((tip, index) => (
              <li key={tip.title} className="responsible-tip-card">
                <span className="responsible-tip-number" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{tip.title}</h3>
                <p>{tip.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

export default LandingPage;
