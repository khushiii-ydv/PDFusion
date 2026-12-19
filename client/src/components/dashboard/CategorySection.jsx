import ToolGrid from './ToolGrid';

function CategorySection({ category, tools }) {
  if (!tools || tools.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{category.title}</h2>
          <p className="text-sm text-slate-600">{category.description}</p>
        </div>
        <span className="text-xs font-medium text-forest bg-pale-sage px-2.5 py-1 rounded-full self-start sm:self-auto">
          {tools.length} {tools.length === 1 ? 'tool' : 'tools'}
        </span>
      </div>

      <ToolGrid tools={tools} />
    </section>
  );
}

export default CategorySection;
