import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/BrandLogo';
import { useTheme } from '../context/ThemeContext';
import type { AestheticId } from '../domain/types';

export function EntrancePage() {
  const navigate = useNavigate();
  const { setThemeOnly } = useTheme();

  const enterDoor = (aesthetic: AestheticId) => {
    setThemeOnly(aesthetic);
    navigate(`/${aesthetic}`);
  };

  return (
    <div className="entrance-stage flex min-h-screen flex-col justify-between px-4 py-8 text-[#F5F0F7] sm:px-8 sm:py-12">
      {/* Subtle Parent Masthead */}
      <header className="mx-auto flex w-full max-w-5xl flex-col items-center text-center">
        <BrandLogo variant="parent" />
        <p className="mt-3 max-w-lg text-sm leading-relaxed text-[#C2B8CC] sm:text-base">
          Custom-curated vintage and thrifted fashion bundles. Choose a door to enter its aesthetic world.
        </p>
      </header>

      {/* Three Handcrafted HTML/CSS Aesthetic Doors */}
      <main className="mx-auto my-10 w-full max-w-5xl">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-3 sm:gap-8 lg:gap-12">
          {/* DOOR 1: Y2K — Pink & Sparkly */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => enterDoor('y2k')}
              aria-label="Enter Y2K aesthetic storefront"
              className="door-trigger group relative flex w-full max-w-[260px] flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF77BE] focus-visible:ring-offset-4 focus-visible:ring-offset-[#09080C]"
            >
              {/* Outer Architectural Frame */}
              <div className="door-perspective relative w-full rounded-t-xl border-2 border-[#FF99CE]/60 bg-[#2A061A] p-3 pb-0 shadow-[0_18px_45px_rgba(227,11,124,0.22)]">
                {/* Backlight Spill */}
                <div
                  aria-hidden="true"
                  className="door-glow pointer-events-none absolute inset-3 bottom-0 rounded-t-lg bg-gradient-to-t from-[#FF66B5] via-[#FFD1EA] to-white"
                />

                {/* Coded HTML/CSS Door Leaf */}
                <div className="door-leaf door-y2k-leaf relative aspect-[3/5] w-full overflow-hidden rounded-t-lg p-3.5">
                  {/* Diagonal Glossy Sheen */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-8 top-0 h-full w-1/2 -skew-x-12 bg-gradient-to-r from-white/0 via-white/25 to-white/0"
                  />

                  {/* Rhinestone Dot Border */}
                  <div className="relative flex h-full flex-col justify-between rounded-t-md border border-dashed border-white/65 p-3">
                    {/* Upper Panel with Sparkle */}
                    <div className="relative flex h-[44%] flex-col items-center justify-center rounded-sm border border-white/55 bg-white/12 shadow-inner">
                      <svg width="42" height="42" viewBox="0 0 40 40" aria-hidden="true">
                        <path
                          d="M20 4l3.6 11.4L35 19l-11.4 3.6L20 34l-3.6-11.4L5 19l11.4-3.6L20 4z"
                          fill="#FFFFFF"
                          fillOpacity="0.92"
                        />
                        <circle cx="9" cy="9" r="1.6" fill="#FFE6F3" />
                        <circle cx="31" cy="30" r="1.8" fill="#FFE6F3" />
                      </svg>
                    </div>

                    {/* Glossy Metallic Heart Doorknob */}
                    <div
                      aria-hidden="true"
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/80 bg-gradient-to-br from-white via-[#FFD6EC] to-[#E30B7C] shadow-md"
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24">
                        <path
                          d="M12 20s-6.5-4.3-8.5-8.5C2 8.3 4.4 5.5 7.5 5.5c1.8 0 3.4 1 4.5 2.4 1.1-1.4 2.7-2.4 4.5-2.4 3.1 0 5.5 2.8 4 6-2 4.2-8.5 8.5-8.5 8.5z"
                          fill="#B50060"
                        />
                      </svg>
                    </div>

                    {/* Lower Panel */}
                    <div className="h-[44%] rounded-sm border border-white/45 bg-black/10 shadow-inner" />
                  </div>
                </div>
              </div>

              {/* Door Threshold */}
              <div className="h-2.5 w-[108%] rounded-sm bg-gradient-to-r from-[#541838] via-[#FF8EC8] to-[#541838]" />

              {/* Label */}
              <span
                className="mt-4 text-2xl font-bold italic text-[#FF9ED2] transition-colors group-hover:text-white"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                Y2K
              </span>
              <span className="mt-1 text-xs text-[#C8B9CF]">
                Pink glam · McBling · 2000s pop fashion
              </span>
            </button>
          </div>

          {/* DOOR 2: ALTERNATIVE — Dark Plum & Spider Filigree */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => enterDoor('alternative')}
              aria-label="Enter Alternative aesthetic storefront"
              className="door-trigger group relative flex w-full max-w-[260px] flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A61C42] focus-visible:ring-offset-4 focus-visible:ring-offset-[#09080C]"
            >
              {/* Outer Architectural Frame */}
              <div className="door-perspective relative w-full border-2 border-[#6B567D]/70 bg-[#120A16] p-3 pb-0 shadow-[0_18px_45px_rgba(90,45,107,0.32)]">
                {/* Backlight Spill */}
                <div
                  aria-hidden="true"
                  className="door-glow pointer-events-none absolute inset-3 bottom-0 bg-gradient-to-t from-[#8F1D3A] via-[#5A2D6B] to-[#261433]"
                />

                {/* Coded HTML/CSS Door Leaf */}
                <div className="door-leaf door-alt-leaf relative aspect-[3/5] w-full overflow-hidden p-3.5">
                  {/* Corner Spiderweb + Hanging Spider SVG */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 120 120"
                    className="pointer-events-none absolute left-0 top-0 h-24 w-24 opacity-60"
                  >
                    <path
                      d="M0 0 L110 0 M0 0 L95 45 M0 0 L68 78 M0 0 L32 102 M0 0 L0 112"
                      stroke="#D3C8DF"
                      strokeWidth="0.9"
                    />
                    <path
                      d="M28 0 Q24 18 0 28 M56 0 Q48 36 0 56 M84 0 Q70 54 0 84"
                      fill="none"
                      stroke="#D3C8DF"
                      strokeWidth="0.8"
                    />
                    {/* Thread & small spider */}
                    <line x1="78" y1="18" x2="78" y2="56" stroke="#D3C8DF" strokeWidth="0.7" />
                    <circle cx="78" cy="60" r="3.4" fill="#D3C8DF" />
                    <circle cx="78" cy="55.5" r="2" fill="#A61C42" />
                    <path
                      d="M74.5 58 L70 55 M74.5 60 L69.5 60 M75 62 L71 65 M81.5 58 L86 55 M81.5 60 L86.5 60 M81 62 L85 65"
                      stroke="#D3C8DF"
                      strokeWidth="0.8"
                    />
                  </svg>

                  {/* Recessed Iron Panels */}
                  <div className="relative flex h-full flex-col justify-between border border-[#6E5B80]/55 p-3">
                    <div className="flex h-[46%] items-center justify-center border border-[#514261] bg-[#0B080E]/65">
                      <svg width="32" height="32" viewBox="0 0 28 28" aria-hidden="true">
                        <path
                          d="M14 2L17 11L26 14L17 17L14 26L11 17L2 14L11 11L14 2Z"
                          fill="none"
                          stroke="#C8BED6"
                          strokeWidth="1.2"
                        />
                        <circle cx="14" cy="14" r="2.2" fill="#A61C42" />
                      </svg>
                    </div>

                    {/* Tarnished Silver Ring Pull */}
                    <div
                      aria-hidden="true"
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#C8BED6] bg-[#1D1524] shadow-md"
                    >
                      <span className="h-2.5 w-2.5 rounded-full border border-[#A61C42] bg-[#5A2D6B]" />
                    </div>

                    <div className="h-[42%] border border-[#514261] bg-[#0B080E]/55" />
                  </div>
                </div>
              </div>

              {/* Door Threshold */}
              <div className="h-2.5 w-[108%] bg-gradient-to-r from-[#1D1524] via-[#6D587F] to-[#1D1524]" />

              {/* Label */}
              <span
                className="mt-4 text-xl font-bold uppercase tracking-[0.2em] text-[#DDD3E8] transition-colors group-hover:text-white"
                style={{ fontFamily: '"Cinzel", Georgia, serif' }}
              >
                Alternative
              </span>
              <span className="mt-1 text-xs text-[#C8B9CF]">
                Goth · Punk · Grunge · Emo
              </span>
            </button>
          </div>

          {/* DOOR 3: FAIRY — Moss Green Arched Wood & Ivy */}
          <div className="flex flex-col items-center">
            <button
              type="button"
              onClick={() => enterDoor('fairy')}
              aria-label="Enter Fairy aesthetic storefront"
              className="door-trigger group relative flex w-full max-w-[260px] flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8FA87C] focus-visible:ring-offset-4 focus-visible:ring-offset-[#09080C]"
            >
              {/* Outer Arched Stone/Timber Frame */}
              <div className="door-perspective relative w-full rounded-t-[130px] border-2 border-[#6B7E5C]/70 bg-[#141A12] p-3 pb-0 shadow-[0_18px_45px_rgba(92,120,76,0.26)]">
                {/* Creeping Botanical Ivy SVG over arch */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 120"
                  className="pointer-events-none absolute -left-2 -top-2 z-20 w-[108%] opacity-90"
                >
                  <path
                    d="M15 88 C20 35, 60 12, 112 10 C162 12, 198 36, 206 84"
                    fill="none"
                    stroke="#5B7349"
                    strokeWidth="2.4"
                  />
                  {/* Ivy leaves */}
                  <path d="M26 52 c-8 -4 -10 5 -2 9 c6 2 9 -4 2 -9z" fill="#6F8C5A" />
                  <path d="M44 30 c-7 -6 -12 3 -5 9 c5 4 10 -3 5 -9z" fill="#829E6B" />
                  <path d="M74 16 c-5 -8 -13 -2 -8 6 c4 5 11 1 8 -6z" fill="#5D774B" />
                  <path d="M110 11 c-4 -8 -12 -4 -7 4 c4 6 11 3 7 -4z" fill="#7C9667" />
                  <path d="M148 18 c4 -8 12 -2 7 6 c-4 5 -11 1 -7 -6z" fill="#688454" />
                  <path d="M178 34 c7 -6 12 3 5 9 c-5 4 -10 -3 -5 -9z" fill="#87A470" />
                  <path d="M194 58 c8 -3 9 6 1 9 c-6 2 -8 -5 -1 -9z" fill="#5C754A" />
                </svg>

                {/* Backlight Spill */}
                <div
                  aria-hidden="true"
                  className="door-glow pointer-events-none absolute inset-3 bottom-0 rounded-t-[118px] bg-gradient-to-t from-[#6E5340] via-[#8FA87C] to-[#EAE3D2]"
                />

                {/* Coded HTML/CSS Arched Door Leaf */}
                <div className="door-leaf door-fairy-leaf relative aspect-[3/5] w-full overflow-hidden rounded-t-[118px] p-3.5">
                  <div className="relative flex h-full flex-col items-center justify-between rounded-t-[106px] border border-[#B2C4A0]/40 px-4 py-7">
                    {/* Delicate Moth & Crescent Emblem */}
                    <svg width="46" height="40" viewBox="0 0 48 40" aria-hidden="true" className="mt-2">
                      <path
                        d="M24 9v22M24 16C17 7.5 7 9.5 8 18c.7 6 7.5 7 16 2.5M24 16c7-8.5 17-6.5 16 2-.7 6-7.5 7-16 2.5"
                        fill="rgba(234, 227, 210, 0.16)"
                        stroke="#DDD4BE"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                      <circle cx="24" cy="6" r="1.5" fill="#DDD4BE" />
                    </svg>

                    {/* Antique Brass Handle */}
                    <div
                      aria-hidden="true"
                      className="absolute right-3 top-[54%] flex h-9 w-4 flex-col items-center justify-center rounded-full border border-[#D4C39A]/80 bg-gradient-to-b from-[#9A855C] to-[#4E412A] shadow-md"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-[#EFE5C9]" />
                      <span className="mt-1 h-2.5 w-[2px] bg-[#211C12]" />
                    </div>

                    {/* Lower Wood Strapping */}
                    <div className="w-full border-t border-b border-[#B2C4A0]/30 py-3 text-center">
                      <div className="mx-auto h-px w-10 bg-[#B2C4A0]/45" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Door Threshold */}
              <div className="h-2.5 w-[108%] rounded-sm bg-gradient-to-r from-[#242D20] via-[#7A8F6B] to-[#242D20]" />

              {/* Label */}
              <span
                className="mt-4 text-2xl font-medium italic text-[#C9D8B8] transition-colors group-hover:text-white"
                style={{ fontFamily: '"Fraunces", Georgia, serif' }}
              >
                Fairy
              </span>
              <span className="mt-1 text-xs text-[#C8B9CF]">
                Fairy grunge · Soft goth · Earthy vintage
              </span>
            </button>
          </div>
        </div>
      </main>

      {/* Quiet Utility Footer */}
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/10 pt-5 text-xs text-[#A398AE]">
        <Link to="/shop" className="hover:text-white hover:underline">
          Browse All Bundles
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/retrieve-order" className="hover:text-white hover:underline">
          Find My Questionnaire
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/faq" className="hover:text-white hover:underline">
          FAQ
        </Link>
        <span aria-hidden="true">·</span>
        <Link to="/admin" className="hover:text-white hover:underline">
          Owner Dashboard
        </Link>
      </footer>
    </div>
  );
}
