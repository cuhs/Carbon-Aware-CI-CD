export const ZONE_IDS = [
  "US-MIDA-PJM",
  "US-MIDW-MISO",
  "US-CAL-CISO",
  "US-NW-PACW",
  "IE",
  "DE",
  "SG",
  "JP-TK",
  "US-SE-SERC",
  "BE",
  "NL",
] as const;

export const REGION_ZONE_ROWS = [
  ["aws", "us-east-1", "US East (N. Virginia)", "US-MIDA-PJM"],
  ["aws", "us-east-2", "US East (Ohio)", "US-MIDW-MISO"],
  ["aws", "us-west-1", "US West (N. California)", "US-CAL-CISO"],
  ["aws", "us-west-2", "US West (Oregon)", "US-NW-PACW"],
  ["aws", "eu-west-1", "Europe (Ireland)", "IE"],
  ["aws", "eu-central-1", "Europe (Frankfurt)", "DE"],
  ["aws", "ap-southeast-1", "Asia Pacific (Singapore)", "SG"],
  ["aws", "ap-northeast-1", "Asia Pacific (Tokyo)", "JP-TK"],
  ["gcp", "us-central1", "Iowa", "US-MIDW-MISO"],
  ["gcp", "us-west1", "Oregon", "US-NW-PACW"],
  ["gcp", "us-east1", "South Carolina", "US-SE-SERC"],
  ["gcp", "europe-west1", "Belgium", "BE"],
  ["gcp", "europe-west4", "Netherlands", "NL"],
] as const;

export const ZONE_NAMES: Record<string, string> = {
  "US-MIDA-PJM": "PJM Interconnection",
  "US-MIDW-MISO": "Midcontinent ISO",
  "US-CAL-CISO": "California ISO",
  "US-NW-PACW": "Pacific Northwest",
  IE: "Ireland",
  DE: "Germany",
  SG: "Singapore",
  "JP-TK": "Tokyo",
  "US-SE-SERC": "Southeastern US",
  BE: "Belgium",
  NL: "Netherlands",
};

export function getMockCarbonData(zoneId: string): number {
  const mockData: Record<string, number> = {
    "US-MIDA-PJM": 412,
    "US-MIDW-MISO": 380,
    "US-CAL-CISO": 210,
    "US-NW-PACW": 48,
    IE: 280,
    DE: 350,
    SG: 410,
    "JP-TK": 470,
    "US-SE-SERC": 390,
    BE: 155,
    NL: 320,
  };
  const base = mockData[zoneId] ?? 300;
  return Math.round(base * (0.85 + Math.random() * 0.3));
}
