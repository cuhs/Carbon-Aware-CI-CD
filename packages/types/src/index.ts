export type CloudProvider = "aws" | "gcp" | "azure";

export interface CarbonIntensityRecord {
  zoneId: string;
  zoneName?: string;
  carbonIntensity: number;
  fossilFuelPercentage?: number;
  renewablePercentage?: number;
  fetchedAt?: Date;
}

export interface RankedRegion {
  provider: "aws" | "gcp";
  regionId: string;
  regionName: string;
  zoneId: string;
  carbonIntensity: number;
  fossilFuelPercentage: number | null;
  renewablePercentage: number | null;
  rank: number;
}

export interface CarbonSaving {
  chosenRegion: string;
  defaultRegion: string;
  chosenIntensity: number;
  defaultIntensity: number;
  estimatedComputeMinutes: number;
  carbonSavedKg: number;
  milesSavedEquiv: number;
}

export interface PRDiff {
  filesChanged: number;
  linesAdded: number;
  linesDeleted: number;
  linesChanged: number;
  hasDependencyChanges: boolean;
}

export interface BuildEventInput {
  repoOwner: string;
  repoName: string;
  prNumber: number;
  prTitle: string;
  prUrl: string;
  commitSha: string;
  defaultRegion: string;
  chosenRegion: string;
  defaultCarbon: number;
  chosenCarbon: number;
  carbonSavedKg: number;
  milesSavedEquiv: number;
  estimatedMinutes: number;
  orgId: string;
}

export interface OrgStats {
  orgId: string;
  orgName: string;
  totalBuilds: number;
  totalCarbonSavedKg: number;
  totalMilesSaved: number;
  repos: string[];
  updatedAt: Date;
}
