import { requireUser } from "@/lib/session";
import Logo from "@/components/Logo";
import BrandWordmark from "@/components/BrandWordmark";
import ConnectExtensionClient from "./ConnectExtensionClient";

export const dynamic = "force-dynamic";

export default async function ExtensionConnectPage() {
  const user = await requireUser();

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-6">
          <Logo />
          <BrandWordmark />
        </div>
        <ConnectExtensionClient userName={user.name} />
      </div>
    </div>
  );
}
