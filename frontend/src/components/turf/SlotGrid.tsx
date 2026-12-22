import type { SlotAvailability } from '../../services/api/timeSlot';

interface SlotGridProps {
  title: string;
  slots: SlotAvailability[];
  badge?: string;
  accent?: boolean;
  onSelect: (slot: SlotAvailability) => void;
}

export default function SlotGrid({ title, slots, badge, accent, onSelect }: SlotGridProps) {
  if (slots.length === 0) return null;

  return (
    <div>
      <div
        className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wider ${
          accent ? 'text-emerald-400' : 'text-slate-300'
        }`}
      >
        <span>{title}</span>
        {badge && (
          <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px]">{badge}</span>
        )}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
        {slots.map((slot) => (
          <button
            key={slot.id}
            disabled={slot.isBooked || slot.hasStarted}
            onClick={() => onSelect(slot)}
            className={`group flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all ${
              slot.isBooked || slot.hasStarted
                ? 'cursor-not-allowed border-slate-800 bg-slate-900/40 text-slate-600 opacity-60'
                : 'border-emerald-500/20 bg-[#121E18] text-slate-200 hover:border-emerald-400 hover:bg-[#16271F] hover:shadow-[0_0_15px_-3px_rgba(34,197,94,0.3)] cursor-pointer'
            }`}
          >
            <div className="font-mono text-xs font-semibold">
              {slot.startTime} – {slot.endTime}
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span
                className={`font-mono text-xs font-bold ${
                  slot.isBooked || slot.hasStarted ? 'text-slate-600' : 'text-emerald-400'
                }`}
              >
                ₹{slot.price}
              </span>
              <span
                className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                  slot.isBooked || slot.hasStarted
                    ? 'bg-red-500/10 text-red-500'
                    : 'bg-emerald-500/10 text-emerald-400 group-hover:bg-emerald-500 group-hover:text-black'
                }`}
              >
                {slot.hasStarted ? 'Started' : slot.isBooked ? 'Booked' : 'Select'}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
