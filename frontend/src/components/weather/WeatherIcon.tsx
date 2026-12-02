import { useId } from "react";
import { skyOf } from "../../lib/weather";

export function WeatherIcon({ code, day = true, className = "size-32" }: { code: number; day?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  const sky = skyOf(code);
  const dark = sky === "rain" || sky === "storm";
  const showSun = day && (sky === "clear" || sky === "partly");
  const showMoon = !day && (sky === "clear" || sky === "partly");
  const showCloud = sky !== "clear";
  const solo = sky === "clear";

  const cloud = (fill: string) => (
    <>
      <circle cx="46" cy="66" r="19" fill={fill} />
      <circle cx="69" cy="57" r="24" fill={fill} />
      <circle cx="89" cy="71" r="14" fill={fill} />
      <rect x="25" y="63" width="78" height="27" rx="13.5" fill={fill} />
    </>
  );

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}sun`} cx="0.38" cy="0.34" r="0.75">
          <stop offset="0" stopColor="#FFF4B0" />
          <stop offset="0.45" stopColor="#FFD23F" />
          <stop offset="1" stopColor="#FF9F1C" />
        </radialGradient>
        <radialGradient id={`${id}glow`}>
          <stop offset="0" stopColor="#FFC93C" stopOpacity="0.55" />
          <stop offset="1" stopColor="#FFC93C" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}ray`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFCB45" />
          <stop offset="1" stopColor="#FF9A1F" />
        </linearGradient>
        <linearGradient id={`${id}cloud`} gradientUnits="userSpaceOnUse" x1="0" y1="32" x2="0" y2="92">
          {dark ? (
            <>
              <stop offset="0" stopColor="#EEF2F8" />
              <stop offset="0.5" stopColor="#B4C2D6" />
              <stop offset="1" stopColor="#7D90AC" />
            </>
          ) : (
            <>
              <stop offset="0" stopColor="#FFFFFF" />
              <stop offset="0.45" stopColor="#E0F0FF" />
              <stop offset="1" stopColor="#92C7FF" />
            </>
          )}
        </linearGradient>
        <radialGradient id={`${id}hl`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}drop`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#A8DBFF" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id={`${id}bolt`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#FFE680" />
          <stop offset="1" stopColor="#FFA41C" />
        </linearGradient>
        <radialGradient id={`${id}moon`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFFBE6" />
          <stop offset="1" stopColor="#F2D27A" />
        </radialGradient>
        <mask id={`${id}crescent`}>
          <rect width="120" height="120" fill="#fff" />
          <circle cx={solo ? 74 : 86} cy={solo ? 46 : 34} r={solo ? 21 : 15} fill="#000" />
        </mask>
        <filter id={`${id}blur`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {showSun && (
        <g transform={solo ? "translate(60 58)" : "translate(78 42)"}>
          <circle r={solo ? 48 : 36} fill={`url(#${id}glow)`} />
          {Array.from({ length: 8 }, (_, i) => (
            <rect
              key={i}
              x="-3"
              y={solo ? -45 : -35}
              width="6"
              height={solo ? 11 : 9}
              rx="3"
              fill={`url(#${id}ray)`}
              transform={`rotate(${i * 45 + (solo ? 0 : 20)})`}
            />
          ))}
          <circle r={solo ? 27 : 20} fill={`url(#${id}sun)`} />
        </g>
      )}

      {showMoon && (
        <g>
          <circle cx={solo ? 60 : 76} cy={solo ? 58 : 42} r={solo ? 40 : 28} fill={`url(#${id}glow)`} opacity="0.6" />
          <circle cx={solo ? 60 : 76} cy={solo ? 58 : 42} r={solo ? 25 : 17} fill={`url(#${id}moon)`} mask={`url(#${id}crescent)`} />
        </g>
      )}

      {showCloud && (
        <g transform={sky === "fog" ? "translate(0 -8)" : undefined}>
          <g transform="translate(0 7)" opacity="0.32" filter={`url(#${id}blur)`}>
            {cloud(dark ? "#3A4C6B" : "#4A8FE7")}
          </g>
          {cloud(`url(#${id}cloud)`)}
          <ellipse cx="60" cy="47" rx="20" ry="10" fill={`url(#${id}hl)`} opacity="0.85" />
        </g>
      )}

      {sky === "rain" &&
        [42, 61, 80].map((x, i) => (
          <path key={x} d="M0 0c3 5 4.5 7.5 4.5 9.8a4.5 4.5 0 0 1-9 0C-4.5 7.5-3 5 0 0Z" fill={`url(#${id}drop)`} transform={`translate(${x} ${96 + (i % 2) * 6}) rotate(14)`} />
        ))}
      {sky === "snow" &&
        [44, 62, 80].map((x, i) => <circle key={x} cx={x} cy={100 + (i % 2) * 7} r="4" fill="#fff" stroke="#BFD8F5" strokeWidth="1.2" />)}
      {sky === "storm" && <path d="M64 84 52 104h10l-5 14 16-22H62l6-12Z" fill={`url(#${id}bolt)`} />}
      {sky === "fog" &&
        [
          [24, 96, 72],
          [34, 106, 58],
        ].map(([x, y, w]) => <rect key={y} x={x} y={y} width={w} height="6" rx="3" fill="#E4EAF1" opacity="0.9" />)}
    </svg>
  );
}
