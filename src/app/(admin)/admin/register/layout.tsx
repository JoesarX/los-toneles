import RequirePermission from "@/components/admin/RequirePermission";

const SectionLayout = ({ children }: { children: React.ReactNode }) => (
  <RequirePermission permission="register">{children}</RequirePermission>
);

export default SectionLayout;
