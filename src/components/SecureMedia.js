import { useEffect, useState } from 'react';
import { createSecureFileObjectUrl } from '../api/files';

function SecureMedia({
  path,
  alt = '',
  as = 'img',
  className = '',
  title = '',
}) {
  const [objectUrl, setObjectUrl] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    let createdUrl = '';

    async function loadMedia() {
      if (!path) {
        setObjectUrl('');
        setError('');
        return;
      }

      if (/^(blob:|data:)/i.test(path)) {
        setObjectUrl(path);
        setError('');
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
          setError(loadError.message || 'Unable to load file');
        }
      }
    }

    loadMedia();

    return () => {
      cancelled = true;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [path]);

  if (error) {
    return <p className="admin-review-note">{error}</p>;
  }

  if (!objectUrl) {
    return <p className="admin-review-note">Loading secure file...</p>;
  }

  if (as === 'iframe') {
    return (
      <iframe
        src={objectUrl}
        title={title || alt || 'Secure document'}
        className={className}
      />
    );
  }

  return <img src={objectUrl} alt={alt} className={className} />;
}

export default SecureMedia;
