import { useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import PageReorder from '../components/pdf/PageReorder';
import { getToolById } from '../utils/toolsConfig';

function ImageToPDF() {
  const tool = getToolById('images-to-pdf');
  const [files, setFiles] = useState([]);
  const [orientation, setOrientation] = useState('portrait');
  const [margin, setMargin] = useState('small');

  const handleRemove = (indexToRemove) => {
    setFiles((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={setFiles}
      showFileList={false}
      uploaderTitle="Drop JPG or PNG images here or click to browse"
      uploaderHelper="Supported formats: JPG, JPEG, PNG up to 50 MB each"
      previewTitle="2. Image Previews & Order"
      previewBadge="Drag & Drop"
      previewPanel={
        <PageReorder
          files={files}
          onReorder={setFiles}
          onRemove={handleRemove}
          showImagePreviews
        />
      }
      actionLabel="Convert to PDF"
      canSubmit={files.length > 0}
      onReset={() => {
        setFiles([]);
        setOrientation('portrait');
        setMargin('small');
      }}
      settingsPanel={
        <div className="space-y-4">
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
