import { useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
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

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={setFiles}
      uploaderTitle="Drop one PDF document to compress"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Compress PDF"
      canSubmit={files.length === 1}
      onReset={() => {
        setFiles([]);
        setLevel('medium');
      }}
      settingsPanel={
        <div className="space-y-2.5">
          <label className="block text-xs font-semibold text-slate-700">Compression Level</label>
          {LEVELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLevel(item.id)}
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
      }
    />
  );
}

export default CompressPDF;
