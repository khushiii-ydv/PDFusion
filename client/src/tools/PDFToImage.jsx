import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { parseApiError, pdfToImages } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function PDFToImage() {
  const tool = getToolById('pdf-to-images');
  const [files, setFiles] = useState([]);
  const [format, setFormat] = useState('png');
  const [dpi, setDpi] = useState(200);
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

  const canSubmit = files.length === 1;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await pdfToImages(files[0], { format, dpi });
      const pages = output.headers?.['x-pdfusion-pages'];
      setResult({
        ...output,
        details: pages
          ? `Rendered ${pages} page${pages === '1' ? '' : 's'} as ${format.toUpperCase()} (${dpi} DPI) inside a ZIP archive.`
          : `All pages rendered as ${format.toUpperCase()} (${dpi} DPI).`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to render PDF pages as images.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setFormat('png');
    setDpi(200);
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop one PDF document to render as images"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Convert to Images (ZIP)"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Output Format</label>
            <div className="grid grid-cols-2 gap-2">
              {['png', 'jpg'].map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`py-2 rounded-xl text-xs font-semibold border uppercase transition-colors ${
                    format === fmt
                      ? 'bg-forest text-white border-forest'
                      : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="pdf-img-dpi" className="block text-xs font-semibold text-slate-700 mb-1">
              Resolution (DPI)
            </label>
            <select
              id="pdf-img-dpi"
              value={dpi}
              onChange={(e) => setDpi(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            >
              <option value={150}>150 DPI (Standard)</option>
              <option value={200}>200 DPI (High)</option>
              <option value={300}>300 DPI (Print Quality)</option>
            </select>
          </div>
        </div>
      }
    />
  );
}

export default PDFToImage;
