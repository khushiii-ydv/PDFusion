import { useEffect, useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, FileText, X } from 'lucide-react';
import { formatFileSize } from '../../utils/formatFileSize';

function getFileKey(file) {
  return `${file.name}__${file.size}__${file.lastModified}`;
}

function SortableFileRow({ id, index, file, previewUrl, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-colors ${
        isDragging
          ? 'bg-pale-sage border-forest shadow-md z-10'
          : 'bg-cream border-sage/25 hover:border-forest/40'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Drag to reorder ${file.name}`}
          className="p-1.5 rounded-lg text-sage hover:bg-white hover:text-forest cursor-grab active:cursor-grabbing touch-none"
        >
          <GripVertical className="w-4 h-4" />
        </button>

        <span className="text-xs font-bold text-forest bg-pale-sage px-2 py-0.5 rounded-md shrink-0">
          #{index + 1}
        </span>

        {previewUrl ? (
          <img
            src={previewUrl}
            alt={file.name}
            className="w-10 h-10 rounded-lg object-cover border border-sage/25 bg-white shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-lg bg-pale-sage text-forest flex items-center justify-center shrink-0">
            <FileText className="w-4 h-4" />
          </div>
        )}

        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900 truncate">{file.name}</p>
          <p className="text-xs text-slate-500">{formatFileSize(file.size)}</p>
        </div>
      </div>

      {onRemove && (
        <button
          type="button"
          onClick={() => onRemove(index)}
          aria-label={`Remove ${file.name}`}
          className="p-1.5 rounded-lg text-slate-500 hover:bg-white hover:text-red-600 transition-colors shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </li>
  );
}

function PageReorder({ files = [], onReorder, onRemove, showImagePreviews = false }) {
  const [imageUrls, setImageUrls] = useState({});

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (!showImagePreviews) {
      setImageUrls({});
      return undefined;
    }

    const nextUrls = {};
    for (const file of files) {
      if (file.type?.startsWith('image/')) {
        nextUrls[getFileKey(file)] = URL.createObjectURL(file);
      }
    }
    setImageUrls(nextUrls);

    return () => {
      Object.values(nextUrls).forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files, showImagePreviews]);

  if (files.length === 0) {
    return (
      <div className="rounded-xl bg-cream border border-dashed border-sage/30 p-8 text-center">
        <p className="text-xs text-slate-500">
          Upload files above to preview and drag-and-drop them into your preferred order.
        </p>
      </div>
    );
  }

  const itemIds = files.map((file) => getFileKey(file));

  const handleDragEnd = (event) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = itemIds.indexOf(active.id);
    const newIndex = itemIds.indexOf(over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      onReorder(arrayMove(files, oldIndex, newIndex));
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-600">
        <span>Drag items by the handle to change output order.</span>
        <span className="font-semibold text-forest">{files.length} items</span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          <ul className="space-y-2">
            {files.map((file, idx) => {
              const key = getFileKey(file);
              return (
                <SortableFileRow
                  key={key}
                  id={key}
                  index={idx}
                  file={file}
                  previewUrl={imageUrls[key]}
                  onRemove={onRemove}
                />
              );
            })}
          </ul>
        </SortableContext>
      </DndContext>
    </div>
  );
}

export default PageReorder;
