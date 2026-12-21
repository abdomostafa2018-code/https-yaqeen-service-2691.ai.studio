import { SCENE_IMAGES } from '../components/VerseVideoPlayer';
import type { CardArtItem } from '../utils/cardArtLibrary';

interface CardArtThumbnailProps {
  item: CardArtItem;
  className?: string;
}

/**
 * Lightweight inline SVG + gradient miniature artwork preview so every single
 * card background & animated video template visually matches its full canvas render.
 */
export function CardArtThumbnail({ item, className = '' }: CardArtThumbnailProps) {
  if (item.imgKey) {
    return (
      <img
        src={SCENE_IMAGES[item.imgKey]}
        alt={item.label}
        loading="lazy"
        className={`absolute inset-0 w-full h-full object-cover ${className}`}
      />
    );
  }

  const [c1, , accent] = item.palette;
  const strokeColor = item.isLight ? `${accent}66` : `${accent}88`;
  const fillSoft = item.isLight ? `${accent}26` : `${accent}40`;

  return (
    <div
      className={`absolute inset-0 overflow-hidden ${className}`}
      style={{ background: item.cssPreview }}
    >
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full block"
        aria-hidden="true"
      >
        {item.style === 'crescent-sky' && (
          <>
            <circle cx="22" cy="18" r="1.4" fill={accent} opacity="0.8" />
            <circle cx="78" cy="24" r="1.2" fill={accent} opacity="0.7" />
            <circle cx="65" cy="12" r="1" fill={accent} opacity="0.6" />
            <circle cx="34" cy="30" r="0.9" fill={accent} opacity="0.55" />
            <circle cx="50" cy="28" r="10" fill={accent} />
            <circle cx="54" cy="25" r="8.8" fill={c1} />
            <path d="M0 84 Q30 74 55 83 T100 78 L100 100 L0 100 Z" fill="rgba(0,0,0,0.32)" />
          </>
        )}

        {item.style === 'dome-sky' && (
          <>
            <circle cx="72" cy="20" r="6" fill={accent} opacity="0.9" />
            <circle cx="74.5" cy="18.5" r="5.3" fill={c1} />
            <circle cx="26" cy="22" r="1.3" fill={accent} opacity="0.75" />
            <circle cx="48" cy="16" r="1.1" fill={accent} opacity="0.6" />
            <path
              d="M0 100 L0 80 L22 80 L22 50 L24 44 L26 50 L26 76 L34 76 Q50 52 66 76 L74 76 L74 52 L76 46 L78 52 L78 80 L100 80 L100 100 Z"
              fill={item.isLight ? `${accent}44` : 'rgba(0,0,0,0.45)'}
            />
          </>
        )}

        {item.style === 'lantern-glow' && (
          <>
            <circle cx="22" cy="34" r="16" fill={accent} opacity="0.22" />
            <line x1="22" y1="0" x2="22" y2="20" stroke={strokeColor} strokeWidth="1.4" />
            <polygon points="15,28 22,20 29,28 31,42 22,49 13,42" fill={accent} opacity="0.85" />
            <circle cx="22" cy="35" r="3.2" fill="#FFF6D1" />
            <circle cx="78" cy="40" r="14" fill={accent} opacity="0.2" />
            <line x1="78" y1="0" x2="78" y2="26" stroke={strokeColor} strokeWidth="1.4" />
            <polygon points="72,34 78,26 84,34 86,46 78,52 70,46" fill={accent} opacity="0.8" />
            <circle cx="78" cy="40" r="2.8" fill="#FFF6D1" />
          </>
        )}

        {item.style === 'chandelier' && (
          <>
            <line x1="50" y1="0" x2="50" y2="22" stroke={strokeColor} strokeWidth="1.5" />
            <path d="M24 30 Q50 42 76 30" fill="none" stroke={strokeColor} strokeWidth="1.3" />
            <path d="M16 40 Q50 56 84 40" fill="none" stroke={strokeColor} strokeWidth="1.1" />
            {[24, 37, 50, 63, 76].map((x, idx) => (
              <g key={x}>
                <line x1={x} y1={28 + (idx === 2 ? 0 : 4)} x2={x} y2={42 + (idx % 2) * 8} stroke={strokeColor} strokeWidth="0.9" />
                <circle cx={x} cy={44 + (idx % 2) * 8} r="4.5" fill={accent} opacity="0.28" />
                <circle cx={x} cy={44 + (idx % 2) * 8} r="1.9" fill="#FFF4C8" />
              </g>
            ))}
          </>
        )}

        {item.style === 'arch' && (
          <>
            <path
              d="M18 96 L18 42 Q18 14 50 10 Q82 14 82 42 L82 96"
              fill="none"
              stroke={strokeColor}
              strokeWidth="2.2"
            />
            <path
              d="M24 96 L24 44 Q24 21 50 17 Q76 21 76 44 L76 96"
              fill="none"
              stroke={strokeColor}
              strokeWidth="1"
              opacity="0.7"
            />
            <line x1="50" y1="10" x2="50" y2="26" stroke={strokeColor} strokeWidth="1" />
            <circle cx="50" cy="28" r="2.2" fill={accent} />
          </>
        )}

        {item.style === 'dunes' && (
          <>
            <circle cx="50" cy="30" r="14" fill={accent} opacity="0.45" />
            <path d="M0 72 Q28 54 62 70 T100 62 L100 100 L0 100 Z" fill={item.isLight ? `${accent}26` : 'rgba(0,0,0,0.28)'} />
            <path d="M0 82 Q36 66 72 82 T100 76 L100 100 L0 100 Z" fill={item.isLight ? `${accent}3D` : 'rgba(0,0,0,0.42)'} />
          </>
        )}

        {item.style === 'mountains' && (
          <>
            <circle cx="52" cy="28" r="12" fill={accent} opacity="0.4" />
            <polygon points="0,78 28,46 56,74 80,42 100,68 100,100 0,100" fill={item.isLight ? `${accent}24` : 'rgba(0,0,0,0.28)'} />
            <polygon points="0,88 34,62 66,86 100,60 100,100 0,100" fill={item.isLight ? `${accent}40` : 'rgba(0,0,0,0.44)'} />
          </>
        )}

        {item.style === 'rosette' && (
          <g transform="translate(50,50)" stroke={strokeColor} fill="none" strokeWidth="1.2">
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
              <ellipse key={deg} rx="10" ry="30" transform={`rotate(${deg})`} opacity="0.55" />
            ))}
            <circle r="10" fill={fillSoft} />
          </g>
        )}

        {item.style === 'mandala' && (
          <g stroke={strokeColor} fill="none" strokeWidth="1">
            <circle cx="50" cy="50" r="34" strokeDasharray="3 3" />
            <circle cx="50" cy="50" r="24" />
            <circle cx="0" cy="0" r="26" />
            <circle cx="100" cy="0" r="26" />
            <circle cx="0" cy="100" r="26" />
            <circle cx="100" cy="100" r="26" />
            <rect x="34" y="34" width="32" height="32" transform="rotate(45 50 50)" opacity="0.65" />
          </g>
        )}

        {item.style === 'geometric' && (
          <g stroke={strokeColor} fill="none" strokeWidth="1" opacity="0.65">
            <rect x="14" y="14" width="24" height="24" />
            <rect x="14" y="14" width="24" height="24" transform="rotate(45 26 26)" />
            <rect x="62" y="14" width="24" height="24" />
            <rect x="62" y="14" width="24" height="24" transform="rotate(45 74 26)" />
            <rect x="38" y="38" width="24" height="24" />
            <rect x="38" y="38" width="24" height="24" transform="rotate(45 50 50)" />
            <rect x="14" y="62" width="24" height="24" />
            <rect x="62" y="62" width="24" height="24" />
          </g>
        )}

        {item.style === 'mosaic' && (
          <g stroke={strokeColor} fill="none" strokeWidth="1" opacity="0.6">
            <polygon points="50,8 92,50 50,92 8,50" />
            <polygon points="50,24 76,50 50,76 24,50" />
            <line x1="0" y1="50" x2="100" y2="50" />
            <line x1="50" y1="0" x2="50" y2="100" />
          </g>
        )}

        {item.style === 'sunburst' && (
          <g fill={accent} opacity="0.2">
            <polygon points="50,-4 10,100 28,100" />
            <polygon points="50,-4 42,100 58,100" />
            <polygon points="50,-4 72,100 90,100" />
          </g>
        )}

        {item.style === 'waves' && (
          <>
            <path d="M0 64 Q25 54 50 64 T100 64 L100 100 L0 100 Z" fill={accent} opacity="0.18" />
            <path d="M0 76 Q25 66 50 76 T100 76 L100 100 L0 100 Z" fill={accent} opacity="0.28" />
            <path d="M0 88 Q25 80 50 88 T100 88 L100 100 L0 100 Z" fill={accent} opacity="0.38" />
          </>
        )}

        {item.style === 'stars' && (
          <g fill={item.isLight ? accent : '#FFF5D6'}>
            <circle cx="18" cy="18" r="1.7" opacity="0.85" />
            <circle cx="42" cy="12" r="1.1" opacity="0.7" />
            <circle cx="74" cy="22" r="2" opacity="0.9" />
            <circle cx="88" cy="40" r="1.2" opacity="0.65" />
            <circle cx="28" cy="48" r="1.4" opacity="0.75" />
            <circle cx="60" cy="44" r="1" opacity="0.6" />
            <circle cx="16" cy="74" r="1.5" opacity="0.7" />
            <circle cx="80" cy="72" r="1.3" opacity="0.8" />
            <path d="M74 16 L74 28 M68 22 L80 22" stroke={item.isLight ? accent : '#FFF5D6'} strokeWidth="0.7" opacity="0.7" />
          </g>
        )}

        {item.style === 'bokeh' && (
          <g fill={accent} opacity="0.24">
            <circle cx="20" cy="26" r="12" />
            <circle cx="78" cy="20" r="9" />
            <circle cx="52" cy="52" r="16" opacity="0.16" />
            <circle cx="26" cy="76" r="10" />
            <circle cx="82" cy="72" r="14" />
          </g>
        )}

        {item.style === 'floral-dots' && (
          <g stroke={strokeColor} fill="none" strokeWidth="1.2">
            <circle cx="0" cy="0" r="22" />
            <circle cx="0" cy="0" r="32" opacity="0.55" />
            <circle cx="100" cy="0" r="22" />
            <circle cx="100" cy="100" r="24" />
            <circle cx="0" cy="100" r="22" />
            <circle cx="24" cy="24" r="2" fill={accent} />
            <circle cx="76" cy="72" r="2" fill={accent} />
          </g>
        )}

        {item.style === 'marble' && (
          <g stroke={strokeColor} fill="none" strokeWidth="1.4" opacity="0.6">
            <path d="M12 0 Q28 30 18 58 T32 100" />
            <path d="M68 0 Q52 24 72 52 T58 100" />
            <path d="M88 10 Q74 44 92 78" opacity="0.45" />
          </g>
        )}
      </svg>
    </div>
  );
}
