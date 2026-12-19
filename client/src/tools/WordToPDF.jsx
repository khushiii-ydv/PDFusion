import { useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { getToolById } from '../utils/toolsConfig';

function WordToPDF() {
  const tool = getToolById('word-to-pdf');
  const [files, setFiles] = useState([]);

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={setFiles}
      uploaderTitle="Drop a .docx or .txt file here or click to browse"
      uploaderHelper="Supported formats: DOCX, TXT up to 50 MB"
      actionLabel="Convert to PDF"
      canSubmit={files.length === 1}
      onReset={() => setFiles([])}
      settingsPanel={
        <p className="text-xs text-slate-600 leading-relaxed">
          Word documents (.docx) are converted using LibreOffice to preserve layout, while plain
          text (.txt) files are formatted cleanly onto PDF pages.
        </p>
      }
    />
  );
}

export default WordToPDF;
