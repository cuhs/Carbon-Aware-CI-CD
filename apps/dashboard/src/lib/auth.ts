import { getSession } from "@auth0/nextjs-auth0";

export async function getOrgContext() {
  const session = await getSession();
  const user = session?.user;
  const orgId = String(user?.org_id ?? user?.["https://greenci.dev/org_id"] ?? "org_demo");
  const roles = (user?.["https://greenci.dev/roles"] ?? []) as string[];
  return {
    user,
    orgId,
    roles,
    isAdmin: roles.includes("org:admin") || roles.includes("admin"),
  };
}
