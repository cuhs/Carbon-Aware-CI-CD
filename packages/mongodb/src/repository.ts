import type { BuildEventInput } from "@greenci/types";
import { connectMongo } from "./client.js";
import { BuildEvent, BuildEventDocument, OrgStats } from "./schemas.js";

export async function logBuildEvent(input: BuildEventInput): Promise<void> {
  await connectMongo();
  await BuildEvent.create(input);
  const repo = `${input.repoOwner}/${input.repoName}`;
  await OrgStats.updateOne(
    { orgId: input.orgId },
    {
      $setOnInsert: { orgName: input.orgId },
      $inc: {
        totalBuilds: 1,
        totalCarbonSavedKg: input.carbonSavedKg,
        totalMilesSaved: input.milesSavedEquiv,
      },
      $addToSet: { repos: repo },
      $set: { updatedAt: new Date() },
    },
    { upsert: true },
  );
}

export async function getOrgStats(orgId = "org_demo") {
  await connectMongo();
  const stats = await OrgStats.findOne({ orgId }).lean();
  return (
    stats ?? {
      orgId,
      orgName: orgId,
      totalBuilds: 0,
      totalCarbonSavedKg: 0,
      totalMilesSaved: 0,
      repos: [],
      updatedAt: new Date(),
    }
  );
}

export async function getGlobalSavings(): Promise<number> {
  await connectMongo();
  const result = await OrgStats.aggregate<{ total: number }>([
    { $group: { _id: null, total: { $sum: "$totalCarbonSavedKg" } } },
  ]);
  return Number((result[0]?.total ?? 0).toFixed(2));
}

export async function getRecentBuildEvents(orgId = "org_demo", limit = 10) {
  await connectMongo();
  return BuildEvent.find({ orgId }).sort({ createdAt: -1 }).limit(limit).lean();
}

export async function getBuildEvents({
  orgId = "org_demo",
  page = 1,
  limit = 20,
  repo,
  from,
  to,
}: {
  orgId?: string;
  page?: number;
  limit?: number;
  repo?: string;
  from?: Date;
  to?: Date;
}) {
  await connectMongo();
  const query: Record<string, unknown> = { orgId };
  if (repo) {
    query.repoName = repo;
  }
  if (from || to) {
    query.createdAt = {
      ...(from ? { $gte: from } : {}),
      ...(to ? { $lte: to } : {}),
    };
  }
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    BuildEvent.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    BuildEvent.countDocuments(query),
  ]);
  return { items, page, limit, total, pages: Math.ceil(total / limit) };
}

export async function getDashboardStats(orgId = "org_demo") {
  await connectMongo();
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const [stats, monthEvents, recentEvents, daily, leaderboard] = await Promise.all([
    getOrgStats(orgId),
    BuildEvent.find({ orgId, createdAt: { $gte: startOfMonth } }).lean(),
    getRecentBuildEvents(orgId, 10),
    BuildEvent.aggregate<{ date: string; carbonSavedKg: number }>([
      { $match: { orgId, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          carbonSavedKg: { $sum: "$carbonSavedKg" },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, date: "$_id", carbonSavedKg: { $round: ["$carbonSavedKg", 2] } } },
    ]),
    BuildEvent.aggregate<{
      region: string;
      routedBuilds: number;
      avgCarbonIntensity: number;
      totalSavedKg: number;
    }>([
      { $match: { orgId } },
      {
        $group: {
          _id: "$chosenRegion",
          routedBuilds: { $sum: 1 },
          avgCarbonIntensity: { $avg: "$chosenCarbon" },
          totalSavedKg: { $sum: "$carbonSavedKg" },
        },
      },
      { $sort: { routedBuilds: -1 } },
      {
        $project: {
          _id: 0,
          region: "$_id",
          routedBuilds: 1,
          avgCarbonIntensity: { $round: ["$avgCarbonIntensity", 1] },
          totalSavedKg: { $round: ["$totalSavedKg", 2] },
        },
      },
    ]),
  ]);

  const defaultKg = monthEvents.reduce(
    (sum: number, event: BuildEventDocument) =>
      sum + event.defaultCarbon * event.estimatedMinutes * 0.1,
    0,
  );
  const chosenKg = monthEvents.reduce(
    (sum: number, event: BuildEventDocument) =>
      sum + event.chosenCarbon * event.estimatedMinutes * 0.1,
    0,
  );
  const averageReductionPct = defaultKg > 0 ? ((defaultKg - chosenKg) / defaultKg) * 100 : 0;

  return {
    stats,
    month: {
      carbonSavedKg: Number(
        monthEvents
          .reduce((sum: number, event: BuildEventDocument) => sum + event.carbonSavedKg, 0)
          .toFixed(2),
      ),
      buildsRouted: monthEvents.length,
      averageReductionPct: Number(averageReductionPct.toFixed(1)),
    },
    recentEvents,
    daily,
    leaderboard,
  };
}
