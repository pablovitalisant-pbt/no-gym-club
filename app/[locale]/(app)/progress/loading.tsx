export default function ProgressLoading() {
  return (
    <div className="mx-auto max-w-[1020px] space-y-md animate-pulse" aria-busy="true">
      <div className="h-8 w-40 rounded bg-surface-800" />
      <div className="h-12 w-full max-w-[360px] rounded-full bg-surface-800" />
      <div className="h-32 rounded bg-surface-800" />
      <div className="h-48 rounded bg-surface-800" />
    </div>
  );
}
