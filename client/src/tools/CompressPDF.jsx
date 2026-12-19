import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { compressPdf, parseApiError } from '../services/pdfService';
import { formatFileSize } from '../utils/formatFileSize';
import { getToolById } from '../utils/toolsConfig';

const LEVELS = [
  { id: 'low', label: 'Low Compression', hint: 'Best visual quality, modest size reduction' },
  { id: 'medium', label: 'Medium Compression', hint: 'Balanced file size and clarity' },
  { id: 'high', label: 'High Compression', hint: 'Smallest file size for quick sharing' },
];

function CompressPDF() {
  const tool = getToolById('compress');
  const [files, setFiles] = useState([]);
  const [level, setLevel] = useState('medium');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    return () => {
      if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    };
  }, [result]);

  const clearResult = () => {
    if (result?.downloadUrl) URL.revokeObjectURL(result.downloadUrl);
    setResult(null);
    setStats(null);
    setError(null);
  };

  const canSubmit = files.length === 1;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await compressPdf(files[0], level);
      const originalSize = Number(output.headers?.['x-pdfusion-original-size'] || files[0].size);
      const compressedSize = Number(output.headers?.['x-pdfusion-compressed-size'] || output.fileSize);
      const reductionPct = Number(output.headers?.['x-pdfusion-reduction-pct'] || 0);
      const wasReduced = output.headers?.['x-pdfusion-was-reduced'] === 'true';

      setStats({ originalSize, compressedSize, reductionPct, wasReduced });
      setResult({
        ...output,
        details: wasReduced
          ? `Reduced from ${formatFileSize(originalSize)} to ${formatFileSize(compressedSize)} (${reductionPct}% smaller).`
          : `Already optimized (${formatFileSize(originalSize)}). Returned original file because re-compression would not reduce size.`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to compress PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setLevel('medium');
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop one PDF document to compress"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Compress PDF"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div className="space-y-2.5">
            <label className="block text-xs font-semibold text-slate-700">Compression Level</label>
            {LEVELS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  clearResult();
                  setLevel(item.id);
                }}
                className={`w-full text-left p-3 rounded-xl border transition-colors ${
                  level === item.id
                    ? 'bg-pale-sage border-forest text-forest'
                    : 'bg-white border-sage/25 text-slate-700 hover:bg-cream'
                }`}
              >
                <p className="text-xs font-semibold">{item.label}</p>
                <p className="text-[11px] opacity-80 mt-0.5">{item.hint}</p>
              </button>
            ))}
          </div>

          {stats && (
            <div className="rounded-xl bg-cream border border-sage/20 p-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Original size</span>
                <span className="font-semibold text-slate-900">
                  {formatFileSize(stats.originalSize)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Output size</span>
                <span className="font-semibold text-forest">
                  {formatFileSize(stats.compressedSize)}
                </span>
              </div>
              <div className="flex justify-between pt-1 border-t border-sage/15">
                <span className="text-slate-600">Reduction</span>
                <span className="font-bold text-forest">
                  {stats.wasReduced ? `-${stats.reductionPct}%` : '0% (No smaller)'}
                </span>
              </div>
            </div>
          )}
        </div>
      }
    />
  );
}

export default CompressPDF;
