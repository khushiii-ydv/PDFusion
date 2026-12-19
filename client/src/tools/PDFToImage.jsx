import { useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { getToolById } from '../utils/toolsConfig';

function PDFToImage() {
  const tool = getToolById('pdf-to-images');
  const [files, setFiles] = useState([]);
  const [format, setFormat] = useState('png');
  const [dpi, setDpi] = useState(200);

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={setFiles}
      uploaderTitle="Drop one PDF document to render as images"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Convert to Images (ZIP)"
      canSubmit={files.length === 1}
      onReset={() => {
        setFiles([]);
        setFormat('png');
        setDpi(200);
      }}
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
