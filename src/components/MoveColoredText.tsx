import { memo } from "react";

import { useMoves } from "@/context/MovesContext";
import { usePokedexContext } from "@/context/PokedexContext";
import { renderColoredText } from "@/utils/pokemonMoveColors";

interface MoveColoredTextProps {
  text: string;
}

interface TokenBadgeConfig {
  label: string;
  className: string;
}

const TOKEN_MAP: Record<string, TokenBadgeConfig> = {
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
};

const TOKEN_PATTERN = new RegExp(
  `(${Object.keys(TOKEN_MAP)
    .map((k) => k.replaceAll(/[[\]]/gu, String.raw`\$&`))
    .join("|")})`,
  "gu"
);

const LEADING_SPACE_REGEX = /^\s+/u;

const MoveColoredText = ({ text }: MoveColoredTextProps) => {
  const { pokemonColorMap, isLoading } = usePokedexContext();
  const { movesByName } = useMoves();

  if (!text) {
    return null;
  }
  if (isLoading) {
    return <span>{text}</span>;
  }

  const parts = text.split(TOKEN_PATTERN);
  const partCounts = new Map<string, number>();

  return (
    <span className="inline-flex flex-wrap items-center gap-y-1">
      {parts.map((part, idx) => {
        const occurrence = (partCounts.get(part) ?? 0) + 1;
        partCounts.set(part, occurrence);
        const key = `${part.slice(0, 10)}-${occurrence}`;
        const badge = TOKEN_MAP[part];

        if (badge) {
          return (
            <span
              key={key}
              className={`mr-1.5 inline-flex h-[18px] items-center rounded border px-1.5 font-mono text-[10px] leading-none font-bold tracking-wider uppercase ${badge.className}`}
            >
              {badge.label}
            </span>
          );
        }

        const prevPart = idx > 0 ? parts[idx - 1] : undefined;
        // Strip the whitespace immediately following a badge so gap stays controlled solely by badge margin.
        const normalizedPart =
          prevPart && TOKEN_MAP[prevPart]
            ? part.replace(LEADING_SPACE_REGEX, "")
            : part;

        if (normalizedPart) {
          return (
            <span key={key}>
              {renderColoredText(normalizedPart, pokemonColorMap, movesByName)}
            </span>
          );
        }
        return null;
      })}
    </span>
  );
};

export default memo(MoveColoredText);
