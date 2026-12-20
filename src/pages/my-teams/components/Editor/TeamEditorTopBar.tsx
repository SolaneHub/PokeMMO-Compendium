import { ArrowLeft, Menu, Save } from "lucide-react";

import Button from "@/components/ui/Button";

interface TeamEditorTopBarProps {
  isAdminMode: boolean;
  saving: boolean;
  onOpenSidebar: () => void;
  onBack: () => void;
  onSave: () => void;
}

const TeamEditorTopBar = ({
  isAdminMode,
  saving,
  onOpenSidebar,
  onBack,
  onSave,
}: TeamEditorTopBarProps) => (
  <header className="flex h-14 items-center justify-between border-b border-white/5 bg-[#1a1b20] px-6 text-white">
    <div className="flex items-center gap-4">
      <Button
        variant="ghost"
        size="sm"
        onClick={onOpenSidebar}
        className="lg:hidden"
        icon={Menu}
      >
        {""}
      </Button>
      <Button variant="ghost" size="sm" onClick={onBack} icon={ArrowLeft}>
        <span className="hidden sm:inline">
          {isAdminMode ? "Back to Admin Dashboard" : "Back to My Teams"}
        </span>
      </Button>
    </div>
    <div className="flex items-center gap-3">
      {Boolean(saving) && (
        <span className="animate-pulse text-xs text-slate-500">Saving...</span>
      )}
      <Button onClick={onSave} variant="secondary" size="sm" icon={Save}>
        Save
      </Button>
    </div>
  </header>
);

export default TeamEditorTopBar;
