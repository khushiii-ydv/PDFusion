import { Loader2 } from 'lucide-react';

function LoadingSpinner({ label = 'Processing...', size = 'md' }) {
  const iconSize = size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-7 h-7' : 'w-5 h-5';

  return (
    <div className="inline-flex items-center gap-2 text-forest">
      <Loader2 className={`${iconSize} animate-spin`} />
      {label && <span className="text-sm font-medium">{label}</span>}
    </div>
  );
}

export default LoadingSpinner;
