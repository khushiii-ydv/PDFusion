import { useCallback, useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import PageSelector from '../components/pdf/PageSelector';
import { parseApiError, rotatePdf } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function RotatePDF() {
  const tool = getToolById('rotate');
  const [files, setFiles] = useState([]);
  const [selectedPages, setSelectedPages] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [pageRotations, setPageRotations] = useState({});
  const [angle, setAngle] = useState(90);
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

  const handleFilesChange = (nextFiles) => {
    clearResult();
    setFiles(nextFiles);
    setSelectedPages([]);
    setTotalPages(0);
    setPageRotations({});
  };

  const handleNumPagesLoaded = useCallback((count) => {
    setTotalPages(count);
  }, []);

  const applyRotation = (targetPages) => {
    if (targetPages.length === 0) return;
    clearResult();
    setPageRotations((prev) => {
      const next = { ...prev };
      for (const pageNum of targetPages) {
        next[pageNum] = ((next[pageNum] || 0) + angle) % 360;
      }
      return next;
    });
  };

  const rotatedEntries = Object.entries(pageRotations).filter(([, deg]) => deg % 360 !== 0);
  const rotatedCount = rotatedEntries.length;
  const canSubmit = files.length === 1 && rotatedCount > 0;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const payload = Object.fromEntries(rotatedEntries);
      const output = await rotatePdf(files[0], { rotations: payload });
      setResult({
        ...output,
        details: `Updated rotation on ${rotatedCount} ${
          rotatedCount === 1 ? 'page' : 'pages'
        }.`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to rotate PDF pages.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setSelectedPages([]);
    setTotalPages(0);
    setPageRotations({});
    setAngle(90);
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={handleFilesChange}
      uploaderTitle="Drop one PDF document to rotate pages"
      uploaderHelper="Supported format: PDF up to 50 MB"
      previewTitle="2. Select & Preview Rotated Pages"
      previewBadge="Live Orientation"
      previewPanel={
        <PageSelector
          file={files[0] || null}
          selectedPages={selectedPages}
          onSelectionChange={setSelectedPages}
          pageRotations={pageRotations}
          onNumPagesLoaded={handleNumPagesLoaded}
          helperMessage="Select pages then apply rotation"
        />
      }
      actionLabel="Save Rotated PDF"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Rotation Angle</label>
            <div className="grid grid-cols-3 gap-2">
              {[90, 180, 270].map((deg) => (
                <button
                  key={deg}
                  type="button"
                  onClick={() => setAngle(deg)}
                  className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                    angle === deg
                      ? 'bg-forest text-white border-forest'
                      : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                  }`}
                >
                  {deg}°
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={selectedPages.length === 0}
              onClick={() => applyRotation(selectedPages)}
              className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-pale-sage text-forest border border-sage/30 hover:bg-sage/25 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Rotate Selected ({selectedPages.length})
            </button>
            <button
              type="button"
              disabled={totalPages === 0}
              onClick={() =>
                applyRotation(Array.from({ length: totalPages }, (_, i) => i + 1))
              }
              className="w-full py-2 px-3 rounded-xl text-xs font-semibold bg-white text-slate-700 border border-sage/30 hover:bg-pale-sage disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5 transition-colors"
            >
              <RotateCw className="w-3.5 h-3.5" />
              Rotate All Pages ({totalPages})
            </button>
            {rotatedCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  clearResult();
                  setPageRotations({});
                }}
                className="w-full py-1.5 text-[11px] font-medium text-forest hover:underline"
              >
                Reset all rotations ({rotatedCount} modified)
              </button>
            )}
          </div>
        </div>
      }
    />
  );
}

export default RotatePDF;
