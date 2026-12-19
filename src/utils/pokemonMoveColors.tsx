import React from "react";

import {
  getPokemonGradient,
  initializePokemonColorMap,
  type MovesByNameMap,
  tokenizeColoredText,
} from "@/utils/pokemonMoveTokenizer";

export { getPokemonGradient, initializePokemonColorMap };

/**
 * Renders text with moves and pokemon names colored using React nodes instead of dangerouslySetInnerHTML.
 */
export const renderColoredText = (
  text: string,
  pokemonColorMap: Record<string, string>,
  movesByName?: MovesByNameMap
): React.ReactNode => {
  const tokens = tokenizeColoredText(text, pokemonColorMap, movesByName);
  if (!tokens) return text;

  const partCounts = new Map<string, number>();

  return (
    <>
      {tokens.map((token) => {
        const occurrence = (partCounts.get(token.text) ?? 0) + 1;
        partCounts.set(token.text, occurrence);
        const key = `${token.text}-${occurrence}`;

        if (token.gradient) {
          const isGradient = token.gradient.startsWith("linear-gradient");
          const style: React.CSSProperties = isGradient
            ? {
                backgroundImage: token.gradient,
                backgroundClip: "text",
                WebkitBackgroundClip: "text",
                color: "transparent",
                fontWeight: "bold",
              }
            : {
                color: token.gradient,
                fontWeight: "bold",
              };

          return (
            <span key={key} style={style}>
              {token.text}
            </span>
          );
        }

        return <React.Fragment key={key}>{token.text}</React.Fragment>;
      })}
    </>
  );
};
