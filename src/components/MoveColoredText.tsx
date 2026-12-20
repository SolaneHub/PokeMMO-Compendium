import {
  ArrowDown,
  Backpack,
  Fish,
  Lock,
  type LucideIcon,
  RefreshCw,
  Swords,
} from "lucide-react";
import { memo } from "react";

import { useMoves } from "@/context/MovesContext";
import { usePokedexContext } from "@/context/PokedexContext";
import { renderColoredText } from "@/utils/pokemonMoveColors";

interface MoveColoredTextProps {
  text: string;
}

interface TokenConfig {
  component: LucideIcon;
  color: string;
}

const TOKEN_MAP: Record<string, TokenConfig> = {
  "[SWITCH]": { component: RefreshCw, color: "text-blue-400" },
  "[ATTACK]": { component: Swords, color: "text-red-400" },
  "[ITEM]": { component: Backpack, color: "text-yellow-400" },
  "[STAY]": { component: ArrowDown, color: "text-green-400" },
  "[BAIT]": { component: Fish, color: "text-indigo-400" },
  "[LOCK]": { component: Lock, color: "text-orange-400" },
};

const TOKEN_PATTERN = new RegExp(
  `(${Object.keys(TOKEN_MAP)
    .map((k) => k.replaceAll(/[[\]]/gu, String.raw`\$&`))
    .join("|")})`,
  "gu"
);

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
    <span>
      {parts.map((part) => {
        const occurrence = (partCounts.get(part) ?? 0) + 1;
        partCounts.set(part, occurrence);
        const key = `${part.slice(0, 10)}-${occurrence}`;

        if (TOKEN_MAP[part]) {
          const { component: Icon, color } = TOKEN_MAP[part];
          return (
            <Icon
              key={key}
              size={16}
              className={`mx-1 mb-0.5 inline-block ${color}`}
            />
          );
        }
        if (part) {
          return (
            <span key={key}>
              {renderColoredText(part, pokemonColorMap, movesByName)}
            </span>
          );
        }
        return null;
      })}
    </span>
  );
};

export default memo(MoveColoredText);
