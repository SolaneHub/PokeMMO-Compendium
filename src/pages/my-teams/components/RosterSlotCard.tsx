import { Save } from "lucide-react";

interface RosterMember {
  name?: string;
  item?: string;
  nature?: string;
}

interface RosterSlotCardProps {
  idx: number;
  member: RosterMember | null | undefined;
  onClick: () => void;
}

const RosterSlotCard = ({ idx, member, onClick }: RosterSlotCardProps) => {
  const memberName = member?.name;
  if (!(member && memberName)) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group relative w-full cursor-pointer overflow-hidden rounded-xl border border-dashed border-white/5 bg-white/5 p-5 text-left text-white transition-all duration-300 hover:-translate-y-1 hover:border-white/20 hover:bg-white/10 hover:shadow-xl"
      >
        <div className="relative z-10 flex h-full flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs font-bold tracking-wider text-slate-500 uppercase transition-colors group-hover:text-blue-400">
                Slot 0{idx + 1}
              </div>
              <div className="mt-1 text-xl font-bold text-slate-500 italic">
                Empty Slot
              </div>
            </div>
            <div className="rounded-full bg-white/5 p-2 text-slate-500 transition-colors group-hover:text-slate-400">
              <Save size={20} className="rotate-45" />
            </div>
          </div>
          <div className="mt-auto flex items-center justify-center pt-4 text-xs font-medium text-slate-500 group-hover:text-blue-400">
            + Click to Configure
          </div>
        </div>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative w-full cursor-pointer overflow-hidden rounded-xl border border-white/5 bg-[#111216] p-5 text-left text-white transition-all duration-300 hover:-translate-y-1 hover:border-blue-400/50 hover:shadow-xl hover:shadow-blue-400/10"
    >
      <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-linear-to-br from-blue-400/10 to-transparent blur-2xl transition-all group-hover:from-blue-400/20" />
      <div className="relative z-10 flex h-full flex-col justify-between gap-4">
        <div className="flex items-start justify-between">
          <div>
            <div className="text-xs font-bold tracking-wider text-slate-500 uppercase transition-colors group-hover:text-blue-400">
              Slot 0{idx + 1}
            </div>
            <div className="mt-1 text-xl font-bold">{memberName}</div>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/5 bg-linear-to-br from-slate-800 to-slate-900 text-lg shadow-inner">
            {memberName.charAt(0)}
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded bg-black/20 px-3 py-2 text-xs">
            <span className="">Item</span>
            <span
              className={
                member.item ? "text-blue-400" : "text-slate-500 italic"
              }
            >
              {member.item || "None"}
            </span>
          </div>
          <div className="flex items-center justify-between rounded bg-black/20 px-3 py-2 text-xs">
            <span className="">Nature</span>
            <span
              className={
                member.nature ? "text-yellow-400" : "text-slate-500 italic"
              }
            >
              {member.nature || "Neutral"}
            </span>
          </div>
        </div>
      </div>
    </button>
  );
};

export default RosterSlotCard;
