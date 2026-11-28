export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-[1020px] space-y-md animate-pulse" aria-busy="true">
      <div className="h-6 w-40 bg-surface-800" />
      <div className="h-10 w-24 bg-surface-800" />
      <div className="h-64 bg-surface-800 brutalist-border" />
      <div className="h-16 bg-surface-800 brutalist-border" />
    </div>
  );
}
