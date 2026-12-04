import type { FilterState } from '../types/charger';

interface FiltersProps {
  filters: FilterState;
  connectorTypes: string[];
  onChange: (filters: FilterState) => void;
  radius: number;
  onRadiusChange: (radius: number) => void;
}

export default function Filters({
  filters,
  connectorTypes,
  onChange,
  radius,
  onRadiusChange,
}: FiltersProps) {
  return (
    <div className="p-3 border-b border-gray-200 bg-gray-50 space-y-3">
      <div className="flex flex-wrap gap-2">
        <select
          value={filters.currentType}
          onChange={(e) =>
            onChange({
              ...filters,
              currentType: e.target.value as FilterState['currentType'],
            })
          }
          className="px-2 py-1.5 text-xs border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
        >
          <option value="all">All (AC/DC)</option>
          <option value="AC">AC only</option>
          <option value="DC">DC only</option>
        </select>

        <select
          value={filters.connectorType}
          onChange={(e) =>
            onChange({ ...filters, connectorType: e.target.value })
          }
          className="px-2 py-1.5 text-xs border border-gray-300 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-brand-500"
        >
          <option value="all">All connectors</option>
          {connectorTypes.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>

        <label className="flex items-center gap-1.5 px-2 py-1.5 text-xs border border-gray-300 rounded-md bg-white cursor-pointer">
          <input
            type="checkbox"
            checked={filters.fastChargeOnly}
            onChange={(e) =>
              onChange({ ...filters, fastChargeOnly: e.target.checked })
            }
            className="rounded text-brand-600 focus:ring-brand-500"
          />
          Fast charge (50kW+)
        </label>
      </div>

      <div className="flex items-center gap-2">
        <label className="text-xs text-gray-600 whitespace-nowrap">
          Radius: {radius} km
        </label>
        <input
          type="range"
          min={1}
          max={50}
          value={radius}
          onChange={(e) => onRadiusChange(Number(e.target.value))}
          className="flex-1 accent-brand-600"
        />
      </div>
    </div>
  );
}
