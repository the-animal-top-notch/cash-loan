import { useLocation } from 'react-router-dom';
import WhatsAppIcon from './WhatsAppIcon';
import { WHATSAPP_NOTE, WHATSAPP_NUMBER_DISPLAY, WHATSAPP_URL } from '../content/contactDetails';
import './WhatsAppButton.css';

function WhatsAppButton() {
  const { pathname } = useLocation();

  if (pathname.startsWith('/admin')) {
    return null;
  }

  // The dashboard has its own fixed Logout button in the same corner.
  const isDashboard = pathname.startsWith('/dashboard');

  return (
    <a
      className={`whatsapp-button${isDashboard ? ' whatsapp-button--raised' : ''}`}
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Enquiries only: chat with us on WhatsApp, ${WHATSAPP_NUMBER_DISPLAY}`}
      title={WHATSAPP_NOTE}
    >
      <span className="whatsapp-button__label">Enquiries only</span>
      <WhatsAppIcon size={30} />
    </a>
  );
}

export default WhatsAppButton;
