import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Layers,
  ShieldCheck,
  Zap,
  CheckCircle2,
  FileCheck,
  SlidersHorizontal,
} from 'lucide-react';
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';
import ToolGrid from '../components/dashboard/ToolGrid';
import { TOOLS } from '../utils/toolsConfig';

const HIGHLIGHTS = [
  {
    icon: Layers,
    title: 'All Essential PDF Tools in One Place',
    description:
      'Merge, split, rotate, watermark, convert, compress, sign, and secure documents from one unified workspace.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Visual Page & Format Controls',
    description:
      'Inspect thumbnails, reorder pages via drag-and-drop, pick compression presets, and customize page numbers.',
  },
  {
    icon: ShieldCheck,
    title: 'Privacy-First Document Handling',
    description:
      'Dedicated server-side validation, HTML sanitization, password encryption without logging, and temporary file cleanup.',
  },
];

const BENEFITS = [
  '16 specialized PDF & document conversion tools in a calm, distraction-free interface',
  'Dedicated FastAPI + Python PDF processing backend with async job support',
  'Responsive layout built for desktop, tablet, and mobile browsers',
  'Clear progress indicators, file validation, and downloadable PDF, image, TXT, and ZIP outputs',
];

function Home() {
  const featuredTools = TOOLS.filter((tool) => tool.featured);

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      <Navbar />

      <main className="flex-1">
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-pale-sage border border-sage/25 text-xs font-semibold text-forest">
                <Zap className="w-3.5 h-3.5 text-forest" />
                Calm, Reliable PDF Productivity Platform
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-900 tracking-tight leading-tight">
                Every PDF tool you need, organized in one{' '}
                <span className="text-forest">clean workspace</span>.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                PDFusion brings document merging, splitting, conversion, compression, and security
                together in a fast, modern toolkit designed for clarity and everyday productivity.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-forest text-white text-sm font-semibold hover:bg-forest/90 transition-colors shadow-sm"
                >
                  Explore PDF Tools
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/tools/merge"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-sage/30 text-forest text-sm font-semibold hover:bg-pale-sage transition-colors"
                >
                  Try Merge PDF
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white border border-sage/20 shadow-sm p-6 sm:p-8 space-y-5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">Toolkit Overview</span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gold/25 text-forest">
                    4 Categories
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-cream border border-sage/20 p-4">
                    <p className="text-2xl font-bold text-forest">6</p>
                    <p className="text-xs font-medium text-slate-600 mt-1">Organize &amp; Edit</p>
                  </div>
                  <div className="rounded-xl bg-cream border border-sage/20 p-4">
                    <p className="text-2xl font-bold text-forest">5</p>
                    <p className="text-xs font-medium text-slate-600 mt-1">Document Conversions</p>
                  </div>
                  <div className="rounded-xl bg-cream border border-sage/20 p-4">
                    <p className="text-2xl font-bold text-forest">5</p>
                    <p className="text-xs font-medium text-slate-600 mt-1">Optimize &amp; Security</p>
                  </div>
                  <div className="rounded-xl bg-pale-sage border border-sage/25 p-4">
                    <div className="flex items-center gap-1.5 text-forest">
                      <FileCheck className="w-5 h-5" />
                      <span className="text-lg font-bold">100%</span>
                    </div>
                    <p className="text-xs font-medium text-forest mt-1">Server-Processed</p>
                  </div>
                </div>

                <Link
                  to="/dashboard"
                  className="block w-full text-center py-2.5 rounded-xl bg-pale-sage text-forest text-sm font-semibold hover:bg-sage/25 transition-colors"
                >
                  Open Centralized Dashboard
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white border-y border-sage/20 py-14">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-sage">
                  Featured Operations
                </span>
                <h2 className="text-2xl font-bold text-slate-900 mt-1">
                  Most-used PDF utilities
                </h2>
              </div>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:underline"
              >
                View all tools
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <ToolGrid tools={featuredTools} />
          </div>
        </section>

        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-sage">
              Why PDFusion
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              Built for speed, clarity, and reliable output
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {HIGHLIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white border border-sage/20 p-6 shadow-sm space-y-3"
                >
                  <div className="w-11 h-11 rounded-xl bg-pale-sage text-forest flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-white border border-sage/20 shadow-sm p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <h3 className="text-xl font-bold text-slate-900">
                Designed for effortless everyday document workflows
              </h3>
              <ul className="space-y-3">
                {BENEFITS.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 text-sm text-slate-700">
                    <CheckCircle2 className="w-4 h-4 text-forest shrink-0 mt-0.5" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col gap-3 justify-end">
              <Link
                to="/dashboard"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-forest text-white text-sm font-semibold hover:bg-forest/90 transition-colors"
              >
                Launch Dashboard
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl border border-sage/30 text-forest text-sm font-semibold hover:bg-pale-sage transition-colors"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default Home;
