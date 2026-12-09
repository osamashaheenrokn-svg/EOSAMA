// Decorative construction skyline (towers, a building under construction, tower cranes),
// drawn in SVG so it needs no image files. Purely visual: hidden from screen readers,
// ignores clicks, and sits behind the page content.

function windows(x0, y0, cols, rows) {
  const out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) out.push(<rect key={`${x0}-${r}-${c}`} x={x0 + c * 20} y={y0 + r * 30} width="10" height="14" />);
  return out;
}

export function Skyline({ buildingColor, craneColor, buildingOpacity = 1, craneOpacity = 1, windowColor = "#fff", className = "" }) {
  return (
    <svg viewBox="0 0 1600 360" preserveAspectRatio="xMidYMax slice" className={`block w-full h-full ${className}`} aria-hidden="true" focusable="false">
      <g fill={buildingColor} opacity={buildingOpacity}>
        <g opacity=".45">
          <rect x="0" y="250" width="70" height="110" /><rect x="80" y="220" width="55" height="140" />
          <rect x="150" y="260" width="90" height="100" /><rect x="420" y="235" width="60" height="125" />
          <rect x="490" y="200" width="45" height="160" /><rect x="760" y="245" width="80" height="115" />
          <rect x="1180" y="230" width="70" height="130" /><rect x="1260" y="205" width="50" height="155" />
          <rect x="1460" y="240" width="80" height="120" /><rect x="1545" y="215" width="55" height="145" />
        </g>
        {/* tapered tower with an open arch at the top */}
        <path fillRule="evenodd" d="M560 360 L575 120 Q600 40 625 20 Q650 40 675 120 L690 360 Z M600 92 Q625 40 650 92 Q640 70 625 66 Q610 70 600 92 Z" />
        <rect x="618" y="10" width="14" height="8" rx="2" />
        {/* pyramid tower with a sphere */}
        <path d="M870 360 L930 90 L990 360 Z" />
        <circle cx="930" cy="140" r="16" fill={windowColor} opacity=".5" />
        <rect x="928" y="40" width="4" height="52" />
        <rect x="250" y="180" width="80" height="180" /><rect x="340" y="215" width="70" height="145" />
        <rect x="700" y="230" width="60" height="130" /><rect x="1000" y="190" width="70" height="170" />
        <rect x="1080" y="225" width="90" height="135" /><rect x="1320" y="175" width="75" height="185" />
        <rect x="1400" y="230" width="55" height="130" />
        <g fill={windowColor} opacity=".35">{windows(262, 195, 3, 2)}{windows(1335, 190, 3, 2)}</g>
        <rect x="0" y="356" width="1600" height="4" />
      </g>
      {/* building under construction */}
      <g stroke={buildingColor} opacity={buildingOpacity} strokeWidth="3" fill="none">
        <rect x="1100" y="120" width="120" height="240" />
        <path d="M1100 160H1220M1100 200H1220M1100 240H1220M1100 280H1220M1100 320H1220M1140 120V360M1180 120V360" />
        <path d="M1100 120L1140 160M1140 120L1180 160M1180 120L1220 160" opacity=".5" />
      </g>
      {/* tower cranes */}
      <g stroke={craneColor} opacity={craneOpacity} strokeWidth="3" fill="none">
        <path d="M1210 360V40M1222 360V40M1210 60L1222 80L1210 100L1222 120L1210 140L1222 160L1210 180L1222 200L1210 220L1222 240L1210 260L1222 280L1210 300L1222 320L1210 340" />
        <path d="M1000 40H1420M1000 52H1420M1216 10L1000 40M1216 10L1420 40M1330 52V130" />
        <rect x="1320" y="130" width="20" height="14" />
        <path d="M400 360V80M410 360V80M300 80H560M300 90H560M405 55L300 80M405 55L560 80M480 90V170" />
        <rect x="470" y="170" width="20" height="12" />
      </g>
    </svg>
  );
}

// Very faint skyline fixed to the bottom of the screen, behind everything. The parent needs
// `isolate` (its own stacking context) so this paints above the page colour but under content.
export function ConstructionBackdrop() {
  return (
    <div className="no-print fixed inset-x-0 bottom-0 h-[38vh] -z-10 pointer-events-none select-none" aria-hidden="true">
      <Skyline buildingColor="#24272d" buildingOpacity={0.07} craneColor="#e8871e" craneOpacity={0.22} />
    </div>
  );
}
