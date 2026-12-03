import { Check, Edit, RotateCcw, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import Button from "@/components/ui/Button";
import PokemonSpriteCircle from "@/components/ui/PokemonSpriteCircle";
import StatusBadge from "@/components/ui/StatusBadge";
import { useConfirm } from "@/context/ConfirmationContext";
import { useToast } from "@/context/ToastContext";
import {
  deleteUserTeam,
  getAllUserTeams,
  getTeamsByStatus,
  updateTeamStatus,
} from "@/firebase/services/teamsService";
import { clearQueryCache } from "@/hooks/useDataQuery";
import type { Team, TeamStatus } from "@/types/teams";

interface AdminTeamListProps {
  status: TeamStatus | "all";
}

const AdminTeamList = ({ status }: AdminTeamListProps) => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [nextToken, setNextToken] = useState<{
    userId: string;
    teamId: string;
  } | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const confirm = useConfirm();
  const showToast = useToast();
  const [retryTrigger, setRetryTrigger] = useState(0);
  const requestIdRef = useRef(0);
  const navigate = useNavigate();

  const fetchInitialTeams = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setLoading(true);
    setError(null);
    try {
      const result =
        status === "all"
          ? await getAllUserTeams({ limit: 50 })
          : await getTeamsByStatus(status, { limit: 50 });
      if (requestId !== requestIdRef.current) return;
      setTeams(result.teams);
      setNextToken(result.nextPageToken);
      setHasMore(Boolean(result.nextPageToken));
    } catch (err) {
      if (requestId !== requestIdRef.current) return;
      setError(err as Error);
    } finally {
      if (requestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [status]);

  const handleLoadMore = async () => {
    if (!nextToken || loadingMore) return;
    const requestId = requestIdRef.current;
    setLoadingMore(true);
    try {
      const result =
        status === "all"
          ? await getAllUserTeams({ limit: 50, startAfter: nextToken })
          : await getTeamsByStatus(status, {
              limit: 50,
              startAfter: nextToken,
            });
      if (requestId !== requestIdRef.current) return;
      setTeams((prev) => [...prev, ...result.teams]);
      setNextToken(result.nextPageToken);
      setHasMore(Boolean(result.nextPageToken));
    } catch {
      if (requestId !== requestIdRef.current) return;
      showToast("Failed to load more teams", "error");
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingMore(false);
      }
    }
  };

  useEffect(() => {
    void fetchInitialTeams();
    return () => {
      requestIdRef.current += 1;
    };
  }, [fetchInitialTeams, retryTrigger]);

  const handleStatusChange = async (team: Team, newStatus: TeamStatus) => {
    if (!team.id || !team.userId) return;

    let action = "Reset to Pending";
    if (newStatus === "approved") {
      action = "Approve";
    } else if (newStatus === "rejected") {
      action = "Reject";
    }

    const confirmed = await confirm({
      message: `${action} "${team.name}"?`,
      title: `${action} Confirmation`,
      confirmText: action,
      cancelText: "Cancel",
    });
    if (!confirmed) return;

    setProcessingId(team.id);
    try {
      await updateTeamStatus(team.userId, team.id, newStatus);
      clearQueryCache("teams:approved");
      await fetchInitialTeams();
      showToast(
        `Team "${team.name}" ${action.toLowerCase()}ed successfully.`,
        "success"
      );
    } catch (err) {
      console.error(err);
      // Error is handled by showing a toast notification to the user
      showToast(`Failed to ${action.toLowerCase()} team.`, "error");
    } finally {
      setProcessingId(null);
    }
  };

  const handleDeleteTeam = async (team: Team) => {
    if (!team.id || !team.userId) return;

    const confirmed = await confirm({
      message: `Are you sure you want to delete "${team.name}"? This action cannot be undone.`,
      title: "Delete Confirmation",
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (!confirmed) return;

    setProcessingId(team.id);
    try {
      await deleteUserTeam(team.userId, team.id);
      clearQueryCache("teams:approved");
      await fetchInitialTeams();
      showToast(`Team "${team.name}" deleted successfully.`, "success");
    } catch (err) {
      console.error(err);
      showToast(`Failed to delete team.`, "error");
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="animate-fade-in py-20 text-center text-white">
        Loading {status} teams...
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-fade-in rounded-xl border border-red-500/50 bg-red-900/20 p-6 text-center text-red-200">
        <h3 className="mb-2 text-lg font-bold">Error loading teams</h3>
        <p className="text-sm opacity-80">{error.message}</p>
        <button
          type="button"
          onClick={() => setRetryTrigger((prev) => prev + 1)}
          className="mt-4 rounded bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {teams.map((team) => (
        <div
          key={team.id}
          className="relative flex flex-col rounded-xl border border-slate-700 bg-slate-800 p-4 text-white shadow-lg transition-transform hover:-translate-y-1"
        >
          <div className="mb-4 flex-1">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-lg font-bold">{team.name}</h3>
              <div className="flex items-center gap-2">
                <StatusBadge status={team.status || "draft"} />
                <Button
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    navigate(`/admin/edit-team/${team.userId}/${team.id}`)
                  }
                  className="bg-blue-600/20 text-blue-400 hover:bg-blue-600"
                  icon={Edit}
                >
                  {""}
                </Button>
              </div>
            </div>
            <p className="text-xs text-slate-500">By User ID: {team.userId}</p>
            {Array.isArray(team.members) && team.members.length > 0 && (
              <div className="mt-3 flex gap-2">
                {team.members.slice(0, 6).map((m, i) => (
                  <PokemonSpriteCircle
                    key={m?.name || i}
                    pokemonName={m?.name}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="mt-4 flex gap-2 border-t border-slate-700 pt-4">
            {(status === "pending" ||
              (status === "all" && team.status === "pending")) && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handleStatusChange(team, "approved")}
                  disabled={!!processingId}
                  className="flex-1 bg-green-600 hover:bg-green-500"
                  icon={Check}
                >
                  Approve
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleStatusChange(team, "rejected")}
                  disabled={!!processingId}
                  className="flex-1"
                  icon={X}
                >
                  Reject
                </Button>
              </>
            )}
            {(status === "approved" ||
              (status === "all" && team.status === "approved")) && (
              <Button
                variant="danger"
                size="sm"
                onClick={() => handleStatusChange(team, "rejected")}
                disabled={!!processingId}
                className="flex-1"
                icon={X}
              >
                Revoke Approval
              </Button>
            )}
            {(status === "rejected" ||
              (status === "all" && team.status === "rejected")) && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleStatusChange(team, "pending")}
                disabled={!!processingId}
                className="flex-1"
                icon={RotateCcw}
              >
                Move to Pending
              </Button>
            )}
            {status === "all" && (!team.status || team.status === "draft") && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleStatusChange(team, "pending")}
                disabled={!!processingId}
                className="flex-1"
                icon={Check}
              >
                Publish
              </Button>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleDeleteTeam(team)}
              disabled={!!processingId}
              className="px-3"
              icon={Trash2}
            >
              {""}
            </Button>
          </div>
        </div>
      ))}
      {hasMore && (
        <div className="col-span-full mt-4 flex justify-center">
          <Button
            variant="secondary"
            size="md"
            onClick={handleLoadMore}
            disabled={loadingMore}
          >
            {loadingMore ? "Loading more..." : "Load More Teams"}
          </Button>
        </div>
      )}
    </div>
  );
};

export default AdminTeamList;
