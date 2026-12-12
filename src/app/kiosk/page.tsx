import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import { KIOSK_COOKIE, verifyKioskSessionToken } from "@/lib/kiosk";
import KioskCodeForm from "./KioskCodeForm";
import KioskScreen from "./KioskScreen";

export const dynamic = "force-dynamic";

export default async function KioskPage() {
  const token = (await cookies()).get(KIOSK_COOKIE)?.value;
  const payload = token ? await verifyKioskSessionToken(token) : null;

  if (!payload) {
    return <KioskCodeForm />;
  }

  const organization = await prisma.organization.findUnique({ where: { id: payload.organizationId } });
  if (!organization || !organization.kioskEnabled) {
    return <KioskCodeForm />;
  }

  const [members, runningEntries] = await Promise.all([
    prisma.user.findMany({
      where: { organizationId: organization.id, active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, avatarUrl: true, pinHash: true },
    }),
    prisma.timeEntry.findMany({
      where: { organizationId: organization.id, end: null },
      select: { userId: true },
    }),
  ]);

  const runningUserIds = new Set(runningEntries.map((e) => e.userId));

  return (
    <KioskScreen
      organizationName={organization.name}
      members={members.map((m) => ({
        id: m.id,
        name: m.name,
        avatarUrl: m.avatarUrl,
        pinSet: Boolean(m.pinHash),
        clockedIn: runningUserIds.has(m.id),
      }))}
    />
  );
}
