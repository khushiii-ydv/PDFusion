import { useEffect, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export function usePDF(file) {
  const [pdfDoc, setPdfDoc] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [metadata, setMetadata] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    let activeDoc = null;

    if (!file) {
      setPdfDoc(null);
      setNumPages(0);
      setMetadata(null);
      setLoading(false);
      setError(null);
      return undefined;
    }

    const loadDocument = async () => {
      setLoading(true);
      setError(null);
      setPdfDoc(null);
      setNumPages(0);
      setMetadata(null);

      try {
        const buffer = await file.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: buffer });
        const doc = await loadingTask.promise;

        if (cancelled) {
          await doc.destroy();
          return;
        }

        activeDoc = doc;
        setPdfDoc(doc);
        setNumPages(doc.numPages);

        try {
          const meta = await doc.getMetadata();
          if (!cancelled && meta?.info) {
            setMetadata({
              title: meta.info.Title || '',
              author: meta.info.Author || '',
              subject: meta.info.Subject || '',
              keywords: meta.info.Keywords || '',
            });
          }
        } catch {
          // Metadata reading is optional for previewing pages
        }
      } catch (err) {
        if (!cancelled) {
          if (err?.name === 'PasswordException') {
            setError('This PDF is password-protected. Preview is locked until decrypted.');
          } else {
            setError(err?.message || 'Unable to render this PDF file. It may be corrupted.');
          }
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadDocument();

    return () => {
      cancelled = true;
      if (activeDoc) {
        activeDoc.destroy().catch(() => {});
      }
    };
  }, [file]);

  return { pdfDoc, numPages, metadata, loading, error };
}

export default usePDF;
