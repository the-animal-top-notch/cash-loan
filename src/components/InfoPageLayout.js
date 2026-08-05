import { Link } from 'react-router-dom';
import logo from '../assets/instant path.png';
import SiteFooter from './SiteFooter';
import '../App.css';
import '../InfoPage.css';

function InfoPageLayout({ title, subtitle, children }) {
  return (
    <div className="page info-page">
      <div
        className="page-bg"
        aria-hidden="true"
        style={{ backgroundImage: `url(${logo})` }}
      />

      <header className="nav info-nav">
        <Link to="/" className="nav-brand">
          <img src={logo} alt="Instant Path Cash Loan" className="nav-logo" />
        </Link>

        <nav className="nav-links" aria-label="Primary">
          <Link to="/">Home</Link>
          <Link to="/about-us">About</Link>
          <Link to="/contact">Contact</Link>
        </nav>

        <Link to="/login" className="btn btn-primary btn-nav">
          Apply Now
        </Link>
      </header>

      <main className="info-main">
        <section className="info-hero">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </section>

        <div className="info-content">{children}</div>
      </main>

      <SiteFooter />
    </div>
  );
}

export default InfoPageLayout;
