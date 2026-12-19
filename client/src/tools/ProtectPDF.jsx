import { useEffect, useState } from 'react';
import ToolPageLayout from '../components/tools/ToolPageLayout';
import { parseApiError, protectPdf } from '../services/pdfService';
import { getToolById } from '../utils/toolsConfig';

function ProtectPDF() {
  const tool = getToolById('protect');
  const [files, setFiles] = useState([]);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [allowPrint, setAllowPrint] = useState(true);
  const [allowCopy, setAllowCopy] = useState(false);
  const [allowModify, setAllowModify] = useState(false);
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

  const canSubmit = files.length === 1 && password.length > 0 && password === confirmPassword;

  const handleSubmit = async () => {
    if (!canSubmit) return;
    setIsProcessing(true);
    clearResult();
    try {
      const output = await protectPdf(files[0], {
        password,
        confirmPassword,
        allowPrint,
        allowCopy,
        allowModify,
      });
      setPassword('');
      setConfirmPassword('');
      setResult({
        ...output,
        details: 'PDF encrypted with AES-256 password protection and selected permissions.',
      });
    } catch (err) {
      setError(await parseApiError(err, 'Failed to protect PDF.'));
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReset = () => {
    clearResult();
    setFiles([]);
    setPassword('');
    setConfirmPassword('');
    setAllowPrint(true);
    setAllowCopy(false);
    setAllowModify(false);
  };

  return (
    <ToolPageLayout
      tool={tool}
      files={files}
      onFilesChange={(next) => {
        clearResult();
        setFiles(next);
      }}
      uploaderTitle="Drop one PDF document to encrypt"
      uploaderHelper="Supported format: PDF up to 50 MB"
      actionLabel="Protect PDF"
      canSubmit={canSubmit}
      onSubmit={handleSubmit}
      isProcessing={isProcessing}
      error={error}
      result={result}
      onReset={handleReset}
      settingsPanel={
        <div className="space-y-4">
          <div>
            <label htmlFor="protect-pass" className="block text-xs font-semibold text-slate-700 mb-1">
              Set Password
            </label>
            <input
              id="protect-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter encryption password"
              className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
          </div>

          <div>
            <label htmlFor="protect-confirm" className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm Password
            </label>
            <input
              id="protect-confirm"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter password"
              className="w-full px-3.5 py-2 rounded-xl border border-sage/30 text-sm focus:outline-none focus:ring-2 focus:ring-forest/30 focus:border-forest"
            />
            {confirmPassword && password !== confirmPassword && (
              <p className="text-[11px] text-red-600 mt-1">Passwords do not match.</p>
            )}
          </div>

          <div className="space-y-2 pt-1">
            <span className="block text-xs font-semibold text-slate-700">Permissions</span>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={allowPrint}
                onChange={(e) => setAllowPrint(e.target.checked)}
                className="accent-forest rounded"
              />
              Allow printing
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={allowCopy}
                onChange={(e) => setAllowCopy(e.target.checked)}
                className="accent-forest rounded"
              />
              Allow copying text &amp; images
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={allowModify}
                onChange={(e) => setAllowModify(e.target.checked)}
                className="accent-forest rounded"
              />
              Allow editing &amp; annotations
            </label>
          </div>

          <p className="text-[11px] text-slate-500">
            Passwords are used strictly in memory for encryption and are never logged or stored.
          </p>
        </div>
      }
    />
  );
}

export default ProtectPDF;
