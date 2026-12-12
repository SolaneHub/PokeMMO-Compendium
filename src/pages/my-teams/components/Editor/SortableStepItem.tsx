import { ChevronDown, ChevronUp, GripVertical } from "lucide-react";
import type React from "react";

import type { StrategyStep } from "@/types/strategy";

import StepForm from "./StepForm";

interface SortableStepItemProps {
  readonly step: StrategyStep;
  readonly id: string;
  readonly index: number;
  readonly variant?: "main" | "nested";
  readonly onChange: (updatedStep: StrategyStep) => void;
  readonly onRemove: () => void;
  readonly onMoveUp?: () => void;
  readonly onMoveDown?: () => void;
  readonly isFirst?: boolean;
  readonly isLast?: boolean;
  readonly draggable?: boolean;
  readonly onDragStart?: (e: React.DragEvent<HTMLLIElement>) => void;
  readonly onDragOver?: (e: React.DragEvent<HTMLLIElement>) => void;
  readonly onDrop?: (e: React.DragEvent<HTMLLIElement>) => void;
}

export function SortableStepItem({
  step,
  index,
  variant = "main",
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  isFirst = false,
  isLast = false,
  draggable,
  onDragStart,
  onDragOver,
  onDrop,
}: SortableStepItemProps) {
  const isNested = variant === "nested";
  const stepLabel = isNested ? `Nested Step ${index + 1}` : `Step ${index + 1}`;
  const accentText = isNested ? "text-purple-400" : "text-blue-400";
  const accentHover = isNested
    ? "hover:text-purple-400"
    : "hover:text-blue-400";

  return (
    <li
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`relative overflow-hidden rounded-xl border border-l-[5px] border-white/5 p-6 text-white shadow-lg transition-shadow ${
        isNested
          ? "border-l-purple-500 bg-[#0f1014]/40 hover:shadow-purple-900/5"
          : "border-l-blue-500 bg-[#1a1b20] hover:shadow-blue-900/5"
      }`}
    >
      <div className="mb-4 flex items-center justify-between border-b border-white/5 pb-3">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-slate-500">
            <div
              className={`cursor-grab text-slate-600 transition-colors active:cursor-grabbing ${accentHover}`}
              title={`Drag to reorder ${stepLabel.toLowerCase()}`}
            >
              <GripVertical size={20} aria-hidden="true" />
            </div>
            <div className="flex items-center">
              <button
                type="button"
                onClick={onMoveUp}
                disabled={isFirst}
                aria-label={`Move ${stepLabel.toLowerCase()} up`}
                className={`rounded p-1 text-slate-500 transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500 ${accentHover}`}
              >
                <ChevronUp size={16} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onMoveDown}
                disabled={isLast}
                aria-label={`Move ${stepLabel.toLowerCase()} down`}
                className={`rounded p-1 text-slate-500 transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-slate-500 ${accentHover}`}
              >
                <ChevronDown size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
          <h4
            className={`text-sm font-black tracking-widest uppercase ${accentText}`}
          >
            {stepLabel}
          </h4>
        </div>
        <button
          type="button"
          className="rounded-lg border border-red-600/20 bg-red-600/10 px-3 py-1.5 text-xs font-bold text-red-400 transition-all hover:bg-red-600 hover:text-white"
          aria-label={`Remove ${stepLabel.toLowerCase()}`}
          onClick={onRemove}
        >
          {isNested ? "Remove Nested" : "Remove Step"}
        </button>
      </div>
      <StepForm step={step} onChange={onChange} />
    </li>
  );
}
