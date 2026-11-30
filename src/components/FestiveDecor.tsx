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

export const HollySprig: React.FC<{className?: string}> = ({className = 'w-12 h-12'}) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={className}
  >
    <path
      d="M31 33C24 26 14 25 8 29C12 34 11 40 8 44C15 44 24 41 31 33Z"
      fill="#184730"
    />
    <path
      d="M33 33C40 26 50 25 56 29C52 34 53 40 56 44C49 44 40 41 33 33Z"
      fill="#1F593D"
    />
    <path
      d="M32 31C30 22 33 13 39 9C40 15 44 19 49 20C43 25 38 29 32 31Z"
      fill="#133A26"
    />
    <circle cx="30" cy="34" r="4.2" fill="#B61D29" />
    <circle cx="36" cy="36" r="3.8" fill="#9E1B24" />
    <circle cx="32" cy="29" r="3.6" fill="#C92835" />
    <circle cx="28.8" cy="32.6" r="1.1" fill="#F8B4B9" />
    <circle cx="31" cy="27.8" r="1" fill="#F8B4B9" />
  </svg>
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
