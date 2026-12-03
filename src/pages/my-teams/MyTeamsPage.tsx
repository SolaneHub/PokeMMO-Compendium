import { Plus, User } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import PageLayout from "@/components/PageLayout";
import Button from "@/components/ui/Button";
import { useConfirm } from "@/context/ConfirmationContext";
import CreateTeamModal from "@/pages/my-teams/components/CreateTeamModal";
import TeamList from "@/pages/my-teams/components/TeamList";
import { useUserTeams } from "@/pages/my-teams/hooks/useUserTeams";
import { FEATURE_CONFIG } from "@/utils/featureConfig";

interface ActionResult {
  success?: boolean;
  error?: string;
}

const MyTeamsPage = () => {
  const accentColor = FEATURE_CONFIG?.["my-teams"]?.color;
  const navigate = useNavigate();

  const {
    teams,
    loading,
    error,
    refetch,
    createTeam,
    deleteTeam,
    updateStatus,
  } = useUserTeams();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const confirm = useConfirm();

  const handleCreateTeam = async (
    _prevState: ActionResult | null,
    formData: FormData
  ): Promise<ActionResult> => {
    const nameValue = formData.get("teamName");
    const name = nameValue instanceof File ? "" : (nameValue || "").trim();
    if (!name) return { error: "Team name is required" };

    try {
      const teamId = await createTeam(name);
      if (teamId) {
        navigate(`/my-teams/${teamId}`);
        return { success: true };
      } else {
        return { error: "Failed to create team. Please try again." };
      }
    } catch {
      // Error handled by returning an error message to the component
      return { error: "An unexpected error occurred." };
    }
  };

  const handleSubmitTeam = async (teamId: string) => {
    const confirmed = await confirm({
      message:
        "Submit this team for admin approval? You won't be able to edit it while pending.",
      title: "Submit Team",
      confirmText: "Submit",
    });
    if (confirmed) {
      await updateStatus(teamId, "pending");
    }
  };

  const handleCancelSubmission = async (teamId: string) => {
    const confirmed = await confirm({
      message: "Cancel this team's submission? It will return to draft status.",
      title: "Cancel Submission",
      confirmText: "Yes, Cancel",
    });
    if (confirmed) {
      await updateStatus(teamId, "draft");
    }
  };

  const handleDeleteTeam = async (teamId: string) => {
    const confirmed = await confirm({
      message:
        "Are you sure you want to delete this team? This action cannot be undone.",
      title: "Delete Team",
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (confirmed) {
      await deleteTeam(teamId);
    }
  };

  return (
    <PageLayout title="My Teams">
      {/* Header */}
      <div className="mb-8 flex flex-col items-center space-y-4 text-center text-white">
        <h1 className="flex items-center gap-3 text-3xl font-bold">
          <User style={{ color: accentColor }} size={32} />
          My Teams
        </h1>
        <p className="max-w-2xl text-slate-400">
          Create and manage your own custom strategies for the Elite Four.
        </p>

        <Button
          onClick={() => setShowCreateModal(true)}
          variant="primary"
          size="md"
          icon={Plus}
        >
          Create New Team
        </Button>
      </div>

      {error && (
        <div className="mb-6 rounded-xl border border-red-500/50 bg-red-900/20 p-4 text-center text-red-300">
          <p className="font-semibold">
            {error.message || "Failed to load teams"}
          </p>
          <button
            type="button"
            onClick={() => {
              refetch().catch(() => {
                // Error state is handled by useDataQuery
              });
            }}
            className="mt-2 text-sm text-red-200 underline hover:text-white"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading teams...</div>
      ) : teams.length === 0 ? (
        <div className="animate-fade-in flex flex-col items-center justify-center rounded-2xl border border-white/5 bg-[#1a1b20] py-20 text-center text-white">
          <p className="mb-4 text-xl text-slate-400">
            You haven&apos;t created any teams yet.
          </p>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="text-blue-400 hover:text-blue-300 hover:underline"
          >
            Create your first team now
          </button>
        </div>
      ) : (
        <TeamList
          teams={teams}
          onTeamClick={(id) => navigate(`/my-teams/${id}`)}
          onDeleteTeam={handleDeleteTeam}
          onSubmitTeam={handleSubmitTeam}
          onCancelSubmission={handleCancelSubmission}
        />
      )}

      {/* Create Team Modal */}
      {showCreateModal && (
        <CreateTeamModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateTeam}
        />
      )}
    </PageLayout>
  );
};

export default MyTeamsPage;
