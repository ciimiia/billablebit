import { requireUser } from "@/lib/session";
import ReminderSettingsForm from "./ReminderSettingsForm";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await requireUser();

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
    </div>
  );
}
