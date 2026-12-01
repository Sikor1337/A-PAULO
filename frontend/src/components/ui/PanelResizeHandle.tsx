import type { ComponentProps } from 'react';

interface PanelResizeHandleProps extends ComponentProps<'div'> {
  isDragging: boolean;
}

/** Drag strip on the left edge of a right-docked panel. Hidden on phones (panels are full screen). */
const PanelResizeHandle = ({ isDragging, ...handlers }: PanelResizeHandleProps) => (
  <div
    role="separator"
    aria-orientation="vertical"
    aria-label="Zmień szerokość panelu"
    title="Przeciągnij, aby zmienić szerokość (dwuklik: domyślna)"
    className={`absolute inset-y-0 left-0 z-10 hidden w-2 -translate-x-1/2 cursor-col-resize touch-none md:block ${
      isDragging ? 'bg-indigo-500/60' : 'hover:bg-indigo-500/40'
    }`}
    {...handlers}
  />
);

export default PanelResizeHandle;
