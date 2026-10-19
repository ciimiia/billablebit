import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import ReminderSettingsForm from "./ReminderSettingsForm";
import ApiTokensSettings from "@/components/ApiTokensSettings";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();
  const tokens = await prisma.apiToken.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, createdAt: true, lastUsedAt: true },
  });

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-medium mb-3">Reminders</h2>
        <ReminderSettingsForm
          reminderEnabled={user.reminderEnabled}
          reminderStartTime={user.reminderStartTime}
          reminderEndTime={user.reminderEndTime}
        />
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">API tokens</h2>
        <ApiTokensSettings
          tokens={tokens.map((t) => ({
            id: t.id,
            name: t.name,
            createdAt: t.createdAt.toISOString(),
            lastUsedAt: t.lastUsedAt ? t.lastUsedAt.toISOString() : null,
          }))}
        />
      </div>
    </div>
  );
}
