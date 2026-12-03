import { ChevronDown, ChevronRight, type LucideIcon } from "lucide-react";
import type React from "react";
import { type ReactNode, useState } from "react";

import { getSpriteUrlByName } from "@/utils/pokemonImageHelper";

export const PokemonIcon = ({
  size = 16,
  pokemonName,
  className,
}: {
  size?: number;
  pokemonName: string;
  className?: string;
}) => {
  const src = getSpriteUrlByName(pokemonName);
  if (!src) return null;
  return (
    <img
      src={src}
      alt={pokemonName}
      width={size}
      height={size}
      className={className}
      style={{ width: size, height: size }}
      onError={(e) => {
        const target = e.target as HTMLImageElement;
        target.src = `${import.meta.env.BASE_URL}assets/placeholder-pokemon.png`;
      }}
    />
  );
};

interface SidebarSectionProps {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  defaultOpen?: boolean;
}

export const SidebarSection = ({
  title,
  icon: Icon,
  children,
  defaultOpen = true,
}: SidebarSectionProps) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  return (
    <div className="mb-2">
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase hover:bg-white/5"
      >
        <div className="flex items-center gap-2">
          {Icon && <Icon size={14} />} <span>{title}</span>
        </div>
        {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
      </button>
      {isOpen && <div className="mt-1 space-y-0.5 pl-2">{children}</div>}
    </div>
  );
};

interface SidebarItemProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  icon?: LucideIcon | React.ElementType | null;
  actions?: ReactNode;
}

export const SidebarItem = ({
  active,
  onClick,
  children,
  icon: Icon,
  actions,
}: SidebarItemProps) => (
  <div
    className={`group flex w-full items-center justify-between rounded-md border transition-colors duration-200 ${
      active
        ? "border-blue-500/20 bg-blue-600/10 text-blue-400"
        : "border-transparent text-slate-300 hover:bg-white/5 hover:text-white"
    }`}
  >
    <button
      type="button"
      className="flex flex-1 cursor-pointer items-center gap-3 overflow-hidden bg-transparent px-3 py-2 text-left text-sm outline-none"
      onClick={onClick}
    >
      {Icon && (
        <Icon
          size={16}
          className={active ? "text-blue-500" : "text-slate-500"}
        />
      )}
      <span className="truncate">{children}</span>
    </button>
    {actions && (
      <div className="opacity-0 transition-opacity group-hover:opacity-100">
        {actions}
      </div>
    )}
  </div>
);
