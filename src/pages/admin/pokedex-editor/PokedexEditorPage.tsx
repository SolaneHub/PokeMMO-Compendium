import { Plus, RefreshCw, Save, Search, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

import Button from "@/components/ui/Button";
import PageTitle from "@/components/ui/PageTitle";
import { POKEMON_TYPES } from "@/constants/calculatorConstants";
import { useConfirm } from "@/context/ConfirmationContext";
import { useMoves } from "@/context/MovesContext";
import { usePokedexContext } from "@/context/PokedexContext";
import { useToast } from "@/context/ToastContext";
import {
  deletePokedexEntry,
  savePokedexEntry,
  updatePokedexSummary,
} from "@/firebase/services/pokedexService";
import type {
  BaseStats,
  Evolution,
  Location,
  MoveLearnMethod,
  Pokemon,
  PokemonMove,
  PokemonType,
  PokemonYields,
} from "@/types/pokemon";

const INITIAL_POKEMON_STATE: Pokemon = {
  id: 0,
  dexId: 0,
  name: "",
  types: [],
  obtainable: true,
  expType: "Medium Fast",
  catchRate: 45,
  genderRatio: 127,
  height: 0,
  weight: 0,
  eggGroups: [],
  abilities: { main: [], hidden: null },
  baseStats: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
  yields: {
    exp: 0,
    evHp: 0,
    evAtk: 0,
    evDef: 0,
    evSpa: 0,
    evSpd: 0,
    evSpe: 0,
  },
  tiers: ["Untiered"],
  heldItems: [],
  evolutions: [],
  moves: [],
  locations: [],
};

const LEARN_METHODS: MoveLearnMethod[] = [
  "level",
  "TM",
  "EGG",
  "TUTOR",
  "EVOLVE",
  "PREVO",
  "SPECIAL",
  "EGG & ITEM",
];

const PokedexEditorPage = () => {
  const {
    fullList: pokedex,
    isLoading: loading,
    refetch,
    getPokemonDetails,
  } = usePokedexContext();
  const { moves: masterMoves, movesByName } = useMoves();
  const showToast = useToast();
  const confirm = useConfirm();

  const [selectedPokemonId, setSelectedPokemonId] = useState<number | null>(
    null
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [formData, setFormData] = useState<Pokemon>(INITIAL_POKEMON_STATE);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const filteredList = (pokedex || []).filter(
    (p) =>
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(p.id).includes(searchTerm)
  );

  useEffect(() => {
    let active = true;
    const loadSelected = async () => {
      if (selectedPokemonId == null) {
        setFormData(INITIAL_POKEMON_STATE);
        return;
      }

      setIsLoadingDetails(true);
      const details = await getPokemonDetails(selectedPokemonId);
      if (!active) return;

      if (details) {
        setFormData(structuredClone(details));
      } else {
        const fallback = pokedex.find((p) => p.id === selectedPokemonId);
        setFormData(
          fallback ? structuredClone(fallback) : INITIAL_POKEMON_STATE
        );
      }
      setIsLoadingDetails(false);
    };

    loadSelected();
    return () => {
      active = false;
    };
  }, [selectedPokemonId, getPokemonDetails, pokedex]);

  const handleSave = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.name || formData.id <= 0) {
      showToast("Valid numeric ID and Name are required.", "error");
      return;
    }

    setIsSaving(true);
    try {
      await savePokedexEntry(formData);
      const updatedList = pokedex.some((p) => p.id === formData.id)
        ? pokedex.map((p) => (p.id === formData.id ? formData : p))
        : [...pokedex, formData];
      await updatePokedexSummary(updatedList);
      await refetch();
      showToast(`${formData.name} saved successfully!`, "success");
    } catch (error) {
      console.error("Error saving Pokemon:", error);
      showToast("Failed to save Pokemon.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!formData.id) return;
    const confirmed = await confirm({
      title: "Delete Pokemon",
      message: `Are you sure you want to delete ${formData.name}?`,
      confirmText: "Delete",
      cancelText: "Cancel",
    });
    if (!confirmed) return;

    setIsSaving(true);
    try {
      await deletePokedexEntry(formData.id);
      const updatedList = pokedex.filter((p) => p.id !== formData.id);
      await updatePokedexSummary(updatedList);
      await refetch();
      setSelectedPokemonId(null);
      setFormData(INITIAL_POKEMON_STATE);
      showToast(`${formData.name} deleted.`, "success");
    } catch (error) {
      console.error("Error deleting Pokemon:", error);
      showToast("Failed to delete Pokemon.", "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatChange = (stat: keyof BaseStats, value: string) => {
    setFormData((prev) => ({
      ...prev,
      baseStats: {
        ...prev.baseStats,
        [stat]: Number.parseInt(value, 10) || 0,
      },
    }));
  };

  const handleYieldChange = (field: keyof PokemonYields, value: string) => {
    setFormData((prev) => ({
      ...prev,
      yields: {
        ...prev.yields,
        [field]: Number.parseInt(value, 10) || 0,
      },
    }));
  };

  const handleToggleType = (type: PokemonType) => {
    setFormData((prev) => {
      const exists = prev.types.includes(type);
      const next = exists
        ? prev.types.filter((t) => t !== type)
        : prev.types.length < 2
          ? [...prev.types, type]
          : [prev.types[1] ?? type, type];
      return { ...prev, types: next };
    });
  };

  const addMove = () => {
    const newMove: PokemonMove = {
      id: 0,
      name: "",
      learnMethod: "level",
      level: 1,
    };
    setFormData((prev) => ({ ...prev, moves: [...prev.moves, newMove] }));
  };

  const updateMove = (idx: number, patch: Partial<PokemonMove>) => {
    setFormData((prev) => {
      const next = [...prev.moves];
      const existing = next[idx];
      if (!existing) return prev;
      const merged = { ...existing, ...patch };
      if (patch.name) {
        const master = movesByName.get(patch.name.toLowerCase());
        if (master) merged.id = master.id;
      }
      next[idx] = merged;
      return { ...prev, moves: next };
    });
  };

  const removeMove = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      moves: prev.moves.filter((_, i) => i !== idx),
    }));
  };

  const addEvolution = () => {
    const newEvo: Evolution = { id: 0, name: "", type: "LEVEL", val: 16 };
    setFormData((prev) => ({
      ...prev,
      evolutions: [...prev.evolutions, newEvo],
    }));
  };

  const updateEvolution = (idx: number, patch: Partial<Evolution>) => {
    setFormData((prev) => {
      const next = [...prev.evolutions];
      const existing = next[idx];
      if (!existing) return prev;
      next[idx] = { ...existing, ...patch };
      return { ...prev, evolutions: next };
    });
  };

  const removeEvolution = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      evolutions: prev.evolutions.filter((_, i) => i !== idx),
    }));
  };

  const addLocation = () => {
    const newLoc: Location = {
      region: "Kanto",
      location: "",
      type: "Grass",
      minLevel: 1,
      maxLevel: 5,
      season: "Any",
      rarityMorning: "Common",
      rarityDay: "Common",
      rarityNight: "Common",
    };
    setFormData((prev) => ({
      ...prev,
      locations: [...prev.locations, newLoc],
    }));
  };

  const updateLocation = (idx: number, patch: Partial<Location>) => {
    setFormData((prev) => {
      const next = [...prev.locations];
      const existing = next[idx];
      if (!existing) return prev;
      next[idx] = { ...existing, ...patch };
      return { ...prev, locations: next };
    });
  };

  const removeLocation = (idx: number) => {
    setFormData((prev) => ({
      ...prev,
      locations: prev.locations.filter((_, i) => i !== idx),
    }));
  };

  return (
    <div className="mx-auto max-w-7xl p-4 text-white">
      <PageTitle title="Pokedex Editor" />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Pokedex Editor</h1>
        <Button
          variant="secondary"
          size="sm"
          icon={Plus}
          onClick={() => {
            setSelectedPokemonId(null);
            const nextId =
              pokedex.length > 0
                ? Math.max(...pokedex.map((p) => p.id)) + 1
                : 1;
            setFormData({
              ...INITIAL_POKEMON_STATE,
              id: nextId,
              dexId: nextId,
            });
          }}
        >
          New Pokemon
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Sidebar List */}
        <div className="rounded-xl border border-white/10 bg-[#1a1b20] p-4 lg:col-span-3">
          <div className="relative mb-3">
            <Search
              size={16}
              className="absolute top-2.5 left-3 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-lg bg-slate-800 py-2 pr-3 pl-9 text-sm text-white focus:ring-1 focus:ring-blue-500 focus:outline-none"
            />
          </div>

          {loading ? (
            <div className="py-8 text-center text-sm text-slate-400">
              Loading...
            </div>
          ) : (
            <div className="max-h-[70vh] space-y-1 overflow-y-auto">
              {filteredList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPokemonId(p.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    selectedPokemonId === p.id
                      ? "bg-blue-600 text-white"
                      : "hover:bg-white/5"
                  }`}
                >
                  <span className="truncate font-medium">{p.name}</span>
                  <span className="font-mono text-xs text-slate-400">
                    #{String(p.id).padStart(3, "0")}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Editor Form */}
        <div className="rounded-xl border border-white/10 bg-[#1a1b20] p-6 lg:col-span-9">
          {isLoadingDetails ? (
            <div className="flex h-40 items-center justify-center gap-2 text-slate-400">
              <RefreshCw className="animate-spin" size={18} />
              <span>Loading details...</span>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <h2 className="text-lg font-bold">
                  {formData.name || "New Pokemon"}
                </h2>
                <div className="flex gap-2">
                  {selectedPokemonId != null && (
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      icon={Trash2}
                      onClick={handleDelete}
                      disabled={isSaving}
                    >
                      Delete
                    </Button>
                  )}
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    icon={Save}
                    disabled={isSaving}
                  >
                    {isSaving ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>

              {/* Core Info */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div>
                  <label
                    htmlFor="pokemon-id"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    ID
                  </label>
                  <input
                    id="pokemon-id"
                    type="number"
                    value={formData.id}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        id: Number.parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="pokemon-dex-id"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Dex ID
                  </label>
                  <input
                    id="pokemon-dex-id"
                    type="number"
                    value={formData.dexId}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        dexId: Number.parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label
                    htmlFor="pokemon-name"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Name
                  </label>
                  <input
                    id="pokemon-name"
                    value={formData.name}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, name: e.target.value }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                    required
                  />
                </div>
              </div>

              {/* Types */}
              <div>
                <span className="mb-2 block text-xs font-bold text-slate-400 uppercase">
                  Types (max 2)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {POKEMON_TYPES.map((type) => {
                    const selected = formData.types.includes(
                      type as PokemonType
                    );
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleToggleType(type as PokemonType)}
                        className={`rounded px-2.5 py-1 text-xs font-semibold transition-colors ${
                          selected
                            ? "bg-blue-600 text-white"
                            : "bg-slate-800 text-slate-400 hover:text-white"
                        }`}
                      >
                        {type}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                <div>
                  <label
                    htmlFor="pokemon-catch-rate"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Catch Rate
                  </label>
                  <input
                    id="pokemon-catch-rate"
                    type="number"
                    value={formData.catchRate}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        catchRate: Number.parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pokemon-gender-ratio"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Gender Ratio (0-255)
                  </label>
                  <input
                    id="pokemon-gender-ratio"
                    type="number"
                    value={formData.genderRatio}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        genderRatio: Number.parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pokemon-height"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Height (dm)
                  </label>
                  <input
                    id="pokemon-height"
                    type="number"
                    value={formData.height}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        height: Number.parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pokemon-weight"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Weight (hg)
                  </label>
                  <input
                    id="pokemon-weight"
                    type="number"
                    value={formData.weight}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        weight: Number.parseInt(e.target.value, 10) || 0,
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label
                    htmlFor="pokemon-exp-type"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Growth Rate
                  </label>
                  <input
                    id="pokemon-exp-type"
                    value={formData.expType}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        expType: e.target.value,
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pokemon-tiers"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Tiers (comma-separated)
                  </label>
                  <input
                    id="pokemon-tiers"
                    value={formData.tiers.join(", ")}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        tiers: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-slate-300">
                    <input
                      type="checkbox"
                      checked={formData.obtainable}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          obtainable: e.target.checked,
                        }))
                      }
                    />
                    Obtainable in PokéMMO
                  </label>
                </div>
              </div>

              {/* Abilities & Egg Groups */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label
                    htmlFor="pokemon-main-abilities"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Main Abilities (comma-separated)
                  </label>
                  <input
                    id="pokemon-main-abilities"
                    value={formData.abilities.main.join(", ")}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        abilities: {
                          ...prev.abilities,
                          main: e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        },
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pokemon-hidden-ability"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Hidden Ability
                  </label>
                  <input
                    id="pokemon-hidden-ability"
                    value={formData.abilities.hidden || ""}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        abilities: {
                          ...prev.abilities,
                          hidden: e.target.value.trim() || null,
                        },
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="pokemon-egg-groups"
                    className="mb-1 block text-xs font-bold text-slate-400 uppercase"
                  >
                    Egg Groups (comma-separated)
                  </label>
                  <input
                    id="pokemon-egg-groups"
                    value={formData.eggGroups.join(", ")}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        eggGroups: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      }))
                    }
                    className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                  />
                </div>
              </div>

              {/* Base Stats */}
              <div>
                <h3 className="mb-2 text-xs font-bold text-slate-400 uppercase">
                  Base Stats
                </h3>
                <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
                  {(["hp", "atk", "def", "spa", "spd", "spe"] as const).map(
                    (stat) => (
                      <div key={stat}>
                        <label
                          htmlFor={`stat-${stat}`}
                          className="mb-1 block text-[10px] font-bold text-slate-400 uppercase"
                        >
                          {stat}
                        </label>
                        <input
                          id={`stat-${stat}`}
                          type="number"
                          value={formData.baseStats[stat]}
                          onChange={(e) =>
                            handleStatChange(stat, e.target.value)
                          }
                          className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                        />
                      </div>
                    )
                  )}
                </div>
              </div>

              {/* Yields */}
              <div>
                <h3 className="mb-2 text-xs font-bold text-slate-400 uppercase">
                  EXP & EV Yields
                </h3>
                <div className="grid grid-cols-4 gap-2 md:grid-cols-7">
                  {(
                    [
                      ["exp", "EXP"],
                      ["evHp", "HP"],
                      ["evAtk", "Atk"],
                      ["evDef", "Def"],
                      ["evSpa", "SpA"],
                      ["evSpd", "SpD"],
                      ["evSpe", "Spe"],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label
                        htmlFor={`yield-${field}`}
                        className="mb-1 block text-[10px] font-bold text-slate-400 uppercase"
                      >
                        {label}
                      </label>
                      <input
                        id={`yield-${field}`}
                        type="number"
                        value={formData.yields[field]}
                        onChange={(e) =>
                          handleYieldChange(field, e.target.value)
                        }
                        className="w-full rounded bg-slate-800 p-2 text-sm text-white"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Evolutions */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-400 uppercase">
                    Evolutions ({formData.evolutions.length})
                  </h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Plus}
                    onClick={addEvolution}
                  >
                    Add Evolution
                  </Button>
                </div>
                <div className="space-y-2">
                  {formData.evolutions.map((evo, idx) => (
                    <div
                      key={`${evo.id}-${idx}`}
                      className="grid grid-cols-12 items-center gap-2 rounded bg-slate-800/50 p-2"
                    >
                      <input
                        type="number"
                        placeholder="ID"
                        value={evo.id}
                        onChange={(e) =>
                          updateEvolution(idx, {
                            id: Number.parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Name"
                        value={evo.name}
                        onChange={(e) =>
                          updateEvolution(idx, { name: e.target.value })
                        }
                        className="col-span-3 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Type (LEVEL, ITEM...)"
                        value={evo.type}
                        onChange={(e) =>
                          updateEvolution(idx, { type: e.target.value })
                        }
                        className="col-span-3 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Val"
                        value={evo.val}
                        onChange={(e) =>
                          updateEvolution(idx, {
                            val: Number.parseInt(e.target.value, 10) || 0,
                          })
                        }
                        className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Item Name"
                        value={evo.itemName || ""}
                        onChange={(e) =>
                          updateEvolution(idx, {
                            itemName: e.target.value || undefined,
                          })
                        }
                        className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeEvolution(idx)}
                        className="col-span-1 flex justify-center text-red-400 hover:text-red-300"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Moves */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-400 uppercase">
                    Moves ({formData.moves.length})
                  </h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Plus}
                    onClick={addMove}
                  >
                    Add Move
                  </Button>
                </div>
                <datalist id="master-moves-list">
                  {masterMoves.map((m) => (
                    <option key={m.id} value={m.name} />
                  ))}
                </datalist>
                <div className="max-h-60 space-y-2 overflow-y-auto">
                  {formData.moves.map((mv, idx) => (
                    <div
                      key={`${mv.id}-${mv.learnMethod}-${idx}`}
                      className="grid grid-cols-12 items-center gap-2 rounded bg-slate-800/50 p-2"
                    >
                      <select
                        value={mv.learnMethod}
                        onChange={(e) =>
                          updateMove(idx, {
                            learnMethod: e.target.value as MoveLearnMethod,
                          })
                        }
                        className="col-span-3 rounded bg-slate-700 p-1.5 text-xs text-white"
                      >
                        {LEARN_METHODS.map((method) => (
                          <option key={method} value={method}>
                            {method}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        placeholder="Lvl"
                        value={mv.level ?? ""}
                        onChange={(e) =>
                          updateMove(idx, {
                            level: e.target.value
                              ? Number.parseInt(e.target.value, 10)
                              : undefined,
                          })
                        }
                        className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        list="master-moves-list"
                        placeholder="Move Name"
                        value={mv.name}
                        onChange={(e) =>
                          updateMove(idx, { name: e.target.value })
                        }
                        className="col-span-6 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeMove(idx)}
                        className="col-span-1 flex justify-center text-red-400 hover:text-red-300"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Locations */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-400 uppercase">
                    Locations ({formData.locations.length})
                  </h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={Plus}
                    onClick={addLocation}
                  >
                    Add Location
                  </Button>
                </div>
                <div className="max-h-60 space-y-2 overflow-y-auto">
                  {formData.locations.map((loc, idx) => (
                    <div
                      key={`${loc.region}-${loc.location}-${idx}`}
                      className="grid grid-cols-12 items-center gap-2 rounded bg-slate-800/50 p-2"
                    >
                      <input
                        placeholder="Region"
                        value={loc.region}
                        onChange={(e) =>
                          updateLocation(idx, { region: e.target.value })
                        }
                        className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Location"
                        value={loc.location}
                        onChange={(e) =>
                          updateLocation(idx, { location: e.target.value })
                        }
                        className="col-span-4 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Method"
                        value={loc.type}
                        onChange={(e) =>
                          updateLocation(idx, { type: e.target.value })
                        }
                        className="col-span-2 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Min"
                        value={loc.minLevel}
                        onChange={(e) =>
                          updateLocation(idx, {
                            minLevel: Number.parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Max"
                        value={loc.maxLevel}
                        onChange={(e) =>
                          updateLocation(idx, {
                            maxLevel: Number.parseInt(e.target.value, 10) || 1,
                          })
                        }
                        className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <input
                        placeholder="Rarity"
                        value={loc.rarityDay}
                        onChange={(e) =>
                          updateLocation(idx, {
                            rarityMorning: e.target.value,
                            rarityDay: e.target.value,
                            rarityNight: e.target.value,
                          })
                        }
                        className="col-span-1 rounded bg-slate-700 p-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => removeLocation(idx)}
                        className="col-span-1 flex justify-center text-red-400 hover:text-red-300"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default PokedexEditorPage;
