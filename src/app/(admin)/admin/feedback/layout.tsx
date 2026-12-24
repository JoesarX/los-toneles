import RequirePermission from "@/components/admin/RequirePermission";

const SectionLayout = ({ children }: { children: React.ReactNode }) => (
  <RequirePermission permission="feedback">{children}</RequirePermission>
);

export default SectionLayout;
