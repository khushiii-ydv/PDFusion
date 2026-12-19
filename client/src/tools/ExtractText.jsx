import { useState } from 'react';
import { Check, Copy, Download, AlertTriangle } from 'lucide-react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { extractText, parseApiError } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function ExtractText() {
  const tool = getToolById('extract-text');
  const [files, setFiles] = useState([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [extracted, setExtracted] = useState(null);
  const [copied, setCopied] = useState(false);

  const canSubmit = files.length === 1;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    setError(null);
    setExtracted(null);
    setCopied(false);

    try {
      const data = await extractText(files[0]);
      setExtracted(data);
    } catch (err) {
      setError(await parseApiError(err, 'Failed to extract text from PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCopy = async () => {
    if (!extracted?.text) return;
    try {
      await navigator.clipboard.writeText(extracted.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Unable to copy text to clipboard.');
    }
  };

  const handleDownloadTxt = () => {
    if (!extracted?.text) return;
    const baseName = (files[0]?.name || 'extracted').replace(/\.pdf$/i, '');
    const blob = new Blob([extracted.text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${baseName}_text.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFiles([]);
    setError(null);
    setExtracted(null);
    setCopied(false);
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        setFiles(next);
        setError(null);
        setExtracted(null);
        setCopied(false);
      }}
      uploaderTitle="Drop one PDF document to extract text"
      uploaderHelper="Supported format: PDF up to 50 MB"
      previewTitle="2. Extracted Text Output"
      previewBadge={extracted && !extracted.is_scanned ? `${extracted.character_count} chars` : undefined}
      actionLabel="Extract Text"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      onReset={handleReset}
      previewPanel={
        <div className="space-y-3">
          {extracted?.is_scanned && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-800">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{extracted.message}</span>
            </div>
          )}

          {extracted && !extracted.is_scanned && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-forest">{extracted.message}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-pale-sage text-forest text-xs font-semibold hover:bg-sage/25 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy Text'}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadTxt}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-forest text-white text-xs font-semibold hover:bg-forest/90 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download .txt
                </button>
              </div>
            </div>
          )}

          <textarea
            readOnly
            rows={12}
            value={extracted?.text || ''}
            placeholder="Upload a PDF and click Extract Text to view selectable content here."
            className="w-full rounded-xl border border-sage/30 bg-cream/60 p-4 font-mono text-xs text-slate-800 focus:outline-none"
          />
        </div>
      }
      settingsPanel={
        <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
          <p>
            Extracts selectable text layer page by page using PyMuPDF so you can copy it or save it
            as a <code className="text-forest">.txt</code> file.
          </p>
          {extracted && (
            <div className="rounded-xl bg-cream border border-sage/20 p-3 space-y-1">
              <div className="flex justify-between">
                <span>Pages scanned</span>
                <span className="font-bold text-forest">{extracted.page_count}</span>
              </div>
              <div className="flex justify-between">
                <span>Characters found</span>
                <span className="font-bold text-forest">{extracted.character_count}</span>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}

export default ExtractText;
