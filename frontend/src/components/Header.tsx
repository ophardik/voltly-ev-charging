interface HeaderProps {
  chargerCount: number;
  loading: boolean;
}

export default function Header({ chargerCount, loading }: HeaderProps) {
  return (
    <header className="bg-brand-700 text-white px-4 py-3 shadow-md flex items-center justify-between shrink-0">
      <div className="flex items-center gap-2">
        <svg
          className="w-7 h-7"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13 10V3L4 14h7v7l9-11h-7z"
          />
        </svg>
        <div>
          <h1 className="text-lg font-bold leading-tight">EV Companion</h1>
          <p className="text-xs text-brand-100">Find nearby EV chargers</p>
        </div>
      </div>
      <div className="text-right text-sm">
        {loading ? (
          <span className="text-brand-100">Loading...</span>
        ) : (
          <span className="font-semibold">
            {chargerCount} charger{chargerCount !== 1 ? 's' : ''} found
          </span>
        )}
      </div>
    </header>
  );
}
