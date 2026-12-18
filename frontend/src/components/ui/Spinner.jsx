export function Spinner({ size = 32 }) {
  return (
    <span className="inline-block rounded-full border-[3px] animate-spin" role="status" aria-label="Loading"
      style={{ width: size, height: size, borderColor: 'var(--line)', borderTopColor: 'var(--brown)' }} />
  );
}

export function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Spinner />
    </div>
  );
}
