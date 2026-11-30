import React from 'react';

export const FairyLights: React.FC<{className?: string}> = ({className = ''}) => {
  const bulbs = [
    {x: 40, y: 22, delay: '0s', colour: '#F7D278'},
    {x: 110, y: 28, delay: '0.6s', colour: '#FFE59E'},
    {x: 185, y: 22, delay: '1.2s', colour: '#F4B95D'},
    {x: 260, y: 27, delay: '0.3s', colour: '#FFE59E'},
    {x: 335, y: 21, delay: '1.7s', colour: '#F7D278'},
    {x: 410, y: 28, delay: '0.9s', colour: '#F4B95D'},
    {x: 485, y: 22, delay: '1.4s', colour: '#FFE59E'},
    {x: 560, y: 27, delay: '0.4s', colour: '#F7D278'},
    {x: 635, y: 21, delay: '1.9s', colour: '#FFE59E'},
    {x: 710, y: 28, delay: '0.7s', colour: '#F4B95D'},
    {x: 785, y: 22, delay: '1.1s', colour: '#F7D278'},
    {x: 860, y: 27, delay: '0.2s', colour: '#FFE59E'},
    {x: 935, y: 21, delay: '1.5s', colour: '#F4B95D'},
    {x: 1010, y: 28, delay: '0.8s', colour: '#FFE59E'},
    {x: 1085, y: 22, delay: '1.3s', colour: '#F7D278'},
    {x: 1160, y: 26, delay: '0.5s', colour: '#FFE59E'},
  ];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none w-full overflow-hidden select-none ${className}`}
    >
      <svg
        viewBox="0 0 1200 48"
        preserveAspectRatio="none"
        className="w-full h-9 sm:h-11 block"
      >
        <defs>
          <radialGradient id="bulb-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE9A3" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#E5B95C" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#E5B95C" stopOpacity="0" />
          </radialGradient>
        </defs>
        <path
          d="M0,10 Q75,32 150,12 T300,14 T450,12 T600,14 T750,12 T900,14 T1050,12 T1200,12"
          fill="none"
          stroke="#2E2017"
          strokeWidth="1.6"
          strokeOpacity="0.7"
        />
        {bulbs.map((b, i) => (
          <g
            key={i}
            className="animate-fairy-bulb"
            style={{
              animationDelay: b.delay,
              transformOrigin: `${b.x}px ${b.y}px`,
            }}
          >
            <circle cx={b.x} cy={b.y + 4} r="16" fill="url(#bulb-halo)" />
            <rect x={b.x - 2} y={b.y - 6} width="4" height="5" rx="1" fill="#3B2B20" />
            <ellipse cx={b.x} cy={b.y + 3} rx="4" ry="5.5" fill={b.colour} />
          </g>
        ))}
      </svg>
    </div>
  );
};

const SNOWFLAKES = [
  {left: '6%', size: 4, duration: '11s', delay: '0s', opacity: 0.45},
  {left: '14%', size: 6, duration: '15s', delay: '-4s', opacity: 0.35},
  {left: '23%', size: 3.5, duration: '12s', delay: '-2s', opacity: 0.5},
  {left: '32%', size: 5, duration: '16s', delay: '-9s', opacity: 0.3},
  {left: '41%', size: 4, duration: '13s', delay: '-6s', opacity: 0.4},
  {left: '50%', size: 5.5, duration: '14s', delay: '-1s', opacity: 0.35},
  {left: '60%', size: 3.5, duration: '11.5s', delay: '-7s', opacity: 0.45},
  {left: '68%', size: 6, duration: '17s', delay: '-3s', opacity: 0.3},
  {left: '77%', size: 4, duration: '12.5s', delay: '-8s', opacity: 0.45},
  {left: '86%', size: 5, duration: '14.5s', delay: '-5s', opacity: 0.35},
  {left: '93%', size: 3.5, duration: '13.5s', delay: '-10s', opacity: 0.45},
];

export const Snowfall: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      <FloatingCandles />
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="animate-snow absolute -top-4 rounded-full bg-[#FFFDF8]"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            opacity: flake.opacity,
          }}
        />
      ))}
    </div>
  );
};

// Candle and crescent moon emblem
export const HollySprig: React.FC<{className?: string}> = ({className = 'w-12 h-12'}) => (
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
    <path d="M47 8a14 14 0 1 0 11 22a11 11 0 1 1-11-22Z" fill="#D6A94A" />
    <rect x="18" y="30" width="12" height="26" rx="3" fill="#EBDDBB" stroke="#A97B23" />
    <ellipse cx="24" cy="21" rx="5" ry="9" fill="#F2A33A" />
    <ellipse cx="24" cy="24" rx="2.2" ry="4.5" fill="#FFE59E" />
    <path d="M12 57h24" stroke="#A97B23" strokeWidth="3" strokeLinecap="round" />
  </svg>
);

const CANDLES = [
  {left: '4%', top: '14%', delay: '0s'},
  {left: '15%', top: '48%', delay: '-2s'},
  {left: '82%', top: '22%', delay: '-1s'},
  {left: '93%', top: '58%', delay: '-3s'},
  {left: '8%', top: '78%', delay: '-4s'},
  {left: '88%', top: '84%', delay: '-2.5s'},
];

const FloatingCandles: React.FC = () => (
  <>
    {CANDLES.map((c) => (
      <span
        key={c.left}
        className="animate-candle absolute opacity-60"
        style={{left: c.left, top: c.top, animationDelay: c.delay}}
      >
        <span className="block mx-auto w-2 h-3.5 rounded-full bg-[#FFC861] shadow-[0_0_14px_6px_rgba(255,190,80,0.45)]" />
        <span className="block w-2.5 h-9 rounded-sm bg-[#EBDDBB]" />
      </span>
    ))}
  </>
);

export const GoldStar: React.FC<{className?: string}> = ({className = 'w-5 h-5'}) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M16 2.5L19.9 10.7L28.9 11.9L22.3 18.2L24 27.1L16 22.8L8 27.1L9.7 18.2L3.1 11.9L12.1 10.7L16 2.5Z"
      fill="url(#gold-star-grad)"
      stroke="#FCE39D"
      strokeWidth="0.9"
      strokeLinejoin="round"
    />
    <defs>
      <linearGradient id="gold-star-grad" x1="4" y1="3" x2="28" y2="28" gradientUnits="userSpaceOnUse">
        <stop stopColor="#F4D78C" />
        <stop offset="0.55" stopColor="#D6A94A" />
        <stop offset="1" stopColor="#A97B23" />
      </linearGradient>
    </defs>
  </svg>
);

export const WaxSeal: React.FC<{className?: string}> = ({className = 'w-20 h-20'}) => (
  <svg viewBox="0 0 96 96" fill="none" aria-hidden="true" className={className}>
    <path
      d="M48 6C57 6 65 9 72 14C81 20 88 29 89 41C90 52 87 64 80 73C72 83 61 90 48 90C35 90 23 84 16 74C9 65 6 53 7 42C8 30 15 19 25 13C32 8 40 6 48 6Z"
      fill="#8A1522"
    />
    <circle cx="48" cy="48" r="31" fill="#A51D2B" stroke="#C9424E" strokeWidth="1.5" />
    <circle cx="48" cy="48" r="24" fill="#8C1622" stroke="#E2BA64" strokeOpacity="0.4" strokeWidth="1" />
    <path
      d="M48 31L51.3 40.3L61 40.8L53.5 46.8L56.1 56.2L48 50.8L39.9 56.2L42.5 46.8L35 40.8L44.7 40.3L48 31Z"
      fill="#E5C16C"
    />
  </svg>
);
