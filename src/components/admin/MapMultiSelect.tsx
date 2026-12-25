import { Check } from 'lucide-react';
import { FREE_FIRE_MAPS, type FreeFireMap } from '../../types/esports';
import { formatMapsList, parseMaps, toggleMapSelection } from '../../utils/esportsUtils';

interface MapMultiSelectProps {
  label?: string;
  value: string;
  onChange: (nextValue: string) => void;
}

export function MapMultiSelect({
  label = 'Maps',
  value,
  onChange,
}: MapMultiSelectProps) {
  const selected = parseMaps(value);
  const allSelected = selected.length === FREE_FIRE_MAPS.length;

  const handleToggle = (mapName: FreeFireMap) => {
    onChange(toggleMapSelection(value, mapName));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-zinc-400">
          {label}{' '}
          <span className="font-mono text-zinc-500">
            ({selected.length} selected)
          </span>
        </span>
        <div className="flex items-center gap-3 text-[11px]">
          <button
            type="button"
            onClick={() => onChange(formatMapsList(FREE_FIRE_MAPS))}
            disabled={allSelected}
            className="text-orange-400 hover:text-orange-300 disabled:text-zinc-600 cursor-pointer disabled:cursor-default transition-colors"
          >
            Select All
          </button>
          <button
            type="button"
            onClick={() => onChange('Bermuda')}
            disabled={selected.length === 1 && selected[0] === 'Bermuda'}
            className="text-zinc-400 hover:text-zinc-200 disabled:text-zinc-600 cursor-pointer disabled:cursor-default transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      <div
        className="flex flex-wrap gap-2"
        role="group"
        aria-label={label}
      >
        {FREE_FIRE_MAPS.map((mapName) => {
          const isActive = selected.includes(mapName);
          return (
            <button
              key={mapName}
              type="button"
              aria-pressed={isActive}
              onClick={() => handleToggle(mapName)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                isActive
                  ? 'bg-red-600/20 border-red-500/70 text-white'
                  : 'bg-[#0b0b0e] border-white/10 text-zinc-400 hover:text-white hover:border-white/25'
              }`}
            >
              <span
                className={`inline-flex items-center justify-center w-3.5 h-3.5 rounded border ${
                  isActive
                    ? 'bg-red-600 border-red-500 text-white'
                    : 'border-white/20 bg-transparent'
                }`}
              >
                {isActive && <Check className="w-2.5 h-2.5 stroke-[3]" />}
              </span>
              {mapName}
            </button>
          );
        })}
      </div>
    </div>
  );
}
