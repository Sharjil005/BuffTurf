import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-emerald-500/10 bg-[#060B08] py-16 text-slate-400">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-emerald-600 to-green-400 text-black font-black text-base shadow-[0_0_15px_-3px_rgba(34,197,94,0.5)]">
                ⚡
              </div>
              <span className="font-display text-xl font-bold tracking-wider text-white uppercase">
                Buff<span className="text-emerald-400">Turf</span>
              </span>
            </div>
            <p className="text-xs leading-relaxed text-slate-500">
              The premier online arena for discovering, scheduling, and locking down top sports pitches and turfs under floodlights.
            </p>
            <div className="flex items-center gap-2 font-mono text-xs text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 live-dot inline-block" />
              Live Arena Availability
            </div>
          </div>

          {/* Sports */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200 mb-4">
              Popular Sports
            </h4>
            <ul className="space-y-2.5 text-xs">
              {[
                'Box Cricket Arenas',
                '5-a-Side & 7-a-Side Football',
                'Badminton Indoor Courts',
                'Tennis & Pickleball Pitches',
                'Basketball Hardcourts',
              ].map((item) => (
                <li key={item}>
                  <Link
                    to="/turfs"
                    className="text-slate-500 hover:text-emerald-400 transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <span className="text-emerald-500/0 group-hover:text-emerald-500/80 transition-colors">→</span>
                    {item}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Links */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200 mb-4">
              Quick Links
            </h4>
            <ul className="space-y-2.5 text-xs">
              {[
                { label: 'Explore All Turfs', to: '/turfs' },
                { label: 'My Match Passes', to: '/my-bookings' },
                { label: 'Dispute & Support Desk', to: '/support' },
                { label: 'Partner as Turf Owner', to: '/register' },
                { label: 'My Favorites', to: '/favorites' },
              ].map((item) => (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    className="text-slate-500 hover:text-emerald-400 transition-colors duration-200 flex items-center gap-2 group"
                  >
                    <span className="text-emerald-500/0 group-hover:text-emerald-500/80 transition-colors">→</span>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Arena Guarantee */}
          <div>
            <h4 className="font-display text-xs font-bold uppercase tracking-wider text-slate-200 mb-4">
              Arena Guarantee
            </h4>
            <div className="rounded-xl border border-emerald-500/15 bg-[#0E1713] p-4 space-y-3">
              <div className="flex items-start gap-2">
                <span className="text-lg mt-0.5">🔒</span>
                <div>
                  <p className="text-xs font-bold text-white">Zero Double-Bookings</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                    Atomic database locking guarantees your reserved slot is yours exclusively.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-lg mt-0.5">⚡</span>
                <div>
                  <p className="text-xs font-bold text-white">Instant Confirmation</p>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed">
                    Match passes issued in real-time upon booking.
                  </p>
                </div>
              </div>
              <div className="text-[11px] text-emerald-400 font-mono border-t border-emerald-500/10 pt-3">
                Trusted by 25K+ players
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-emerald-500/10 pt-8 text-xs text-slate-600 sm:flex-row">
          <p>© {new Date().getFullYear()} BuffTurf Network. Built for athletes and arena managers.</p>
          <div className="flex gap-5">
            <span className="hover:text-slate-400 cursor-pointer transition-colors">Privacy Policy</span>
            <span className="hover:text-slate-400 cursor-pointer transition-colors">Terms of Booking</span>
            <span className="hover:text-slate-400 cursor-pointer transition-colors">Refund Guidelines</span>
          </div>
        </div>
      </div>
    </footer>
  );
}