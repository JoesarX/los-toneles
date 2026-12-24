import { firstAllowedPath, hasPermission, type PermissionKey } from "@/lib/permissions";
import { getAuthSession } from "@/utils/auth";
import { redirect } from "next/navigation";

/**
 * Server guard for one admin section: without the matching permission the
 * user lands on the first section they *can* open (e.g. a Cajero who opens
 * /admin/orders ends up in the Caja). The APIs enforce the same rules, so
 * this is about showing the right screen, not the only lock.
 */
const RequirePermission = async ({
  permission,
  children,
}: {
  permission: PermissionKey;
  children: React.ReactNode;
}) => {
  const session = await getAuthSession();
  if (!hasPermission(session?.user, permission)) {
    redirect(firstAllowedPath(session?.user));
  }
  return <>{children}</>;
};

export default RequirePermission;
