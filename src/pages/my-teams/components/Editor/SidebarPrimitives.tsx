import { ChevronDown, ChevronRight, type LucideIcon } from "lucide-react";
import type React from "react";
import { type ReactNode, useState } from "react";

interface SidebarSectionProps {
  title: string;
  icon?: LucideIcon;
  children: ReactNode;
  defaultOpen?: boolean;
}

const SidebarSection = ({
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
        className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-blue-500"
      >
        <div className="flex items-center gap-2">
          {Icon !== undefined && <Icon size={14} aria-hidden="true" />}{" "}
          <span>{title}</span>
        </div>
        {isOpen ? (
          <ChevronDown size={14} aria-hidden="true" />
        ) : (
          <ChevronRight size={14} aria-hidden="true" />
        )}
      </button>
      {Boolean(isOpen) && (
        <div className="mt-1 space-y-0.5 pl-2">{children}</div>
      )}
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

const SidebarItem = ({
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
      aria-current={active ? "page" : undefined}
      className="flex flex-1 cursor-pointer items-center gap-3 overflow-hidden rounded-md bg-transparent px-3 py-2 text-left text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      onClick={onClick}
    >
      {Icon !== undefined && Icon !== null && (
        <Icon
          size={16}
          aria-hidden="true"
          className={active ? "text-blue-500" : "text-slate-500"}
        />
      )}
      <span className="truncate">{children}</span>
    </button>
    {Boolean(actions) && (
      <div className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
        {actions}
      </div>
    )}
  </div>
);

export { SidebarItem, SidebarSection };
