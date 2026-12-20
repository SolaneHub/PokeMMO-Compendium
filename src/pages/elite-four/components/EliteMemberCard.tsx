import type { EliteFourMember } from "@/utils/eliteFourMembers";

interface EliteMemberCardProps {
  member: EliteFourMember;
  onMemberClick: (member: EliteFourMember) => void;
  isSelected: boolean;
  background: string;
  shadowColor?: string;
}

const TRAINER_PATH = `${import.meta.env.BASE_URL}trainers/`;

const EliteMemberCard = ({
  member,
  onMemberClick,
  isSelected,
  background,
  shadowColor,
}: EliteMemberCardProps) => {
  const isVarious = member.type === "Various";

  return (
    <div className="relative">
      {isSelected && isVarious ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 scale-105 rounded-2xl opacity-75 blur-[8px]"
          style={{ background }}
        />
      ) : null}
      <button
        type="button"
        className={`group relative flex w-36 cursor-pointer flex-col overflow-hidden rounded-2xl border bg-[#1e2025] p-0 text-left transition-all duration-300 ${
          isSelected
            ? "z-10 scale-105 border-transparent"
            : "border-white/5 hover:-translate-y-1 hover:border-white/20 hover:bg-[#25272e] hover:shadow-xl"
        } `}
        onClick={() => onMemberClick(member)}
        style={
          isSelected
            ? {
                boxShadow: isVarious
                  ? "0 4px 10px rgba(0,0,0,0.35)"
                  : shadowColor || "0 0 15px rgba(255,255,255,0.2)",
                borderColor: "rgba(255,255,255,0.2)",
              }
            : {}
        }
      >
        <div className="w-full px-2 py-1.5 text-center" style={{ background }}>
          <p className="m-0 truncate text-sm font-bold text-[#1a1b20]">
            {member.name}
          </p>
        </div>
        <div className="relative h-32 w-full bg-black/20">
          <img
            src={`${TRAINER_PATH}${member.image}`}
            alt={member.name}
            className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-110"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.onerror = null;
              target.src = `https://placehold.co/180x120/cccccc/333333?text=${encodeURIComponent(member.name)}`;
            }}
          />
          <div className="absolute inset-0 bg-linear-to-t from-[#1e2025] to-transparent opacity-20" />
        </div>
      </button>
    </div>
  );
};

export default EliteMemberCard;
