import rawBossFights from "@/data/bossFights.json" with { type: "json" };
import rawPickup from "@/data/pickup.json" with { type: "json" };
import rawRaids from "@/data/raids.json" with { type: "json" };
import rawSuperTrainers from "@/data/superTrainers.json" with { type: "json" };
import rawTrainerRerun from "@/data/trainerRerun.json" with { type: "json" };
import type { BossFight } from "@/types/bossFights";
import type { PickupRegion } from "@/types/pickup";
import type { Raid } from "@/types/raids";
import type { SuperTrainer } from "@/types/superTrainers";
import type { TrainerRerunData } from "@/types/trainerRerun";

export const bossFightsData: BossFight[] = [
  ...(rawBossFights as unknown as BossFight[]),
].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

export const pickupRegions: PickupRegion[] = [
  ...(rawPickup as PickupRegion[]),
].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

export const raidsData: Raid[] = [...(rawRaids as Raid[])].sort((a, b) => {
  if (a.stars !== b.stars) {
    return a.stars - b.stars;
  }
  return a.name.localeCompare(b.name);
});

export const raidsMap = new Map<string, Raid>(
  raidsData.map((r) => [r.name, r])
);

export const raidStarLevels: number[] = [
  ...new Set(raidsData.map((r) => r.stars)),
].sort((a, b) => a - b);

export const superTrainersData: SuperTrainer[] = [
  ...(rawSuperTrainers as SuperTrainer[]),
].sort((a, b) => (a.name || "").localeCompare(b.name || ""));

export const trainerRerunData: TrainerRerunData =
  rawTrainerRerun as TrainerRerunData;
