import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import PageLayout from "@/components/PageLayout";
import { useConfirm } from "@/context/ConfirmationContext";
import { useMoves } from "@/context/MovesContext";
import { useToast } from "@/context/ToastContext";
import { deleteMove, saveMove } from "@/firebase/services/movesService";
import MoveDetailsForm from "@/pages/admin/move-editor/components/MoveDetailsForm";
import MoveSelectorCard from "@/pages/admin/move-editor/components/MoveSelectorCard";
import {
  createEmptyMove,
  getNextMoveId,
  isMoveFormValid,
} from "@/pages/admin/move-editor/moveEditorHelpers";
import type { Move } from "@/types/pokemon";

const MoveEditorPage = () => {
  const { moves, refetch } = useMoves();
  const navigate = useNavigate();
  const showToast = useToast();
  const confirm = useConfirm();

  const nextId = getNextMoveId(moves);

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

  const handleUpdateField = <K extends keyof Move>(
    field: K,
    value: Move[K]
  ) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isMoveFormValid(formData)) return;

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
        <MoveSelectorCard
          moves={moves}
          selectedMoveId={selectedMoveId}
          onSelectMove={setSelectedMoveId}
        />
        <MoveDetailsForm
          formData={formData}
          canDelete={Boolean(selectedMoveId)}
          isSaving={isSaving}
          onUpdateField={handleUpdateField}
          onSubmit={handleSave}
          onDelete={handleDelete}
        />
      </div>
    </PageLayout>
  );
};

export default MoveEditorPage;
