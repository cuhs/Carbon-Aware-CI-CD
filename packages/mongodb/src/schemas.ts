import mongoose, { Model, Schema } from "mongoose";

export interface BuildEventDocument {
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
  createdAt: Date;
}

export interface OrgStatsDocument {
  orgId: string;
  orgName: string;
  totalBuilds: number;
  totalCarbonSavedKg: number;
  totalMilesSaved: number;
  repos: string[];
  updatedAt: Date;
}

const BuildEventSchema = new Schema<BuildEventDocument>({
  repoOwner: String,
  repoName: String,
  prNumber: Number,
  prTitle: String,
  prUrl: String,
  commitSha: String,
  defaultRegion: String,
  chosenRegion: String,
  defaultCarbon: Number,
  chosenCarbon: Number,
  carbonSavedKg: Number,
  milesSavedEquiv: Number,
  estimatedMinutes: Number,
  orgId: String,
  createdAt: { type: Date, default: Date.now },
});

BuildEventSchema.index({ orgId: 1, createdAt: -1 });
BuildEventSchema.index({ repoOwner: 1, repoName: 1, prNumber: 1, commitSha: 1 });

const OrgStatsSchema = new Schema<OrgStatsDocument>({
  orgId: String,
  orgName: String,
  totalBuilds: { type: Number, default: 0 },
  totalCarbonSavedKg: { type: Number, default: 0 },
  totalMilesSaved: { type: Number, default: 0 },
  repos: [String],
  updatedAt: { type: Date, default: Date.now },
});

OrgStatsSchema.index({ orgId: 1 }, { unique: true });

export const BuildEvent =
  (mongoose.models.BuildEvent as Model<BuildEventDocument> | undefined) ??
  mongoose.model<BuildEventDocument>("BuildEvent", BuildEventSchema);

export const OrgStats =
  (mongoose.models.OrgStats as Model<OrgStatsDocument> | undefined) ??
  mongoose.model<OrgStatsDocument>("OrgStats", OrgStatsSchema);
