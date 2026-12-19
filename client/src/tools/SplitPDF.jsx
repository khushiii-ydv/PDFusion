import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { parseApiError, splitPdf } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function SplitPDF() {
  const tool = getToolById('split');
  const [files, setFiles] = useState([]);
  const [mode, setMode] = useState('ranges');
  const [ranges, setRanges] = useState('1-3, 5');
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

  const canSubmit = files.length === 1 && (mode === 'every' || ranges.trim().length > 0);

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await splitPdf(files[0], { mode, ranges });
      setResult({
        ...output,
        details: output.filename.endsWith('.zip')
          ? 'Multiple split documents packaged into a ZIP archive.'
          : 'Extracted range saved as a standalone PDF.',
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to split PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setMode('ranges');
    setRanges('1-3, 5');
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop one PDF document to split"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel={mode === 'every' ? 'Split All Pages (ZIP)' : 'Split PDF'}
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">Split Mode</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  clearResult();
                  setMode('ranges');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  mode === 'ranges'
                    ? 'bg-forest text-white border-forest'
                    : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                }`}
              >
                Custom Ranges
              </button>
              <button
                type="button"
                onClick={() => {
                  clearResult();
                  setMode('every');
                }}
                className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                  mode === 'every'
                    ? 'bg-forest text-white border-forest'
                    : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                }`}
              >
                Every Page
              </button>
            </div>
          </div>

          {mode === 'ranges' && (
            <div>
              <label htmlFor="split-ranges" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Page Ranges
              </label>
              <input
                id="split-ranges"
                type="text"
                value={ranges}
                onChange={(e) => {
                  clearResult();
                  setRanges(e.target.value);
                }}
                placeholder="e.g. 1-3, 5, 7-9"
                className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Separate ranges with commas. Multiple outputs are packaged as a ZIP file.
              </p>
            </div>
          )}
        </div>
      }
    />
  );
}

export default SplitPDF;
