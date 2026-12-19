import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { applyWatermark, parseApiError } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function AddWatermark() {
  const tool = getToolById('watermark');
  const [files, setFiles] = useState([]);
  const [watermarkType, setWatermarkType] = useState('text');
  const [text, setText] = useState('CONFIDENTIAL');
  const [watermarkImage, setWatermarkImage] = useState(null);
  const [opacity, setOpacity] = useState(30);
  const [position, setPosition] = useState('center');
  const [rotation, setRotation] = useState(45);
  const [pageScope, setPageScope] = useState('all');
  const [selectedPages, setSelectedPages] = useState('');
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

  const hasContent =
    watermarkType === 'text' ? text.trim().length > 0 : Boolean(watermarkImage);
  const hasPages = pageScope === 'all' || selectedPages.trim().length > 0;
  const canSubmit = files.length === 1 && hasContent && hasPages;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await applyWatermark(files[0], {
        watermarkType,
        text,
        image: watermarkImage,
        opacity,
        position,
        rotation,
        pageScope,
        pages: selectedPages,
      });
      setResult({
        ...output,
        details: `${
          watermarkType === 'text' ? 'Text' : 'Image'
        } watermark applied (${opacity}% opacity, ${rotation}°).`,
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to apply watermark.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setWatermarkType('text');
    setText('CONFIDENTIAL');
    setWatermarkImage(null);
    setOpacity(30);
    setPosition('center');
    setRotation(45);
    setPageScope('all');
    setSelectedPages('');
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop one PDF document to watermark"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Apply Watermark"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                clearResult();
                setWatermarkType('text');
              }}
              className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                watermarkType === 'text'
                  ? 'bg-forest text-white border-forest'
                  : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
              }`}
            >
              Text Watermark
            </button>
            <button
              type="button"
              onClick={() => {
                clearResult();
                setWatermarkType('image');
              }}
              className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                watermarkType === 'image'
                  ? 'bg-forest text-white border-forest'
                  : 'bg-white text-slate-700 border-sage/30 hover:bg-pale-sage'
              }`}
            >
              Image Watermark
            </button>
          </div>

          {watermarkType === 'text' ? (
            <div>
              <label htmlFor="wm-text" className="block text-xs font-semibold text-slate-700 mb-1">
                Watermark Text
              </label>
              <input
                id="wm-text"
                type="text"
                value={text}
                onChange={(e) => {
                  clearResult();
                  setText(e.target.value);
                }}
                className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
          ) : (
            <div>
              <label htmlFor="wm-image" className="block text-xs font-semibold text-slate-700 mb-1">
                Watermark Image (PNG/JPG)
              </label>
              <input
                id="wm-image"
                type="file"
                accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                onChange={(e) => {
                  clearResult();
                  setWatermarkImage(e.target.files?.[0] || null);
                }}
                className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-pale-sage file:text-forest file:font-semibold"
              />
              {watermarkImage && (
                <p className="text-[11px] text-forest mt-1 truncate">
                  Selected: {watermarkImage.name}
                </p>
              )}
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-700 mb-1">
              <label htmlFor="wm-opacity">Opacity</label>
              <span className="text-forest">{opacity}%</span>
            </div>
            <input
              id="wm-opacity"
              type="range"
              min={5}
              max={100}
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-full accent-forest"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="wm-position" className="block text-xs font-semibold text-slate-700 mb-1">
                Position
              </label>
              <select
                id="wm-position"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              >
                <option value="center">Center</option>
                <option value="top-left">Top Left</option>
                <option value="top-right">Top Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-right">Bottom Right</option>
              </select>
            </div>
            <div>
              <label htmlFor="wm-rotation" className="block text-xs font-semibold text-slate-700 mb-1">
                Rotation (°)
              </label>
              <input
                id="wm-rotation"
                type="number"
                min={-180}
                max={180}
                value={rotation}
                onChange={(e) => setRotation(Number(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
          </div>

          <div>
            <label htmlFor="wm-scope" className="block text-xs font-semibold text-slate-700 mb-1">
              Pages
            </label>
            <select
              id="wm-scope"
              value={pageScope}
              onChange={(e) => setPageScope(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            >
              <option value="all">All Pages</option>
              <option value="selected">Selected Pages</option>
            </select>
          </div>

          {pageScope === 'selected' && (
            <div>
              <label htmlFor="wm-pages" className="block text-xs font-semibold text-slate-700 mb-1">
                Target Page Ranges
              </label>
              <input
                id="wm-pages"
                type="text"
                value={selectedPages}
                onChange={(e) => setSelectedPages(e.target.value)}
                placeholder="e.g. 1-2, 4"
                className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
              />
            </div>
          )}
        </div>
      }
    />
  );
}

export default AddWatermark;
