import { Trash2 } from "lucide-react";

import Button from "@/components/ui/Button";
import { POKEMON_TYPES } from "@/constants/calculatorConstants";
import MoveStatsFields from "@/pages/admin/move-editor/components/MoveStatsFields";
import {
  isMoveFormValid,
  parseIntOrZero,
} from "@/pages/admin/move-editor/moveEditorHelpers";
import type { Move, MoveCategory, PokemonType } from "@/types/pokemon";

interface MoveDetailsFormProps {
  formData: Move;
  canDelete: boolean;
  isSaving: boolean;
  onUpdateField: <K extends keyof Move>(field: K, value: Move[K]) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
  onDelete: () => void;
}

const MoveDetailsForm = ({
  formData,
  canDelete,
  isSaving,
  onUpdateField,
  onSubmit,
  onDelete,
}: MoveDetailsFormProps) => (
  <form
    onSubmit={onSubmit}
    className="rounded-xl border border-white/5 bg-[#1a1b20] p-6 text-white"
  >
    <div className="mb-6 flex items-center justify-between border-b border-slate-700 pb-2">
      <h2 className="text-xl font-bold">Move Information</h2>
      {canDelete && (
        <button
          type="button"
          onClick={onDelete}
          className="text-red-400 hover:text-red-300"
          title="Delete Move"
          aria-label="Delete Move"
        >
          <Trash2 size={20} />
        </button>
      )}
    </div>

    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <div>
        <label
          htmlFor="move-id"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Skill ID
        </label>
        <input
          id="move-id"
          name="id"
          type="number"
          min={1}
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.id}
          onChange={(e) => onUpdateField("id", parseIntOrZero(e.target.value))}
          required
        />
      </div>

      <div>
        <label
          htmlFor="move-name"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Name
        </label>
        <input
          id="move-name"
          name="name"
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.name}
          onChange={(e) => onUpdateField("name", e.target.value)}
          required
        />
      </div>

      <div>
        <label
          htmlFor="move-type"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Type
        </label>
        <select
          id="move-type"
          name="type"
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.type}
          onChange={(e) => onUpdateField("type", e.target.value as PokemonType)}
          required
        >
          <option value="">Select Type</option>
          {POKEMON_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="move-category"
          className="mb-1 block text-xs font-bold text-slate-400 uppercase"
        >
          Category
        </label>
        <select
          id="move-category"
          name="category"
          className="w-full rounded bg-slate-700 p-2 text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
          value={formData.category}
          onChange={(e) =>
            onUpdateField("category", e.target.value as MoveCategory)
          }
          required
        >
          <option value="Physical">Physical</option>
          <option value="Special">Special</option>
          <option value="Status">Status</option>
        </select>
      </div>

      <MoveStatsFields formData={formData} onUpdateField={onUpdateField} />
    </div>

    <div className="mt-8 flex justify-end">
      <Button
        type="submit"
        variant="primary"
        disabled={isSaving || !isMoveFormValid(formData)}
      >
        {isSaving ? "Saving..." : "Save Move"}
      </Button>
    </div>
  </form>
);

export default MoveDetailsForm;
