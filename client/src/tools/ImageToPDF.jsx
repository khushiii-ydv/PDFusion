import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import PageReorder from '../components/pdf/PageReorder';
import { imagesToPdf, parseApiError } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function ImageToPDF() {
  const tool = getToolById('images-to-pdf');
  const [files, setFiles] = useState([]);
  const [orientation, setOrientation] = useState('portrait');
  const [margin, setMargin] = useState('small');
  const [pageSize, setPageSize] = useState('A4');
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
    if (files.length === 0) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await imagesToPdf(files, { orientation, margin, pageSize });
      setResult({
        ...output,
        details: `Combined ${files.length} ${
          files.length === 1 ? 'image' : 'images'
        } into a ${orientation} ${pageSize} PDF.`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to convert images to PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setOrientation('portrait');
    setMargin('small');
    setPageSize('A4');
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
      uploaderTitle="Drop JPG or PNG images here or click to browse"
      uploaderHelper="Supported formats: JPG, JPEG, PNG up to 50 MB each"
      previewTitle="2. Image Previews & Order"
      previewBadge="Drag & Drop"
      previewPanel={
        <PageReorder
          files={files}
          onReorder={(next) => {
            clearResult();
            setFiles(next);
          }}
          onRemove={handleRemove}
          showImagePreviews
        />
      }
      actionLabel="Convert to PDF"
      canSubmit={files.length > 0}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div>
            <label htmlFor="img-page-size" className="block text-xs font-semibold text-slate-700 mb-1">
              Page Size
            </label>
            <select
              id="img-page-size"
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Page Margin</label>
            <div className="grid grid-cols-3 gap-2">
              {['none', 'small', 'medium'].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMargin(m)}
                  className={`py-2 rounded-xl text-xs font-semibold border capitalize transition-colors ${
                    margin === m
                      ? 'bg-forest text-white border-forest'
                      : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-cream border border-sage/20 p-3 flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700">Images queued</span>
            <span className="font-bold text-forest">{files.length}</span>
          </div>
        </div>
      }
    />
  );
}

export default ImageToPDF;
