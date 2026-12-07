import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';

pdfjsLib.GlobalWorkerOptions.workerSrc = `${process.env.PUBLIC_URL || ''}/pdf.worker.min.js`;

const CERTIFICATE_URL = `${process.env.PUBLIC_URL || ''}/namfisa-certificate.pdf`;

function NamfisaCertificate() {
  const viewerRef = useRef(null);
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    let cancelled = false;
    const viewer = viewerRef.current;

    async function renderCertificate() {
      if (!viewer) {
        return;
      }

      viewer.replaceChildren();

      try {
        const response = await fetch(CERTIFICATE_URL);

        if (!response.ok) {
          throw new Error('Certificate file is unavailable');
        }

        const data = await response.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({
          data,
          disableRange: true,
          disableStream: true,
        }).promise;

        if (cancelled) {
          return;
        }

        for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
          const page = await pdf.getPage(pageNumber);
          const baseViewport = page.getViewport({ scale: 1 });
          const availableWidth = Math.max(viewer.clientWidth - 24, 280);
          const scale = Math.min(availableWidth / baseViewport.width, 1.6);
          const viewport = page.getViewport({ scale });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d', { alpha: false });

          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.className = 'namfisa-certificate-page';
          canvas.setAttribute('draggable', 'false');
          canvas.addEventListener('contextmenu', (event) => event.preventDefault());
          canvas.addEventListener('dragstart', (event) => event.preventDefault());

          viewer.appendChild(canvas);
          await page.render({ canvasContext: context, viewport }).promise;

          if (cancelled) {
            return;
          }
        }

        setStatus('ready');
      } catch {
        if (!cancelled) {
          setStatus('error');
        }
      }
    }

    renderCertificate();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="namfisa-certificate" aria-labelledby="namfisa-certificate-title">
      <div className="section-intro">
        <h2 id="namfisa-certificate-title">NAMFISA Certification</h2>
        <p>View our NAMFISA certificate. This document is for on-screen viewing only.</p>
      </div>

      <div
        className="namfisa-certificate-viewer"
        ref={viewerRef}
        onContextMenu={(event) => event.preventDefault()}
        role="region"
        aria-label="NAMFISA certificate viewer"
      />

      {status === 'loading' && <p className="namfisa-certificate-status">Loading certificate...</p>}
      {status === 'error' && (
        <p className="namfisa-certificate-status">Unable to display the NAMFISA certificate right now.</p>
      )}
    </section>
  );
}

export default NamfisaCertificate;
