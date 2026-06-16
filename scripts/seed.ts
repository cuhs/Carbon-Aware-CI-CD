import "dotenv/config";
import { BuildEvent, connectMongo, disconnectMongo, OrgStats } from "@greenci/mongodb";

const repos = ["frontend", "api-service", "data-pipeline", "mobile-app"];
const regions = [
  { id: "us-west-2", weight: 0.6, carbon: 48 },
  { id: "eu-west-1", weight: 0.2, carbon: 280 },
  { id: "us-west-1", weight: 0.08, carbon: 210 },
  { id: "eu-central-1", weight: 0.07, carbon: 350 },
  { id: "us-east-2", weight: 0.05, carbon: 380 },
];

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function normalAround(mean: number, stdDev: number): number {
  const u = 1 - Math.random();
  const v = Math.random();
  return mean + stdDev * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function pickRegion() {
  const roll = Math.random();
  let cumulative = 0;
  for (const region of regions) {
    cumulative += region.weight;
    if (roll <= cumulative) {
      return region;
    }
  }
  return regions[0];
}

async function main(): Promise<void> {
  await connectMongo();
  await Promise.all([
    BuildEvent.deleteMany({ orgId: "org_demo" }),
    OrgStats.deleteOne({ orgId: "org_demo" }),
  ]);

  const events = [];
  for (let day = 89; day >= 0; day -= 1) {
    const buildsToday = Math.max(1, Math.round(normalAround(3, 0.8)));
    for (let build = 0; build < buildsToday; build += 1) {
      const repoName = repos[Math.floor(Math.random() * repos.length)] ?? "frontend";
      const chosen = pickRegion();
      const estimatedMinutes = Math.round(randomBetween(3, 18));
      const carbonSavedKg = Number(
        Math.min(2.1, Math.max(0.2, normalAround(0.8, 0.35))).toFixed(2),
      );
      const createdAt = new Date(
        Date.now() - day * 24 * 60 * 60 * 1000 - randomBetween(0, 21) * 60 * 60 * 1000,
      );

      events.push({
        repoOwner: "greenci-demo",
        repoName,
        prNumber: 1000 + events.length,
        prTitle: `Optimize ${repoName.replace("-", " ")} pipeline #${events.length + 1}`,
        prUrl: `https://github.com/greenci-demo/${repoName}/pull/${1000 + events.length}`,
        commitSha: Math.random().toString(16).slice(2, 14),
        defaultRegion: "us-east-1",
        chosenRegion: chosen.id,
        defaultCarbon: Math.round(randomBetween(385, 440)),
        chosenCarbon: Math.round(chosen.carbon * randomBetween(0.85, 1.15)),
        carbonSavedKg,
        milesSavedEquiv: Number((carbonSavedKg / 0.404).toFixed(1)),
        estimatedMinutes,
        orgId: "org_demo",
        createdAt,
      });
    }
  }

  await BuildEvent.insertMany(events);
  await OrgStats.create({
    orgId: "org_demo",
    orgName: "GreenCI Demo Org",
    totalBuilds: events.length,
    totalCarbonSavedKg: Number(
      events.reduce((sum, event) => sum + event.carbonSavedKg, 0).toFixed(2),
    ),
    totalMilesSaved: Number(events.reduce((sum, event) => sum + event.milesSavedEquiv, 0).toFixed(1)),
    repos,
    updatedAt: new Date(),
  });

  console.log(`Seeded ${events.length} build events for org_demo.`);
  await disconnectMongo();
}

main().catch(async (error: unknown) => {
  console.error(error);
  await disconnectMongo();
  process.exit(1);
});
