import { AlertTriangle, GitBranch, X } from "lucide-react";
import { useId, useState } from "react";

import type { StrategyStep, StrategyVariation } from "@/types/strategy";

import VariationForm from "./VariationForm";

const instructionTags = ["[SWITCH]", "[ATTACK]", "[STAY]", "[LOCK]", "[BAIT]"];

interface StepFormProps {
  step: StrategyStep;
  onChange: (updatedStep: StrategyStep) => void;
}

const StepForm = ({ step, onChange }: StepFormProps) => {
  const instructionsId = useId();
  const warningId = useId();
  const [showWarning, setShowWarning] = useState(Boolean(step.warning));
  const [showAdvanced, setShowAdvanced] = useState(
    Boolean(step.variations && step.variations.length > 0)
  );

  const update = (
    field: keyof StrategyStep,
    value: string | StrategyVariation[] | undefined
  ) => {
    onChange({ ...step, [field]: value });
  };

  const handleInsertTag = (tag: string) => {
    const currentText = step.player || "";
    update("player", currentText + (currentText ? " " : "") + tag);
  };

  return (
    <div className="mt-2 space-y-4 text-white">
      {/* Main Instructions Area */}
      <div className="relative">
        <label htmlFor={instructionsId} className="sr-only">
          Step instructions
        </label>
        <textarea
          id={instructionsId}
          rows={3}
          value={step.player || ""}
          onChange={(e) => update("player", e.target.value)}
          className="w-full resize-y rounded-xl border border-white/10 bg-[#0f1014] px-4 py-3 text-sm font-medium text-white transition-all focus:border-blue-500 focus:bg-[#0f1014]/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/60"
          placeholder="Describe your move... (e.g., Use Ice Beam, then switch to Chansey)"
        />
        {/* Quick Actions Bar */}
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          {/* Tags */}
          <div className="flex flex-wrap gap-2">
            {instructionTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => handleInsertTag(tag)}
                className="cursor-pointer rounded border border-blue-400/20 bg-blue-400/5 px-1.5 py-0.5 font-mono text-[9px] font-bold text-blue-400 transition-all hover:border-blue-400/40 hover:bg-blue-400/10"
              >
                {tag}
              </button>
            ))}
          </div>
          {/* Toggles */}
          <div className="flex items-center gap-2">
            {!showWarning && (
              <button
                type="button"
                onClick={() => setShowWarning(true)}
                className="flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[10px] font-bold text-slate-500 uppercase hover:bg-white/5 hover:text-red-400"
              >
                <AlertTriangle size={12} aria-hidden="true" /> Add Warning
              </button>
            )}
            <button
              type="button"
              aria-expanded={showAdvanced}
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={`flex cursor-pointer items-center gap-1 rounded px-2 py-1 text-[10px] font-bold uppercase transition-colors ${
                showAdvanced
                  ? "bg-purple-500/10 text-purple-400"
                  : "text-slate-500 hover:bg-white/5 hover:text-purple-400"
              }`}
            >
              <GitBranch size={12} aria-hidden="true" />
              {showAdvanced ? "Hide Advanced" : "Branching"}
            </button>
          </div>
        </div>
      </div>

      {/* Optional Warning Field */}
      {Boolean(showWarning) && (
        <div className="animate-fade-in flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-2">
          <AlertTriangle
            size={16}
            className="text-red-400"
            aria-hidden="true"
          />
          <label htmlFor={warningId} className="sr-only">
            Warning note
          </label>
          <input
            id={warningId}
            type="text"
            placeholder="Warning note (e.g. Critical Hit risk)"
            value={step.warning || ""}
            onChange={(e) => update("warning", e.target.value || undefined)}
            className="w-full bg-transparent text-sm font-medium text-red-200 placeholder:text-red-400/50 focus:outline-none focus-visible:ring-1 focus-visible:ring-red-400"
          />
          <button
            type="button"
            aria-label="Remove warning"
            onClick={() => {
              update("warning", undefined);
              setShowWarning(false);
            }}
            className="text-red-400 hover:text-red-300"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Advanced / Variations Section */}
      {Boolean(showAdvanced) && (
        <div className="animate-fade-in rounded-xl border border-dashed border-purple-500/20 bg-purple-500/5 p-4">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="flex items-center gap-2 text-[10px] font-black tracking-[0.2em] text-purple-400 uppercase">
              <GitBranch size={12} /> Branching Scenarios
            </h4>
            <button
              type="button"
              className="cursor-pointer rounded bg-purple-500/10 px-2 py-1 text-[10px] font-bold text-purple-400 hover:bg-purple-500/20"
              onClick={() => {
                const variations = step.variations || [];
                update("variations", [
                  ...variations,
                  {
                    type: "step",
                    name: "",
                    steps: [],
                  },
                ]);
              }}
            >
              + Add Branch
            </button>
          </div>
          <div className="space-y-4">
            {step.variations?.length === 0 && (
              <p className="py-2 text-center text-xs text-slate-500 italic">
                No branches added yet. Use this for &quot;If X happens, do
                Y&quot;.
              </p>
            )}
            {step.variations?.map((variation: StrategyVariation, i: number) => (
              <div
                key={`variation-${variation.type}-${variation.name ?? ""}`}
                className="relative pl-3"
              >
                <div className="absolute top-0 bottom-0 left-0 w-px bg-purple-500/20" />
                <VariationForm
                  variation={variation}
                  renderStepContent={(nestedStep, onNestedChange) => (
                    <StepForm step={nestedStep} onChange={onNestedChange} />
                  )}
                  onChange={(upd: StrategyVariation) => {
                    const nv = [...(step.variations || [])];
                    nv[i] = upd;
                    update("variations", nv);
                  }}
                  onRemove={() => {
                    update(
                      "variations",
                      (step.variations || []).filter(
                        (_: StrategyVariation, idx: number) => idx !== i
                      )
                    );
                  }}
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default StepForm;
