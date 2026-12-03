import { CheckCircle, Database, Upload } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

import PageLayout from "@/components/PageLayout";
import Button from "@/components/ui/Button";
import ErrorBoundary from "@/components/ui/ErrorBoundary";
import { useAuth } from "@/context/AuthContext";
import { useConfirm } from "@/context/ConfirmationContext";
import { useMoves } from "@/context/MovesContext";
import { usePokedexContext } from "@/context/PokedexContext";
import { useToast } from "@/context/ToastContext";
import { replaceAllMoves } from "@/firebase/services/movesService";
import { replaceAllPokedex } from "@/firebase/services/pokedexService";
import { clearQueryCacheByPrefix } from "@/hooks/useDataQuery";
import AdminTeamList from "@/pages/admin/components/AdminTeamList";
import type { TeamStatus } from "@/types/teams";
import {
  type RawDumpMonster,
  type RawDumpSkill,
  transformDumpMonsters,
  transformDumpSkills,
} from "@/utils/dumpTransformer";

const AdminDashboardPage = () => {
  const { loading: authLoading } = useAuth();
  const { refetch: refetchPokedex } = usePokedexContext();
  const { refetch: refetchMoves } = useMoves();
  const [activeTab, setActiveTab] = useState<TeamStatus | "all" | "system">(
    "all"
  );
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState<string>("");
  const [skillsFile, setSkillsFile] = useState<File | null>(null);
  const [monstersFile, setMonstersFile] = useState<File | null>(null);
  const navigate = useNavigate();
  const showToast = useToast();
  const confirm = useConfirm();

  const tabs: { id: TeamStatus | "all" | "system"; label: string }[] = [
    { id: "all", label: "All Teams" },
    { id: "pending", label: "Pending" },
    { id: "approved", label: "Approved" },
    { id: "rejected", label: "Rejected" },
    { id: "system", label: "System" },
  ];

  const handleImportDump = async () => {
    if (!skillsFile && !monstersFile) {
      showToast(
        "Please select skills.json and/or monsters.json first.",
        "error"
      );
      return;
    }

    const targets = [
      skillsFile ? "Moves (skills.json)" : null,
      monstersFile ? "Pokédex (monsters.json)" : null,
    ]
      .filter(Boolean)
      .join(" and ");

    const confirmed = await confirm({
      title: "Replace Database from Dump",
      message: `This will completely replace ${targets} in Firestore and regenerate summaries. Continue?`,
      confirmText: "Replace Database",
      cancelText: "Cancel",
    });
    if (!confirmed) return;

    setIsImporting(true);
    try {
      const results: string[] = [];

      if (skillsFile) {
        setImportProgress("Parsing skills.json...");
        const rawSkills = JSON.parse(await skillsFile.text()) as RawDumpSkill[];
        const moves = transformDumpSkills(rawSkills);
        const count = await replaceAllMoves(moves, (done, total) => {
          setImportProgress(`Uploading moves: ${done}/${total}`);
        });
        await refetchMoves();
        results.push(`${count} moves`);
      }

      if (monstersFile) {
        setImportProgress("Parsing monsters.json...");
        const rawMonsters = JSON.parse(
          await monstersFile.text()
        ) as RawDumpMonster[];
        const pokemon = transformDumpMonsters(rawMonsters);
        const count = await replaceAllPokedex(pokemon, (done, total) => {
          setImportProgress(`Uploading Pokédex: ${done}/${total}`);
        });
        clearQueryCacheByPrefix("pokemon:");
        await refetchPokedex();
        results.push(`${count} Pokémon`);
      }

      showToast(
        `Database replaced successfully! (${results.join(", ")})`,
        "success"
      );
      setSkillsFile(null);
      setMonstersFile(null);
    } catch (error) {
      console.error("Error importing PokéMMO dump:", error);
      showToast("Error importing PokéMMO dump.", "error");
    } finally {
      setIsImporting(false);
      setImportProgress("");
    }
  };

  if (authLoading) {
    return <div className="p-8 text-center text-white">Loading...</div>;
  }

  return (
    <PageLayout title="Admin Dashboard">
      <div className="mb-8 flex flex-col items-center space-y-2 text-center">
        <h1 className="flex items-center gap-3 text-3xl font-bold text-white">
          <CheckCircle className="text-blue-400" size={32} />
          Admin Dashboard
        </h1>
        <p className="text-slate-400">Manage user-submitted strategies.</p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-slate-700 pb-px">
        {tabs.map((tab) => (
          <button
            type="button"
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative px-4 pb-3 text-sm font-bold transition-all ${
              activeTab === tab.id
                ? "text-blue-400 after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-full after:bg-blue-500"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <ErrorBoundary>
        {activeTab === "system" ? (
          <div className="grid gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-700 bg-slate-800 p-6 shadow-lg">
              <div className="mb-4 flex items-center gap-3 text-blue-400">
                <Database size={24} />
                <h3 className="text-xl font-bold text-white">System Tools</h3>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-slate-700/50 p-4">
                  <div>
                    <h4 className="font-bold text-white">Pokedex Editor</h4>
                    <p className="text-sm text-slate-400">
                      Manage Pokemon data
                    </p>
                  </div>
                  <Button
                    onClick={() => navigate("/admin/pokedex-editor")}
                    variant="primary"
                    size="sm"
                  >
                    Open
                  </Button>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-slate-700/50 p-4">
                  <div>
                    <h4 className="font-bold text-white">Move Editor</h4>
                    <p className="text-sm text-slate-400">
                      Manage Moves master list
                    </p>
                  </div>
                  <Button
                    onClick={() => navigate("/admin/move-editor")}
                    variant="primary"
                    size="sm"
                  >
                    Open
                  </Button>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-slate-700/50 p-4">
                  <div>
                    <h4 className="font-bold text-white">
                      Database Migrations
                    </h4>
                    <p className="text-sm text-slate-400">
                      Run CLI import via{" "}
                      <code className="text-xs text-blue-300">
                        scripts/migrations/importDump.ts
                      </code>{" "}
                      or{" "}
                      <code className="text-xs text-blue-300">
                        scripts/migrations/migrate.ts
                      </code>
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-800 p-6 shadow-lg">
              <div className="mb-4 flex items-center gap-3 text-emerald-400">
                <Upload size={24} />
                <h3 className="text-xl font-bold text-white">
                  Import PokéMMO Dump
                </h3>
              </div>
              <p className="mb-4 text-sm text-slate-400">
                Replace the Firestore Pokédex and/or Moves collections directly
                from PokéMMO resource dump JSON files.
              </p>
              <div className="space-y-4">
                <div className="rounded-lg bg-slate-700/50 p-4">
                  <label
                    htmlFor="dump-skills-file"
                    className="mb-1.5 block text-xs font-bold text-slate-300 uppercase"
                  >
                    Moves Dump (skills.json)
                  </label>
                  <input
                    id="dump-skills-file"
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) => setSkillsFile(e.target.files?.[0] ?? null)}
                    disabled={isImporting}
                    className="block w-full text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-slate-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-500"
                  />
                </div>

                <div className="rounded-lg bg-slate-700/50 p-4">
                  <label
                    htmlFor="dump-monsters-file"
                    className="mb-1.5 block text-xs font-bold text-slate-300 uppercase"
                  >
                    Pokédex Dump (monsters.json)
                  </label>
                  <input
                    id="dump-monsters-file"
                    type="file"
                    accept=".json,application/json"
                    onChange={(e) =>
                      setMonstersFile(e.target.files?.[0] ?? null)
                    }
                    disabled={isImporting}
                    className="block w-full text-xs text-slate-300 file:mr-3 file:rounded file:border-0 file:bg-slate-600 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-slate-500"
                  />
                </div>

                {importProgress && (
                  <p className="text-xs font-medium text-blue-300">
                    {importProgress}
                  </p>
                )}

                <Button
                  onClick={handleImportDump}
                  variant="primary"
                  size="sm"
                  icon={Upload}
                  disabled={isImporting || (!skillsFile && !monstersFile)}
                >
                  {isImporting ? "Importing..." : "Import Dump"}
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <AdminTeamList status={activeTab} />
        )}
      </ErrorBoundary>
    </PageLayout>
  );
};

export default AdminDashboardPage;
