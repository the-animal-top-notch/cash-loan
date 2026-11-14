import { useEffect, useState } from 'react';
import { createSecureFileObjectUrl } from '../api/files';

function SecureDocumentPreview({ path, fileName, label, className = '' }) {
  const [objectUrl, setObjectUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let createdUrl = '';

    async function loadDocument() {
      if (!path) {
        setObjectUrl('');
        setError('');
        return;
      }

      if (/^(blob:|data:)/i.test(path)) {
        setObjectUrl(path);
        return;
      }

      try {
        const nextUrl = await createSecureFileObjectUrl(path);
        if (cancelled) {
          if (nextUrl) {
            URL.revokeObjectURL(nextUrl);
          }
          return;
        }

        createdUrl = nextUrl;
        setObjectUrl(nextUrl);
        setError('');
      } catch (loadError) {
        if (!cancelled) {
          setObjectUrl('');
          setError(loadError.message || 'Unable to load document');
        }
      }
    }

    loadDocument();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [path]);

  if (error) {
    return <p className="admin-review-doc-missing">{error}</p>;
  }

  if (!objectUrl) {
    return <p className="admin-review-note">Loading secure document...</p>;
  }

  return (
    <>
      <a
        href={objectUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="admin-action-link"
      >
        Open PDF
      </a>
      <iframe
        src={objectUrl}
        title={fileName || label || 'Secure document'}
        className={className || 'admin-review-doc-frame'}
      />
    </>
  );
}

export default SecureDocumentPreview;
