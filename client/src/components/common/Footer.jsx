import { Link } from 'react-router-dom';
import { FileText, ShieldCheck } from 'lucide-react';

function Footer() {
  return (
    <footer className="bg-white border-t border-sage/20 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2 space-y-3">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-forest flex items-center justify-center text-cream">
                <FileText className="w-4 h-4" />
              </div>
              <span className="text-lg font-bold text-forest">PDFusion</span>
            </Link>
            <p className="text-sm text-slate-600 max-w-md leading-relaxed">
              An all-in-one PDF workspace to merge, split, edit, convert, compress, and secure your
              documents cleanly in one centralized platform.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-medium text-forest bg-pale-sage px-3 py-1.5 rounded-full">
              <ShieldCheck className="w-3.5 h-3.5" />
              Secure local processing with automatic file cleanup
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-sage mb-3">
              Popular Tools
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/tools/merge" className="hover:text-forest transition-colors">
                  Merge PDF
                </Link>
              </li>
              <li>
                <Link to="/tools/split" className="hover:text-forest transition-colors">
                  Split PDF
                </Link>
              </li>
              <li>
                <Link to="/tools/compress" className="hover:text-forest transition-colors">
                  Compress PDF
                </Link>
              </li>
              <li>
                <Link to="/tools/protect" className="hover:text-forest transition-colors">
                  Protect PDF
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-sage mb-3">
              Platform
            </h4>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link to="/dashboard" className="hover:text-forest transition-colors">
                  All PDF Tools
                </Link>
              </li>
              <li>
                <Link to="/history" className="hover:text-forest transition-colors">
                  Processing History
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-forest transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-forest transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-sage/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} PDFusion. All rights reserved.</p>
          <p>Built with React, Tailwind CSS, FastAPI &amp; Python PDF Libraries.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
