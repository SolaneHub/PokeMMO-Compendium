import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  X,
} from "lucide-react";
import { useEffect, useRef } from "react";

import MoveColoredText from "@/components/MoveColoredText";
import { useMoves } from "@/context/MovesContext";
import type { Move, Pokemon } from "@/types/pokemon";
import type {
  StrategyBranchKind,
  StrategyStep,
  StrategyVariation,
} from "@/types/strategy";
import { getSpriteUrlByName } from "@/utils/pokemonImageHelper";

const LEADING_TAG_REGEX =
  /^(?<tag>\[(?:SWITCH|STAY|ITEM|ATTACK|BAIT|LOCK)\])\s*(?<rest>.*)$/u;

const LEADING_POKEMON_REGEX =
  /^(?<name>[A-Z][a-zA-Z0-9.'-]+(?:\s+[A-Z][a-zA-Z0-9.'-]+)?)/u;

const MULTIPLIER_PREFIX_REGEX = /^\d+x\s+/iu;
const CONDITIONAL_PREFIX_REGEX = /^(?:if|on|when)\b/iu;
const CLAUSE_SPLIT_REGEX = /[;(]/u;
const WHITESPACE_SPLIT_REGEX = /\s+/u;

const TAG_BADGE_STYLES: Record<string, { label: string; className: string }> = {
  "[SWITCH]": {
    label: "SWITCH",
    className: "border-sky-400/30 bg-sky-500/15 text-sky-300",
  },
  "[ATTACK]": {
    label: "ATTACK",
    className: "border-rose-400/30 bg-rose-500/15 text-rose-300",
  },
  "[ITEM]": {
    label: "ITEM",
    className: "border-amber-400/30 bg-amber-500/15 text-amber-300",
  },
  "[STAY]": {
    label: "STAY",
    className: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  },
  "[BAIT]": {
    label: "BAIT",
    className: "border-indigo-400/30 bg-indigo-500/15 text-indigo-300",
  },
  "[LOCK]": {
    label: "LOCK",
    className: "border-orange-400/30 bg-orange-500/15 text-orange-300",
  },
  "[MOVE]": {
    label: "MOVE",
    className: "border-slate-400/25 bg-slate-500/15 text-slate-300",
  },
  "[IF]": {
    label: "IF",
    className: "border-slate-400/25 bg-slate-500/15 text-slate-300",
  },
  "[CASE]": {
    label: "CASE",
    className: "border-slate-400/25 bg-slate-500/15 text-slate-300",
  },
  "[STEP]": {
    label: "STEP",
    className: "border-slate-400/25 bg-slate-500/15 text-slate-300",
  },
};

const isMoveLabel = (
  label: string,
  movesByName: Map<string, Move>
): boolean => {
  const cleaned = label
    .replace(MULTIPLIER_PREFIX_REGEX, "")
    .split(CLAUSE_SPLIT_REGEX)[0]
    ?.trim()
    .toLowerCase();
  if (!cleaned) {
    return false;
  }
  if (movesByName.has(cleaned)) {
    return true;
  }
  const words = cleaned.split(WHITESPACE_SPLIT_REGEX);
  for (let len = Math.min(3, words.length); len >= 1; len -= 1) {
    if (movesByName.has(words.slice(0, len).join(" "))) {
      return true;
    }
  }
  return false;
};

const inferActionFallbackTag = (
  label: string,
  movesByName: Map<string, Move>
): string => {
  if (CONDITIONAL_PREFIX_REGEX.test(label)) {
    return "[IF]";
  }
  if (isMoveLabel(label, movesByName)) {
    return "[MOVE]";
  }
  return "[STEP]";
};

const getStrategyStepKey = (
  item: Omit<StrategyStep, "id"> & { id?: string | undefined }
): string =>
  item.id ??
  `${item.type ?? "main"}-${item.player ?? ""}-${item.actions?.join("|") ?? ""}-${item.warning ?? ""}`;

const getActionNodeClass = (action: string): string => {
  if (action.startsWith("[SWITCH]")) {
    return "border-sky-400/40 bg-sky-500/20 text-sky-200";
  }
  if (action.startsWith("[ITEM]")) {
    return "border-amber-400/40 bg-amber-500/20 text-amber-200";
  }
  if (action.startsWith("[ATTACK]")) {
    return "border-rose-400/40 bg-rose-500/20 text-rose-200";
  }
  if (action.startsWith("[STAY]")) {
    return "border-emerald-400/40 bg-emerald-500/20 text-emerald-200";
  }
  return "border-white/15 bg-white/10 text-slate-200";
};

interface ParsedRow {
  tag: string | null;
  label: string;
  spriteUrl: string | null;
}

const parseStructuredRow = (text: string): ParsedRow => {
  const tagMatch = text.match(LEADING_TAG_REGEX);
  const tag = tagMatch?.groups?.["tag"] ?? null;
  const label = (tagMatch?.groups?.["rest"] ?? text).trim();

  let spriteUrl: string | null = null;
  if (tag === "[SWITCH]" || tag === "[STAY]") {
    const candidate = label.match(LEADING_POKEMON_REGEX)?.groups?.["name"];
    if (candidate) {
      spriteUrl =
        getSpriteUrlByName(candidate) ??
        getSpriteUrlByName(candidate.split(" ")[0] ?? "");
    }
  }

  return { tag, label, spriteUrl };
};

/** Fixed-width badge slot so all adjacent text labels align on the exact same vertical X column. */
const renderFixedTagBadge = (tag: string) => {
  const config = TAG_BADGE_STYLES[tag];
  if (!config) {
    return null;
  }
  return (
    <span
      className={`inline-flex h-[18px] w-[56px] shrink-0 items-center justify-center rounded border font-mono text-[10px] leading-none font-bold tracking-wider uppercase ${config.className}`}
    >
      {config.label}
    </span>
  );
};

interface BranchGroupConfig {
  kind: StrategyBranchKind;
  label: string;
  labelColor: string;
  countClass: string;
  accentClass: string;
  hoverClass: string;
  chevronClass: string;
}

const BRANCH_GROUPS: readonly BranchGroupConfig[] = [
  {
    kind: "ai",
    label: "If opponent",
    labelColor: "text-slate-300",
    countClass: "bg-white/10 text-slate-300",
    accentClass: "border-white/10 border-l-sky-400/70",
    hoverClass: "hover:border-sky-400/50 hover:bg-[#2a2d36]",
    chevronClass: "text-slate-500 group-hover:text-sky-300",
  },
  {
    kind: "unexpected",
    label: "Unexpected AI",
    labelColor: "text-rose-300",
    countClass: "bg-rose-500/20 text-rose-200",
    accentClass: "border-rose-500/25 border-l-rose-400",
    hoverClass: "hover:border-rose-400/60 hover:bg-rose-500/10",
    chevronClass: "text-rose-400/70 group-hover:text-rose-200",
  },
  {
    kind: "option",
    label: "Alternative lines",
    labelColor: "text-emerald-300",
    countClass: "bg-emerald-500/20 text-emerald-200",
    accentClass: "border-emerald-500/20 border-l-emerald-400",
    hoverClass: "hover:border-emerald-400/60 hover:bg-emerald-500/10",
    chevronClass: "text-emerald-400/70 group-hover:text-emerald-200",
  },
];

const DEFAULT_BRANCH_STYLES = {
  accentClass: "border-white/10 border-l-sky-400/60",
  hoverClass: "hover:border-sky-400/50 hover:bg-[#2a2d36]",
  chevronClass: "text-slate-500 group-hover:text-sky-300",
};

const renderWarning = (warningText: string | undefined) =>
  warningText ? (
    <div className="flex w-full items-start gap-2.5 rounded-xl border border-rose-500/25 border-l-[3px] border-l-rose-400 bg-rose-500/10 px-4 py-2.5 text-left text-sm leading-relaxed text-rose-100">
      <AlertTriangle size={15} className="mt-[3px] shrink-0 text-rose-400" />
      <span className="min-w-0 flex-1">
        <MoveColoredText text={warningText} />
      </span>
    </div>
  ) : null;

const renderTip = (tipText: string | undefined) =>
  tipText ? (
    <div className="flex w-full items-start gap-2.5 rounded-xl border border-amber-400/25 border-l-[3px] border-l-amber-300 bg-amber-400/10 px-4 py-2.5 text-left text-sm leading-relaxed text-amber-50">
      <Lightbulb size={15} className="mt-[3px] shrink-0 text-amber-300" />
      <span className="min-w-0 flex-1">
        <MoveColoredText text={tipText} />
      </span>
    </div>
  ) : null;

const renderBadgeSlot = (tag: string | null, fallbackTag: string | null) => {
  const effectiveTag = tag ?? fallbackTag;
  if (!effectiveTag) {
    return null;
  }
  return renderFixedTagBadge(effectiveTag);
};

const renderActionStepper = (
  actions: string[],
  movesByName: Map<string, Move>
) => {
  const counts = new Map<string, number>();

  return (
    <ol className="m-0 flex list-none flex-col p-0">
      {actions.map((action, idx) => {
        const count = (counts.get(action) ?? 0) + 1;
        counts.set(action, count);
        const isFirst = idx === 0;
        const isLast = idx === actions.length - 1;
        const nodeClass = getActionNodeClass(action);
        const row = parseStructuredRow(action);
        const fallbackTag = row.tag
          ? null
          : inferActionFallbackTag(row.label, movesByName);

        return (
          <li
            key={`action-${action}-${count}`}
            className="flex min-h-11 items-stretch gap-3"
          >
            {/* Timeline rail */}
            <div className="flex w-6 shrink-0 flex-col items-center">
              <span
                aria-hidden="true"
                className={`w-px flex-1 ${isFirst ? "bg-transparent" : "bg-white/15"}`}
              />
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${nodeClass}`}
              >
                {idx + 1}
              </span>
              <span
                aria-hidden="true"
                className={`w-px flex-1 ${isLast ? "bg-transparent" : "bg-white/15"}`}
              />
            </div>

            {/* Aligned content row: fixed badge column -> label column -> trailing sprite */}
            <div className="flex min-w-0 flex-1 items-center py-1">
              <div className="flex min-h-9 w-full items-center gap-2.5 rounded-lg bg-white/[0.03] px-3 py-1.5 text-sm font-medium text-slate-100 ring-1 ring-white/5">
                {renderBadgeSlot(row.tag, fallbackTag)}
                <span className="min-w-0 flex-1 leading-snug">
                  <MoveColoredText text={row.label} />
                </span>
                {row.spriteUrl ? (
                  <img
                    src={row.spriteUrl}
                    alt=""
                    width={24}
                    height={24}
                    className="-my-1 h-6 w-6 shrink-0 object-contain"
                  />
                ) : null}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
};

interface VariationStyle {
  accentClass: string;
  hoverClass: string;
  chevronClass: string;
}

const renderVariationButton = (
  v: StrategyVariation,
  onStepClick: (variation: StrategyVariation) => void,
  style: VariationStyle = DEFAULT_BRANCH_STYLES,
  reserveBadgeCol = false
) => {
  const row = parseStructuredRow(v.name || "Next");
  return (
    <button
      type="button"
      key={`${v.kind ?? "default"}-${v.name ?? ""}-${v.type ?? "step"}`}
      className={`group flex w-full cursor-pointer flex-col rounded-xl border border-l-[3px] bg-[#23262e] px-4 py-2.5 text-left transition-all ${style.accentClass} ${style.hoverClass}`}
      onClick={() => onStepClick(v)}
    >
      <div className="flex min-h-6 w-full items-center gap-2.5 text-sm font-semibold text-slate-100">
        {renderBadgeSlot(row.tag, reserveBadgeCol ? "[CASE]" : null)}
        <span className="min-w-0 flex-1 leading-snug">
          <MoveColoredText text={row.label} />
        </span>
        {row.spriteUrl ? (
          <img
            src={row.spriteUrl}
            alt=""
            width={24}
            height={24}
            className="h-6 w-6 shrink-0 object-contain"
          />
        ) : null}
        <ChevronRight
          size={16}
          className={`shrink-0 transition-transform group-hover:translate-x-0.5 ${style.chevronClass}`}
        />
      </div>
      {v.warning ? (
        <div className="mt-2">{renderWarning(v.warning)}</div>
      ) : null}
    </button>
  );
};

const renderVariations = (
  variations: StrategyVariation[],
  onStepClick: (variation: StrategyVariation) => void
) => {
  const hasCategorizedKinds = variations.some((v) => v.kind !== undefined);
  if (!hasCategorizedKinds) {
    const reserveBadgeCol = variations.some((v) =>
      LEADING_TAG_REGEX.test(v.name ?? "")
    );
    return (
      <div className="flex flex-col gap-2">
        {variations.map((v) =>
          renderVariationButton(
            v,
            onStepClick,
            DEFAULT_BRANCH_STYLES,
            reserveBadgeCol
          )
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {BRANCH_GROUPS.map((group) => {
        const items = variations.filter((v) => (v.kind ?? "ai") === group.kind);
        if (items.length === 0) {
          return null;
        }
        const reserveBadgeCol = items.some((v) =>
          LEADING_TAG_REGEX.test(v.name ?? "")
        );
        return (
          <div key={group.kind} className="flex flex-col gap-2">
            <div className="flex items-center gap-2 px-0.5">
              <span
                className={`text-[11px] font-bold tracking-wider uppercase ${group.labelColor}`}
              >
                {group.label}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] leading-none font-bold ${group.countClass}`}
              >
                {items.length}
              </span>
            </div>
            <div className="flex flex-col gap-2">
              {items.map((v) =>
                renderVariationButton(
                  v,
                  onStepClick,
                  {
                    accentClass: group.accentClass,
                    hoverClass: group.hoverClass,
                    chevronClass: group.chevronClass,
                  },
                  reserveBadgeCol
                )
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface StrategyStepBodyProps {
  item: StrategyStep;
}

const StrategyStepBody = ({ item }: StrategyStepBodyProps) => {
  const { movesByName } = useMoves();

  if (item.actions && item.actions.length > 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#21242c] px-4 py-2.5 shadow-sm">
        {renderActionStepper(item.actions, movesByName)}
      </div>
    );
  }
  if (item.player) {
    return (
      <div
        className={`rounded-2xl border border-l-[3px] px-4 py-3.5 ${
          (item.type ?? "main") === "main"
            ? "border-white/10 border-l-transparent bg-[#21242c] shadow-sm"
            : "border-transparent bg-transparent"
        }`}
      >
        <p className="m-0 flex flex-wrap items-center gap-x-1.5 gap-y-1.5 text-left text-sm leading-snug text-slate-100 sm:text-[15px]">
          <MoveColoredText text={item.player} />
        </p>
      </div>
    );
  }
  return null;
};

interface StrategyStepCardProps {
  item: StrategyStep;
  onStepClick: (variation: StrategyVariation) => void;
}

const StrategyStepCard = ({ item, onStepClick }: StrategyStepCardProps) => {
  const shouldRenderBody =
    (item.type ?? "main") === "main" || item.type === "step";

  return (
    <div className="flex animate-[fade-in_0.25s_ease-out] flex-col gap-3">
      {shouldRenderBody ? (
        <>
          <StrategyStepBody item={item} />
          {renderTip(item.tip)}
          {renderWarning(item.warning)}
        </>
      ) : null}

      {item.variations && item.variations.length > 0
        ? renderVariations(item.variations, onStepClick)
        : null}
    </div>
  );
};

interface StrategyModalProps {
  readonly currentPokemonObject: Pokemon | { name: string };
  readonly detailsTitleBackground: string;
  readonly strategyHistory: StrategyStep[][];
  readonly currentStrategyView: StrategyStep[];
  readonly onClose: () => void;
  readonly onBack: () => void;
  readonly onStepClick: (variation: StrategyVariation) => void;
}

const StrategyModal = ({
  currentPokemonObject,
  detailsTitleBackground,
  strategyHistory,
  currentStrategyView,
  onClose,
  onBack,
  onStepClick,
}: StrategyModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  }, []);

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onCancel={onClose}
      className="fixed inset-0 z-100 m-0 flex h-full max-h-none w-full max-w-none items-center justify-center border-none bg-transparent p-4"
    >
      <button
        type="button"
        className="fixed inset-0 h-full w-full animate-[fade-in_0.2s_ease-out_forwards] border-none bg-black/80 backdrop-blur-sm"
        onClick={onClose}
        aria-label="Close backdrop"
      />
      <div className="relative flex max-h-[85vh] w-[500px] max-w-[90vw] animate-[scale-in_0.25s_ease-out_forwards] flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#17191f] text-white shadow-2xl">
        {/* Modal Header */}
        <div
          className="z-10 flex shrink-0 items-center justify-between px-4 py-3.5 shadow-md"
          style={{ background: detailsTitleBackground }}
        >
          <div className="w-8" />
          <h2 className="m-0 text-xl font-bold text-[#1a1b20] drop-shadow-sm">
            {currentPokemonObject.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/15 text-slate-900 transition-colors hover:bg-black/25"
            aria-label="Close modal"
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </div>

        {/* Modal Content */}
        <div className="custom-scrollbar flex-1 overflow-y-auto bg-[#17191f] p-5">
          <div className="flex flex-col gap-4">
            {strategyHistory.length > 0 && (
              <button
                type="button"
                className="group flex cursor-pointer items-center gap-1.5 self-start rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-all hover:border-white/20 hover:bg-white/10"
                onClick={onBack}
              >
                <ChevronLeft
                  size={14}
                  className="text-slate-300 transition-transform group-hover:-translate-x-0.5"
                />
                <span>Back</span>
              </button>
            )}

            {currentStrategyView.length === 0 ? (
              <p className="py-8 text-center text-slate-500 italic">
                No strategy available for this Pokémon.
              </p>
            ) : (
              currentStrategyView.map((item) => (
                <StrategyStepCard
                  key={getStrategyStepKey(item)}
                  item={item}
                  onStepClick={onStepClick}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
};

export default StrategyModal;
