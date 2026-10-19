import { Link, useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import { useState } from 'react';

const sports = [
  { name: 'Football', icon: '⚽', desc: '5v5 & 7v7 Astro pitches', color: 'from-emerald-500/20 to-green-500/10' },
  { name: 'Cricket', icon: '🏏', desc: 'Box cricket with nets', color: 'from-amber-500/20 to-yellow-500/10' },
  { name: 'Badminton', icon: '🏸', desc: 'Wooden & BWF synthetic courts', color: 'from-cyan-500/20 to-blue-500/10' },
  { name: 'Tennis', icon: '🎾', desc: 'Clay & synthetic hardcourts', color: 'from-lime-500/20 to-green-500/10' },
  { name: 'Basketball', icon: '🏀', desc: 'Indoor full-court & half-court', color: 'from-orange-500/20 to-amber-500/10' },
  { name: 'Volleyball', icon: '🏐', desc: 'Sand & polyurethane turf', color: 'from-purple-500/20 to-indigo-500/10' },
];

const stats = [
  { label: 'Active Pitches', value: '500+', sub: 'Across 12 top cities', icon: '🏟️' },
  { label: 'Match Bookings', value: '25K+', sub: 'Zero double-bookings', icon: '🎟️' },
  { label: 'Community Rating', value: '4.9★', sub: 'Verified player reviews', icon: '⭐' },
  { label: 'Floodlit Hours', value: '100K+', sub: 'Night play ready', icon: '⚡' },
];

const steps = [
  {
    step: '01',
    title: 'Spot the Pitch',
    desc: 'Filter by sport, AstroTurf vs natural grass, floodlight amenities, and verified ratings in your city.',
    badge: 'Real-time Discover',
    icon: '🔍',
  },
  {
    step: '02',
    title: 'Pick Your Session',
    desc: 'Inspect exact morning or floodlit night slots with transparent non-surge pricing.',
    badge: 'Instant Lock',
    icon: '📅',
  },
  {
    step: '03',
    title: 'Step on the Turf',
    desc: 'Receive your instant digital match pass, show up with your squad, and kick off under the lights.',
    badge: 'Play Hassle-Free',
    icon: '🏆',
  },
];

const testimonials = [
  { name: 'Arjun S.', city: 'Pune', sport: 'Football', text: 'Booked a 5v5 floodlit slot in under 2 minutes. No calls, no confusion — just showed up and played.', rating: 5 },
  { name: 'Priya M.', city: 'Mumbai', sport: 'Badminton', text: 'Finally a platform that confirms instantly. The slot was mine and the court was perfect.', rating: 5 },
  { name: 'Rohan K.', city: 'Bangalore', sport: 'Cricket', text: 'Our weekly box cricket sessions are now locked through BuffTurf. Zero double-booking drama.', rating: 5 },
];

export default function Home() {
  const [quickCity, setQuickCity] = useState('');
  const navigate = useNavigate();

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(quickCity ? `/turfs?city=${encodeURIComponent(quickCity)}` : '/turfs');
  };

  return (
    <div className="relative overflow-hidden">
      {/* ── Background Atmosphere ─────────────────────────── */}
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute -top-40 left-1/2 h-[700px] w-[900px] -translate-x-1/2 rounded-full bg-gradient-to-b from-emerald-500/15 via-emerald-500/5 to-transparent blur-3xl" />
        <div className="absolute top-96 -left-64 h-[500px] w-[500px] rounded-full bg-emerald-600/8 blur-[150px]" />
        <div className="absolute top-[600px] -right-64 h-[500px] w-[500px] rounded-full bg-cyan-600/8 blur-[150px]" />
      </div>

      {/* ── Hero Section ──────────────────────────────────── */}
      <section className="relative px-4 pt-20 pb-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl text-center animate-fade-up">
          {/* Live Pill */}
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-400 shadow-[0_0_20px_-5px_rgba(34,197,94,0.4)] tracking-wide uppercase">
            <span className="flex h-2 w-2 rounded-full bg-emerald-400 live-dot" />
            Live Bookings Open · Evening & Floodlit Slots
          </div>

          <h1 className="mt-8 font-display text-5xl font-black uppercase tracking-tight text-white sm:text-7xl lg:text-8xl leading-[0.9]">
            Play Under The{' '}
            <br />
            <span className="bg-gradient-to-r from-emerald-400 via-green-300 to-lime-400 bg-clip-text text-transparent floodlight-text-glow">
              Floodlights.
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-slate-300 sm:text-lg leading-relaxed">
            Discover premier sports pitches, box cricket arenas, and football turfs near you.{' '}
            <span className="text-emerald-400 font-semibold">Real-time slots.</span>{' '}
            Instant match passes. Zero double-bookings.
          </p>

          {/* Search Bar */}
          <form
            onSubmit={handleQuickSearch}
            className="mx-auto mt-10 max-w-2xl rounded-2xl border border-emerald-500/20 bg-[#0E1713]/95 p-2 shadow-2xl backdrop-blur-xl sm:flex sm:items-center sm:gap-2"
          >
            <div className="flex flex-1 items-center gap-3 px-4 py-2.5">
              <span className="text-xl shrink-0">📍</span>
              <input
                type="text"
                placeholder="Search city — Pune, Mumbai, Bangalore..."
                value={quickCity}
                onChange={(e) => setQuickCity(e.target.value)}
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 outline-none"
              />
            </div>
            <Button type="submit" variant="primary" size="md" className="w-full sm:w-auto mt-2 sm:mt-0">
              Find Pitches ⚡
            </Button>
          </form>

          {/* Popular Tags */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
            <span className="text-slate-500">Popular:</span>
            {['Box Cricket', 'Football 5v5', 'Badminton Indoor', 'Tennis Clay', 'Basketball'].map((tag) => (
              <Link
                key={tag}
                to="/turfs"
                className="rounded-lg border border-emerald-500/10 bg-[#121E18] px-3 py-1.5 text-slate-300 hover:border-emerald-500/30 hover:text-emerald-400 transition-all duration-200 hover:shadow-[0_0_10px_-3px_rgba(34,197,94,0.3)]"
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>

        {/* Stats Grid */}
        <div className="mx-auto mt-20 max-w-5xl animate-fade-up animate-fade-up-delay-2">
          <div className="grid grid-cols-2 gap-3 rounded-3xl border border-emerald-500/15 bg-[#0C1410]/80 p-5 backdrop-blur-xl sm:grid-cols-4 sm:p-8 shadow-2xl">
            {stats.map((s) => (
              <div key={s.label} className="text-center sm:border-r sm:border-emerald-500/10 sm:last:border-r-0 px-2">
                <div className="text-2xl mb-1">{s.icon}</div>
                <div className="font-display text-2xl font-black tracking-tight sm:text-3xl lg:text-4xl">
                  <span className="bg-gradient-to-r from-emerald-400 to-lime-400 bg-clip-text text-transparent stat-value-glow">
                    {s.value}
                  </span>
                </div>
                <div className="mt-1 text-xs font-bold uppercase tracking-wider text-slate-200">
                  {s.label}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">{s.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Sports Categories ──────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <Badge variant="emerald">Arena Categories</Badge>
          <h2 className="mt-3 font-display text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
            Choose Your Sport
          </h2>
          <p className="mt-2 max-w-xl text-xs sm:text-sm text-slate-400">
            From premier high-grade turf grass to certified indoor courts — book with confidence.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sports.map((sp) => (
            <Link key={sp.name} to="/turfs" className="group">
              <Card className={`flex items-center gap-4 p-5 transition-all duration-300 group-hover:border-emerald-500/40`}>
                <div className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${sp.color} border border-emerald-500/15 text-3xl transition-all duration-300 group-hover:scale-110 group-hover:shadow-[0_0_20px_-5px_rgba(34,197,94,0.4)] sport-emoji-hover`}>
                  {sp.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-display text-lg font-bold text-white uppercase group-hover:text-emerald-400 transition-colors">
                    {sp.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-400 truncate">{sp.desc}</p>
                </div>
                <span className="text-slate-600 group-hover:text-emerald-400 group-hover:translate-x-1.5 transition-all duration-200 text-lg">
                  →
                </span>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* ── How It Works ──────────────────────────────────── */}
      <section className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        {/* Background glow */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute left-1/2 top-1/2 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/5 blur-3xl" />
        </div>

        <div className="flex flex-col items-center text-center">
          <Badge variant="amber">Match Protocol</Badge>
          <h2 className="mt-3 font-display text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
            How BuffTurf Works
          </h2>
          <p className="mt-2 max-w-xl text-xs sm:text-sm text-slate-400">
            Locking in your game should be as fast as a counterattack. 3 steps to the pitch.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-3">
          {steps.map((st, idx) => (
            <Card key={st.step} className="flex flex-col justify-between p-6 group hover:border-emerald-500/30">
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-emerald-500/20 bg-emerald-500/10 text-2xl transition-transform duration-300 group-hover:scale-110">
                    {st.icon}
                  </div>
                  <span className="rounded-md border border-emerald-500/20 bg-emerald-500/5 px-2 py-0.5 text-[10px] font-bold text-emerald-400 tracking-wider">
                    {st.badge}
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-emerald-500/60 tracking-widest">
                    STEP {st.step}
                  </span>
                  <div className="h-px flex-1 bg-emerald-500/10" />
                </div>
                <h3 className="mt-2 font-display text-xl font-bold text-white uppercase group-hover:text-emerald-400 transition-colors duration-200">
                  {st.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{st.desc}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-emerald-500/10 flex items-center gap-2 text-[11px] text-slate-500">
                <span className="text-emerald-400">✔</span> Verified Turf Partner Network
              </div>

              {/* Step connector (not last) */}
              {idx < steps.length - 1 && (
                <div className="hidden sm:block absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 z-10 text-emerald-500/30 text-2xl">
                  →
                </div>
              )}
            </Card>
          ))}
        </div>
      </section>

      {/* ── Testimonials ──────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-col items-center text-center">
          <Badge variant="blue">Player Stories</Badge>
          <h2 className="mt-3 font-display text-3xl font-black uppercase tracking-tight text-white sm:text-4xl">
            Heard From the Pitch
          </h2>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-3">
          {testimonials.map((t) => (
            <Card key={t.name} className="p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <span key={i} className="text-amber-400 text-sm">★</span>
                  ))}
                </div>
                <span className="text-xs font-semibold text-emerald-400 border border-emerald-500/20 bg-emerald-500/5 px-2 py-0.5 rounded-md">
                  {t.sport}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed flex-1">"{t.text}"</p>
              <div className="flex items-center gap-2 pt-3 border-t border-emerald-500/10">
                <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-emerald-600 to-green-400 flex items-center justify-center font-bold text-black text-sm">
                  {t.name.charAt(0)}
                </div>
                <div>
                  <p className="text-xs font-bold text-white">{t.name}</p>
                  <p className="text-[10px] text-slate-500">📍 {t.city}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* ── Turf Owner CTA ────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/20 bg-gradient-to-br from-[#0E1B15] via-[#12231B] to-[#0A130F] p-8 sm:p-12 shadow-2xl">
          {/* Decorative glow blobs */}
          <div className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-green-500/8 blur-3xl" />

          <div className="relative z-10 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
            <div className="max-w-xl">
              <Badge variant="emerald">Turf Operators & Arena Owners</Badge>
              <h2 className="mt-4 font-display text-3xl font-black uppercase text-white sm:text-4xl leading-tight">
                Maximize Your{' '}
                <span className="text-gradient-emerald">Arena Occupancy</span>
              </h2>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                List your turf, automate slots with dynamic peak/off-peak pricing, and track revenue with zero double-booking headaches.
              </p>
              <div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-400">
                {['Real-time slot management', 'Revenue analytics', 'Instant payouts', 'Zero booking conflicts'].map((f) => (
                  <span key={f} className="flex items-center gap-1.5">
                    <span className="text-emerald-400">✔</span> {f}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/register">
                <Button variant="primary" size="lg">
                  List Your Arena 🚀
                </Button>
              </Link>
              <Link to="/turfs">
                <Button variant="secondary" size="lg">
                  Explore Pitches →
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}