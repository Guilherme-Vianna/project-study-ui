"use client";

import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { useState, type ReactNode } from "react";
import { IconButton } from "./icon-button";
import { DragIcon } from "./icons";

export type SortableItem = { key: string; name: string };

type SortableListProps<T extends SortableItem> = {
  label: string;
  items: T[];
  disabled?: boolean;
  onMove: (from: number, to: number) => void;
  /** `handle` is the drag button; `move` does the same from the up and down buttons. */
  children: (item: T, index: number, controls: { handle: ReactNode; move: (delta: number) => void }) => ReactNode;
};

/** The only place that knows the drag-and-drop library. Rows must also offer up and down buttons. */
export function SortableList<T extends SortableItem>({ label, items, disabled = false, onMove, children }: SortableListProps<T>) {
  const [message, setMessage] = useState("");

  function move(from: number, to: number) {
    if (to < 0 || to >= items.length || from === to) return;
    setMessage(`“${items[from].name}” agora é o item ${to + 1} de ${items.length}.`);
    onMove(from, to);
  }

  return (
    <DragDropProvider
      onDragEnd={({ operation: { source }, canceled }) => {
        if (!canceled && isSortable(source)) move(source.initialIndex, source.index);
      }}
    >
      <ol aria-label={label} className="flex flex-col divide-y divide-border border-y border-border">
        {items.map((item, index) => (
          <Row key={item.key} item={item} index={index} disabled={disabled || items.length < 2}>
            {(handle) => children(item, index, { handle, move: (delta) => move(index, index + delta) })}
          </Row>
        ))}
      </ol>
      <p aria-live="polite" className="sr-only">
        {message}
      </p>
    </DragDropProvider>
  );
}

function Row({ item, index, disabled, children }: { item: SortableItem; index: number; disabled: boolean; children: (handle: ReactNode) => ReactNode }) {
  const { ref, handleRef, isDragging } = useSortable({ id: item.key, index, disabled });
  return (
    <li ref={ref} className={`bg-surface ${isDragging ? "relative z-10 outline-2 outline-primary" : ""}`}>
      {children(
        <IconButton label={`Arrastar “${item.name}”`} disabled={disabled} ref={handleRef} className="hidden cursor-grab touch-none sm:inline-flex">
          <DragIcon />
        </IconButton>,
      )}
    </li>
  );
}
