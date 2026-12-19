import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import PageReorder from '../components/pdf/PageReorder';
import { mergePdfs, parseApiError } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function MergePDF() {
  const tool = getToolById('merge');
  const [files, setFiles] = useState([]);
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

  const handleRemove = (indexToRemove) => {
    clearResult();
    setFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleSubmit = async () => {
    if (files.length < 2) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await mergePdfs(files);
      setResult({
        ...output,
        details: `Merged ${files.length} PDF documents into a single file.`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to merge PDFs.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      showFileList={false}
      uploaderTitle="Drop multiple PDF files here or click to browse"
      uploaderHelper="Select 2 or more PDF files (up to 50 MB each)"
      previewTitle="2. Reorder & Manage PDFs"
      previewBadge="Drag & Drop"
      previewPanel={
        <PageReorder
          files={files}
          onReorder={(next) => {
            clearResult();
            setFiles(next);
          }}
          onRemove={handleRemove}
        />
      }
      actionLabel="Merge PDFs"
      canSubmit={files.length >= 2}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-3 text-xs text-slate-600">
          <p>
            Drag files using the grip handle to set the exact order in which pages will be merged.
          </p>
          <div className="rounded-xl bg-cream border border-sage/20 p-3 flex items-center justify-between">
            <span className="font-medium text-slate-700">Selected PDFs</span>
            <span className="font-bold text-forest">{files.length}</span>
          </div>
          {files.length === 1 && (
            <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Upload at least 2 PDF files to merge them together.
            </p>
          )}
        </div>
      }
    />
  );
}

export default MergePDF;
