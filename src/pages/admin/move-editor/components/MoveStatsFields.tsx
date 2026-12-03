import { parseIntOrZero } from "@/pages/admin/move-editor/moveEditorHelpers";
import type { Move } from "@/types/pokemon";

interface MoveStatsFieldsProps {
  formData: Move;
  onUpdateField: <K extends keyof Move>(field: K, value: Move[K]) => void;
}

const MoveStatsFields = ({ formData, onUpdateField }: MoveStatsFieldsProps) => (
  <>
    <div className="grid grid-cols-3 gap-2">
      <div>
        <label
          htmlFor="move-power"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Power
        </label>
        <input
          id="move-power"
          name="power"
          type="number"
          min={0}
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.power}
          onChange={(e) =>
            onUpdateField("power", parseIntOrZero(e.target.value))
          }
        />
      </div>
      <div>
        <label
          htmlFor="move-accuracy"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Accuracy
        </label>
        <input
          id="move-accuracy"
          name="accuracy"
          type="number"
          min={0}
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.accuracy}
          onChange={(e) =>
            onUpdateField("accuracy", parseIntOrZero(e.target.value))
          }
        />
      </div>
      <div>
        <label
          htmlFor="move-pp"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          PP
        </label>
        <input
          id="move-pp"
          name="pp"
          type="number"
          min={0}
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.pp}
          onChange={(e) => onUpdateField("pp", parseIntOrZero(e.target.value))}
        />
      </div>
    </div>

    <div className="grid grid-cols-3 gap-2">
      <div>
        <label
          htmlFor="move-priority"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Priority
        </label>
        <input
          id="move-priority"
          name="priority"
          type="number"
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.priority}
          onChange={(e) =>
            onUpdateField("priority", parseIntOrZero(e.target.value))
          }
        />
      </div>
      <div>
        <label
          htmlFor="move-target-type"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Target
        </label>
        <input
          id="move-target-type"
          name="targetType"
          type="number"
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.targetType}
          onChange={(e) =>
            onUpdateField("targetType", parseIntOrZero(e.target.value))
          }
        />
      </div>
      <div className="flex items-end pb-2">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-300">
          <input
            type="checkbox"
            checked={formData.trueDamage}
            onChange={(e) => onUpdateField("trueDamage", e.target.checked)}
          />
          True Dmg
        </label>
      </div>
    </div>
  </>
);

export default MoveStatsFields;
