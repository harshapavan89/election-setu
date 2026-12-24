import { AuthGuard } from "@/components/layout/AuthGuard";
import { AppShell } from "@/components/layout/AppShell";

/** Separate authorization: only platform staff reach these screens. */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGuard roles={["SUPER_ADMIN"]}>
      <AppShell>{children}</AppShell>
    </AuthGuard>
  );
}
