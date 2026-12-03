import { Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import PageLayout from "@/components/PageLayout";
import Button from "@/components/ui/Button";
import { POKEMON_TYPES } from "@/constants/calculatorConstants";
import { useConfirm } from "@/context/ConfirmationContext";
import { useMoves } from "@/context/MovesContext";
import { useToast } from "@/context/ToastContext";
import { deleteMove, saveMove } from "@/firebase/services/movesService";
import type { Move, MoveCategory, PokemonType } from "@/types/pokemon";

const createEmptyMove = (nextId: number): Move => ({
  id: nextId,
  name: "",
  type: "Normal",
  category: "Physical",
  power: 0,
  accuracy: 100,
  pp: 10,
  priority: 0,
  targetType: 0,
  trueDamage: false,
});

const MoveEditorPage = () => {
  const { moves, refetch } = useMoves();
  const navigate = useNavigate();
  const showToast = useToast();
  const confirm = useConfirm();

  const nextId = moves.length > 0 ? Math.max(...moves.map((m) => m.id)) + 1 : 1;

  const [selectedMoveId, setSelectedMoveId] = useState<string>("");
  const [formData, setFormData] = useState<Move>(() => createEmptyMove(nextId));
  const [isSaving, setIsSaving] = useState(false);

  const selectedMove = moves.find((m) => String(m.id) === selectedMoveId);

  useEffect(() => {
    if (selectedMove) {
      setFormData({ ...selectedMove });
    } else {
      setFormData(createEmptyMove(nextId));
    }
  }, [selectedMove, nextId]);

  const handleSave = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.name || formData.id <= 0) return;

    setIsSaving(true);
    try {
      await saveMove(formData, moves);
      await refetch();
      showToast("Move saved successfully!", "success");
      navigate("/admin/dashboard");
    } catch (error) {
      console.error("Error saving move:", error);
      showToast("Failed to save move.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedMove) return;
    const confirmed = await confirm({
      title: "Delete Move",
      message: `Are you sure you want to delete ${selectedMove.name}?`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (!confirmed) return;

    setIsSaving(true);
    try {
      await deleteMove(selectedMove.id, moves);
      await refetch();
      showToast("Move deleted successfully!", "success");
      navigate("/admin/dashboard");
    } catch (error) {
      console.error("Error deleting move:", error);
      showToast("Failed to delete move.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <PageLayout title="Move Editor">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="rounded-xl border border-white/5 bg-[#1a1b20] p-6 text-white">
          <h2 className="mb-4 text-xl font-bold">Select Move to Edit</h2>
          <select
            className="w-full rounded bg-slate-800 p-2 text-white focus:outline-none"
            value={selectedMoveId}
            onChange={(e) => setSelectedMoveId(e.target.value)}
          >
            <option value="">-- Create New Move --</option>
            {moves.map((move) => (
              <option key={move.id} value={String(move.id)}>
                #{move.id} {move.name} ({move.type})
              </option>
            ))}
          </select>
        </div>

        <form
          onSubmit={handleSave}
          className="rounded-xl border border-white/5 bg-[#1a1b20] p-6 text-white"
        >
          <div className="mb-6 flex items-center justify-between border-b border-slate-700 pb-2">
            <h2 className="text-xl font-bold">Move Information</h2>
            {selectedMoveId && (
              <button
                type="button"
                onClick={handleDelete}
                className="text-red-400 hover:text-red-300"
                title="Delete Move"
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
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    id: Number.parseInt(e.target.value, 10) || 0,
                  }))
                }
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
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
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
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    type: e.target.value as PokemonType,
                  }))
                }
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
                  setFormData((prev) => ({
                    ...prev,
                    category: e.target.value as MoveCategory,
                  }))
                }
                required
              >
                <option value="Physical">Physical</option>
                <option value="Special">Special</option>
                <option value="Status">Status</option>
              </select>
            </div>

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
                    setFormData((prev) => ({
                      ...prev,
                      power: Number.parseInt(e.target.value, 10) || 0,
                    }))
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
                    setFormData((prev) => ({
                      ...prev,
                      accuracy: Number.parseInt(e.target.value, 10) || 0,
                    }))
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
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      pp: Number.parseInt(e.target.value, 10) || 0,
                    }))
                  }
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
                    setFormData((prev) => ({
                      ...prev,
                      priority: Number.parseInt(e.target.value, 10) || 0,
                    }))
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
                    setFormData((prev) => ({
                      ...prev,
                      targetType: Number.parseInt(e.target.value, 10) || 0,
                    }))
                  }
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-300">
                  <input
                    type="checkbox"
                    checked={formData.trueDamage}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        trueDamage: e.target.checked,
                      }))
                    }
                  />
                  True Dmg
                </label>
              </div>
            </div>
          </div>

          <div className="mt-8 flex justify-end">
            <Button
              type="submit"
              variant="primary"
              disabled={isSaving || !formData.name || formData.id <= 0}
            >
              {isSaving ? "Saving..." : "Save Move"}
            </Button>
          </div>
        </form>
      </div>
    </PageLayout>
  );
};

export default MoveEditorPage;
