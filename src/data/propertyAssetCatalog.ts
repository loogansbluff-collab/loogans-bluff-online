import { townData } from "@/data/town";

const CITY_HELD_IDS = new Set([
  "LB-JAIL-001",
  "LB-COPSHOP-001",
  "LB-MEDICAL-001",
  "LB-HOSPITAL-001", // Public hospital exterior, never a property for sale.
  "LB-FIREHALL-001",
  "LB-TOWNHALL-001",
  "LB-COMMUNITY-001",
  "LB-TUNES-001", // Public concert venue, excluded from property pricing.
]);

// The factory is exterior-only until its gameplay and ownership are decided.
const UNRELEASED_PROPERTY_IDS = new Set(["LB-SOCKFACTORY-001"]);

function unavailableProperty(id: string) {
  return CITY_HELD_IDS.has(id) || UNRELEASED_PROPERTY_IDS.has(id);
}

export const PRICE_BANDS = [0.10, 0.15, 0.20, 0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55, 0.60, 0.65, 0.70] as const;

export type PropertyAssetCatalogItem = {
  id: string;
  name: string;
  width: number;
  height: number;
  depth: number;
  volume: number;
  governmentPriceSol: number;
};

type BaseCatalogItem = Omit<PropertyAssetCatalogItem, "governmentPriceSol">;

const baseCatalog: BaseCatalogItem[] = townData.buildings
  .filter((building) => !unavailableProperty(building.id))
  .map((building) => {
    const [width, height, depth] = building.size;
    return {
      id: building.id,
      name: building.name,
      width,
      height,
      depth,
      volume: width * height * depth,
    };
  });

if (baseCatalog.length !== 68) {
  throw new Error(`Property Asset catalog must contain exactly 68 items; found ${baseCatalog.length}`);
}

const uniqueVolumes = Array.from(new Set(baseCatalog.map((asset) => asset.volume))).sort((a, b) => a - b);
const lastVolumeIndex = uniqueVolumes.length - 1;

const priceByVolume = new Map<number, number>(
  uniqueVolumes.map((volume, index) => {
    const bandIndex = lastVolumeIndex === 0
      ? 0
      : Math.round((index / lastVolumeIndex) * (PRICE_BANDS.length - 1));
    return [volume, PRICE_BANDS[bandIndex]];
  }),
);

export const propertyAssetCatalog: PropertyAssetCatalogItem[] = baseCatalog
  .map((asset) => ({
    ...asset,
    governmentPriceSol: priceByVolume.get(asset.volume) ?? PRICE_BANDS[0],
  }))
  .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: "base" }));

if (propertyAssetCatalog.some((asset) => unavailableProperty(asset.id))) {
  throw new Error("Property Asset catalog contains an unavailable building");
}

if (propertyAssetCatalog.some((asset) => !PRICE_BANDS.includes(asset.governmentPriceSol as (typeof PRICE_BANDS)[number]))) {
  throw new Error("Property Asset catalog contains a price outside PRICE_BANDS");
}

const priceByMold = new Map<string, number>();
for (const asset of propertyAssetCatalog) {
  const moldKey = `${asset.width}x${asset.height}x${asset.depth}`;
  const existingPrice = priceByMold.get(moldKey);
  if (existingPrice !== undefined && existingPrice !== asset.governmentPriceSol) {
    throw new Error(`Equal-size Property Asset mold split across prices: ${moldKey}`);
  }
  priceByMold.set(moldKey, asset.governmentPriceSol);
}

const sortedByVolume = [...propertyAssetCatalog].sort((a, b) => a.volume - b.volume);
for (let index = 1; index < sortedByVolume.length; index += 1) {
  if (sortedByVolume[index].governmentPriceSol < sortedByVolume[index - 1].governmentPriceSol) {
    throw new Error("Property Asset prices are not monotonic by volume");
  }
}

const smallestMold = propertyAssetCatalog.filter(
  (asset) => asset.width === 3.5 && asset.height === 3.2 && asset.depth === 4,
);
if (smallestMold.length !== 5 || smallestMold.some((asset) => asset.governmentPriceSol !== 0.10)) {
  throw new Error("Smallest 3.5x3.2x4 Property Assets must all be 0.10 SOL");
}

const largestMold = propertyAssetCatalog.filter(
  (asset) => asset.width === 5.8 && asset.height === 4.6 && asset.depth === 6.4,
);
if (largestMold.length !== 3 || largestMold.some((asset) => asset.governmentPriceSol !== 0.70)) {
  throw new Error("Largest 5.8x4.6x6.4 Property Assets must all be 0.70 SOL");
}
