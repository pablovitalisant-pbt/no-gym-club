export default function ProgramLoading() {
  return (
    <div className="space-y-lg animate-pulse" aria-busy="true">
      <div className="h-8 w-40 bg-surface-800" />
      <div className="h-64 bg-surface-800 brutalist-border" />
      <div className="h-40 bg-surface-800 brutalist-border" />
    </div>
  );
}
