"use client";

import { IconButton } from "./icon-button";
import { ArrowDownIcon, ArrowUpIcon, CloseIcon } from "./icons";

type OrderControlsProps = {
  name: string;
  index: number;
  total: number;
  disabled?: boolean;
  removeLabel?: string;
  removeDisabled?: boolean;
  className?: string;
  onMove: (delta: number) => void;
  onRemove: () => void;
};

export function OrderControls({ name, index, total, disabled = false, removeLabel = `Remover ${name}`, removeDisabled = false, className = "", onMove, onRemove }: OrderControlsProps) {
  return (
    <div className={`flex shrink-0 ${className}`}>
      <IconButton label={`Mover ${name} para cima`} disabled={disabled || index === 0} onClick={() => onMove(-1)}>
        <ArrowUpIcon />
      </IconButton>
      <IconButton label={`Mover ${name} para baixo`} disabled={disabled || index === total - 1} onClick={() => onMove(1)}>
        <ArrowDownIcon />
      </IconButton>
      <IconButton label={removeLabel} disabled={disabled || removeDisabled} onClick={onRemove}>
        <CloseIcon />
      </IconButton>
    </div>
  );
}
