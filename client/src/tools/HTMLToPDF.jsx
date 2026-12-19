import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { htmlToPdf, parseApiError } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

const DEFAULT_MD = `# PDFusion Document

Write or paste **Markdown** or **HTML** content here.

- Clean headings and paragraphs
- Lists, tables, and safe links
- Sanitized server-side before conversion

| Feature | Status |
| --- | --- |
| Markdown parsing | Supported |
| HTML sanitization | Enabled |
| External resource blocking | Enabled |
`;

const DEFAULT_HTML = `<h1>PDFusion Report</h1>
<p>Paste your <strong>HTML</strong> markup here. Unsafe tags and external resources are automatically stripped.</p>
<ul>
  <li>Headings, paragraphs, and lists</li>
  <li>Formatted tables and hyperlinks</li>
</ul>`;

function HTMLToPDF() {
  const tool = getToolById('html-to-pdf');
  const [mode, setMode] = useState('markdown');
  const [content, setContent] = useState(DEFAULT_MD);
  const [pageSize, setPageSize] = useState('A4');
  const [orientation, setOrientation] = useState('portrait');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => {
    return () => {
      if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    };
  }, [result]);

  const clearResult = () => {
    if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    setResult(null);
    setError(null);
  };

  const canSubmit = content.trim().length > 0;

  const handleModeChange = (nextMode) => {
    if (nextMode === mode) return;
    clearResult();
    setMode(nextMode);
    if (nextMode === 'html' && content === DEFAULT_MD) {
      setContent(DEFAULT_HTML);
    } else if (nextMode === 'markdown' && content === DEFAULT_HTML) {
      setContent(DEFAULT_MD);
    }
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await htmlToPdf({ content, mode, pageSize, orientation });
      setResult({
        ...output,
        details: `Rendered sanitized ${mode.toUpperCase()} content as a ${orientation} ${pageSize} PDF.`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to generate PDF from content.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setMode('markdown');
    setContent(DEFAULT_MD);
    setPageSize('A4');
    setOrientation('portrait');
  };

  return (
    <ToolPageLayout
      tool={tool}
      showUploader={false}
      previewTitle="HTML / Markdown Editor"
      previewBadge="Sanitized Render"
      actionLabel="Generate PDF"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      previewPanel={
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            {['markdown', 'html'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => handleModeChange(tab)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold uppercase transition-colors ${
                  mode === tab
                    ? 'bg-forest text-white'
                    : 'bg-pale-sage text-forest hover:bg-sage/25'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <textarea
            rows={14}
            value={content}
            onChange={(e) => {
              clearResult();
              setContent(e.target.value);
            }}
            placeholder={mode === 'markdown' ? 'Enter Markdown content...' : 'Enter HTML content...'}
            className="w-full rounded-xl border border-sage/30 bg-cream/60 p-4 font-mono text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
          />
        </div>
      }
      settingsPanel={
        <div className="space-y-4">
          <div>
            <label htmlFor="html-page-size" className="block text-xs font-semibold text-slate-700 mb-1">
              Page Size
            </label>
            <select
              id="html-page-size"
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            >
              <option value="A4">A4</option>
              <option value="Letter">Letter</option>
              <option value="Legal">Legal</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Orientation</label>
            <div className="grid grid-cols-2 gap-2">
              {['portrait', 'landscape'].map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setOrientation(opt)}
                  className={`py-2 rounded-xl text-xs font-semibold border capitalize transition-colors ${
                    orientation === opt
                      ? 'bg-forest text-white border-forest'
                      : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-500 leading-relaxed">
            HTML input is sanitized server-side with Bleach and external resource loading is blocked
            before PDF generation.
          </p>
        </div>
      }
    />
  );
}

export default HTMLToPDF;
