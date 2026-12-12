import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { parseWorkingHours } from "@/lib/workingHours";
import AvatarUpload from "./AvatarUpload";
import ProfileForm from "./ProfileForm";
import PasswordForm from "./PasswordForm";
import PinForm from "./PinForm";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await requireUser();
  const organization = await prisma.organization.findUnique({ where: { id: user.organizationId } });

  const workingHours = parseWorkingHours(user.workingHours);
  const avatarUploadEnabled = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

  return (
    <div className="space-y-6">
      <div className="card">
        <h2 className="font-medium mb-3">Avatar</h2>
        <AvatarUpload name={user.name} avatarUrl={user.avatarUrl} uploadEnabled={avatarUploadEnabled} />
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">About you</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Email</p>
            <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{user.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Role</p>
            <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{user.role}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Organization</p>
            <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{organization?.name ?? "–"}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 dark:text-slate-500 uppercase tracking-wide">Joined</p>
            <p className="mt-1 text-sm text-slate-900 dark:text-slate-100">{user.createdAt.toISOString().slice(0, 10)}</p>
          </div>
        </div>

        <ProfileForm
          name={user.name}
          jobTitle={user.jobTitle}
          phone={user.phone}
          locale={user.locale}
          timezone={user.timezone}
          workingHours={workingHours}
        />
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Password</h2>
        <PasswordForm />
      </div>

      <div className="card">
        <h2 className="font-medium mb-3">Kiosk PIN</h2>
        <PinForm pinSet={Boolean(user.pinHash)} />
      </div>

      <div className="card border-dashed">
        <h2 className="font-medium mb-1">Monthly target</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Coming soon — this section will let you review your own monthly hour target here.
        </p>
      </div>
    </div>
  );
}
