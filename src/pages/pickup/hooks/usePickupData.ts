import rawPickup from "@/data/pickup.json";
import { type PickupRegion, PickupRegionSchema } from "@/types/pickup";

const regions: PickupRegion[] = (rawPickup as unknown[])
  .map((item) => PickupRegionSchema.safeParse(item))
  .filter((r) => r.success)
  .map((r) => r.data)
  .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

export const usePickupData = () => {
  return {
    regions,
    isLoading: false,
    error: null as Error | null,
  };
};

export type UsePickupDataReturn = ReturnType<typeof usePickupData>;
