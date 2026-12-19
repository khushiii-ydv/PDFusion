import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

function ToolCard({ tool }) {
  const Icon = tool.icon;

  return (
    <Link
      to={tool.path}
      className="group flex flex-col justify-between rounded-2xl bg-white border border-sage/20 p-5 shadow-sm hover:bg-pale-sage/70 hover:border-forest/40 transition-all duration-200"
    >
      <div>
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl bg-pale-sage text-forest flex items-center justify-center group-hover:bg-forest group-hover:text-white transition-colors">
            <Icon className="w-5 h-5" />
          </div>
          {tool.featured && (
            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-gold/25 text-forest">
              Popular
            </span>
          )}
        </div>

        <h3 className="text-base font-semibold text-slate-900 group-hover:text-forest transition-colors">
          {tool.name}
        </h3>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{tool.description}</p>
      </div>

      <div className="mt-5 pt-3 border-t border-sage/15 flex items-center justify-between text-xs font-semibold text-forest">
        <span>Open tool</span>
        <ArrowRight className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" />
      </div>
    </Link>
  );
}

export default ToolCard;
