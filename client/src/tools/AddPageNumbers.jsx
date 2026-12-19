import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { addPageNumbers, parseApiError } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function AddPageNumbers() {
  const tool = getToolById('page-numbers');
  const [files, setFiles] = useState([]);
  const [startPage, setStartPage] = useState(1);
  const [startNumber, setStartNumber] = useState(1);
  const [position, setPosition] = useState('bottom-center');
  const [fontSize, setFontSize] = useState(11);
  const [format, setFormat] = useState('number');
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
      const output = await addPageNumbers(files[0], {
        startPage,
        startNumber,
        position,
        fontSize,
        numberFormat: format,
      });
      setResult({
        ...output,
        details: `Page numbers applied starting from page ${startPage} (${position}).`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to add page numbers.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setStartPage(1);
    setStartNumber(1);
    setPosition('bottom-center');
    setFontSize(11);
    setFormat('number');
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop one PDF document to add page numbers"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Add Page Numbers"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="start-page" className="block text-xs font-semibold text-slate-700 mb-1">
                Start From Page
              </label>
              <input
                id="start-page"
                type="number"
                min={1}
                value={startPage}
                onChange={(e) => setStartPage(Number(e.target.value) || 1)}
                className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
            <div>
              <label htmlFor="start-value" className="block text-xs font-semibold text-slate-700 mb-1">
                First Number
              </label>
              <input
                id="start-value"
                type="number"
                min={0}
                value={startNumber}
                onChange={(e) => setStartNumber(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
          </div>

          <div>
            <label htmlFor="number-position" className="block text-xs font-semibold text-slate-700 mb-1">
              Position
            </label>
            <select
              id="number-position"
              value={position}
              onChange={(e) => setPosition(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            >
              <option value="top-left">Top Left</option>
              <option value="top-center">Top Center</option>
              <option value="top-right">Top Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="font-size" className="block text-xs font-semibold text-slate-700 mb-1">
                Font Size (pt)
              </label>
              <input
                id="font-size"
                type="number"
                min={6}
                max={72}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value) || 11)}
                className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
            <div>
              <label htmlFor="number-format" className="block text-xs font-semibold text-slate-700 mb-1">
                Format
              </label>
              <select
                id="number-format"
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              >
                <option value="number">1, 2, 3</option>
                <option value="page-n">Page 1</option>
                <option value="n-of-total">1 of N</option>
              </select>
            </div>
          </div>
        </div>
      }
    />
  );
}

export default AddPageNumbers;
