import { useCallback, useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import PageSelector from '../components/pdf/PageSelector';
import { parseApiError, removePages } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function RemovePages() {
  const tool = getToolById('remove-pages');
  const [files, setFiles] = useState([]);
  const [selectedPages, setSelectedPages] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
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
  };

  const handleNumPagesLoaded = useCallback((count) => {
    setTotalPages(count);
  }, []);

  const removingAll = totalPages > 0 && selectedPages.length >= totalPages;
  const canSubmit = files.length === 1 && selectedPages.length > 0 && !removingAll;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await removePages(files[0], selectedPages);
      setResult({
        ...output,
        details: `Removed ${selectedPages.length} ${
          selectedPages.length === 1 ? 'page' : 'pages'
        } from the document.`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to remove pages.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setSelectedPages([]);
    setTotalPages(0);
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={handleFilesChange}
      uploaderTitle="Drop one PDF document to remove pages"
      uploaderHelper="Supported format: PDF up to 50 MB"
      previewTitle="2. Select Pages to Remove"
      previewBadge="Visual Selection"
      previewPanel={
        <PageSelector
          file={files[0] || null}
          selectedPages={selectedPages}
          onSelectionChange={(pages) => {
            clearResult();
            setSelectedPages(pages);
          }}
          onNumPagesLoaded={handleNumPagesLoaded}
          helperMessage="Click thumbnails to mark for removal"
        />
      }
      actionLabel="Remove Selected Pages"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-3 text-xs">
          <div className="rounded-xl bg-cream border border-sage/20 p-3 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-700">Selected to remove</span>
              <span className="font-bold text-forest">{selectedPages.length}</span>
            </div>
            {totalPages > 0 && (
              <div className="flex items-center justify-between text-slate-500">
                <span>Remaining pages</span>
                <span className="font-semibold text-slate-700">
                  {Math.max(0, totalPages - selectedPages.length)}
                </span>
              </div>
            )}
          </div>

          {selectedPages.length > 0 && (
            <p className="text-[11px] text-slate-600 break-words">
              Pages: <span className="font-semibold text-forest">{selectedPages.join(', ')}</span>
            </p>
          )}

          {removingAll && (
            <p className="text-[11px] text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              You cannot remove every page from a PDF. Keep at least 1 page.
            </p>
          )}
        </div>
      }
    />
  );
}

export default RemovePages;
