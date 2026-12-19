import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { parseApiError, unlockPdf } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function UnlockPDF() {
  const tool = getToolById('unlock');
  const [files, setFiles] = useState([]);
  const [password, setPassword] = useState('');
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

  const canSubmit = files.length === 1 && password.length > 0;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await unlockPdf(files[0], password);
      setPassword('');
      setResult({
        ...output,
        details: 'Password protection removed successfully.',
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to unlock PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setPassword('');
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop a password-protected PDF to unlock"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Unlock PDF"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-3">
          <div>
            <label htmlFor="unlock-pass" className="block text-xs font-semibold text-slate-700 mb-1">
              Current PDF Password
            </label>
            <input
              id="unlock-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter document password"
              className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Requires the valid document password to decrypt. Passwords are never stored or logged.
          </p>
        </div>
      }
    />
  );
}

export default UnlockPDF;
