import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { usePDF } from '../hooks/usePDF';
import { getToolById } from '../utils/toolsConfig';

function MetadataPDF() {
  const tool = getToolById('metadata');
  const [files, setFiles] = useState([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [keywords, setKeywords] = useState('');

  const { metadata } = usePDF(files[0] || null);

  useEffect(() => {
    if (metadata) {
      setTitle(metadata.title || '');
      setAuthor(metadata.author || '');
      setSubject(metadata.subject || '');
      setKeywords(metadata.keywords || '');
    }
  }, [metadata]);

  const handleFilesChange = (nextFiles) => {
    setFiles(nextFiles);
    if (nextFiles.length === 0) {
      setTitle('');
      setAuthor('');
      setSubject('');
      setKeywords('');
    }
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={handleFilesChange}
      uploaderTitle="Drop one PDF document to inspect or edit metadata"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Save Metadata"
      canSubmit={files.length === 1}
      onReset={() => {
        setFiles([]);
        setTitle('');
        setAuthor('');
        setSubject('');
        setKeywords('');
      }}
      settingsPanel={
        <div className="space-y-3">
          {metadata && (
            <p className="text-[11px] font-medium text-forest bg-pale-sage border border-sage/25 rounded-lg px-3 py-2">
              Existing PDF metadata loaded into fields below.
            </p>
          )}
          <div>
            <label htmlFor="meta-title" className="block text-xs font-semibold text-slate-700 mb-1">
              Title
            </label>
            <input
              id="meta-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
          <div>
            <label htmlFor="meta-author" className="block text-xs font-semibold text-slate-700 mb-1">
              Author
            </label>
            <input
              id="meta-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="Author name"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
          <div>
            <label htmlFor="meta-subject" className="block text-xs font-semibold text-slate-700 mb-1">
              Subject
            </label>
            <input
              id="meta-subject"
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Document subject"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
          <div>
            <label htmlFor="meta-keywords" className="block text-xs font-semibold text-slate-700 mb-1">
              Keywords
            </label>
            <input
              id="meta-keywords"
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="comma, separated, keywords"
              className="w-full px-3 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
        </div>
      }
    />
  );
}

export default MetadataPDF;
