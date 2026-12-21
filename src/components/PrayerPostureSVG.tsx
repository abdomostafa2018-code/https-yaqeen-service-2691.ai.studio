import type { PostureKey } from '../data/prayerGuideData';

interface PrayerPostureSVGProps {
  posture: PostureKey;
  className?: string;
}

/**
 * Clean, minimal geometric silhouette illustrations representing each prayer posture
 * with zero facial features, honoring traditional Islamic artistic sensitivity.
 */
export function PrayerPostureSVG({ posture, className = 'w-44 h-44' }: PrayerPostureSVGProps) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle prayer rug line */}
      <line
        x1="20"
        y1="152"
        x2="160"
        y2="152"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        className="text-[#14533C]/30 dark:text-[#66C7A3]/30"
      />
      {/* Directional Qibla arrow hint */}
      <path
        d="M148 144 L156 152 L148 160"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-[#9A7B3E]/60 dark:text-[#D4B46E]/60"
      />

      {/* Arch framing accent */}
      <path
        d="M42 152 V76 C42 48 64 28 90 28 C116 28 138 48 138 76 V152"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="4 4"
        className="text-[#9A7B3E]/25 dark:text-[#D4B46E]/25"
      />

      {posture === 'takbeer' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          <circle cx="90" cy="48" r="10" fill="currentColor" />
          {/* Torso */}
          <path d="M90 62 L90 108" stroke="currentColor" strokeWidth="14" strokeLinecap="round" />
          {/* Legs */}
          <path d="M86 108 L84 148 M94 108 L96 148" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
          {/* Raised hands for Takbeer */}
          <path d="M86 70 Q68 68 70 50" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M94 70 Q112 68 110 50" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <circle cx="70" cy="47" r="3.5" fill="currentColor" />
          <circle cx="110" cy="47" r="3.5" fill="currentColor" />
        </g>
      )}

      {posture === 'standing' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          <circle cx="92" cy="48" r="10" fill="currentColor" />
          {/* Torso slight side view */}
          <path d="M90 62 L90 108" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />
          {/* Hands folded on chest */}
          <path d="M90 70 Q105 78 96 86" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          {/* Legs */}
          <path d="M90 108 L90 148" stroke="currentColor" strokeWidth="8.5" strokeLinecap="round" />
          {/* Feet pointing right (Qibla) */}
          <path d="M88 148 L104 148" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {posture === 'itidal' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          <circle cx="92" cy="48" r="10" fill="currentColor" />
          <path d="M90 62 L90 108" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />
          {/* Arms slightly raised / returning to sides */}
          <path d="M92 68 Q106 82 104 98" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M88 68 Q78 85 80 100" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.65" />
          <path d="M90 108 L90 148" stroke="currentColor" strokeWidth="8.5" strokeLinecap="round" />
          <path d="M88 148 L104 148" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
        </g>
      )}

      {posture === 'ruku' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          {/* Horizontal straight back */}
          <path d="M62 88 L112 88" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />
          {/* Head level with back */}
          <circle cx="126" cy="88" r="10" fill="currentColor" />
          {/* Legs straight */}
          <path d="M64 90 L66 148" stroke="currentColor" strokeWidth="8.5" strokeLinecap="round" />
          {/* Arms straight down holding knees */}
          <path d="M108 92 L78 122 L68 124" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          {/* Foot */}
          <path d="M64 148 L82 148" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
          {/* Straight-back highlight guide */}
          <line x1="60" y1="76" x2="128" y2="76" stroke="#9A7B3E" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.7" />
        </g>
      )}

      {posture === 'sujud' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          {/* Knees on ground */}
          <path d="M52 148 L74 148" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" />
          {/* Lower leg upright toes pointing Qibla */}
          <path d="M52 146 L52 126" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
          {/* Thighs raised */}
          <path d="M74 144 L66 112" stroke="currentColor" strokeWidth="10" strokeLinecap="round" />
          {/* Curved back descending to forehead */}
          <path d="M66 110 Q90 98 118 134" stroke="currentColor" strokeWidth="12" strokeLinecap="round" fill="none" />
          {/* Head / forehead touching ground */}
          <circle cx="128" cy="140" r="9.5" fill="currentColor" />
          {/* Arm bent cleanly with palm on floor */}
          <path d="M106 118 L112 147 L124 147" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      )}

      {(posture === 'jalsah' || posture === 'tashahhud') && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          {/* Head */}
          <circle cx="80" cy="78" r="10" fill="currentColor" />
          {/* Upright torso */}
          <path d="M78 92 L78 134" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />
          {/* Folded thighs & knees resting on mat */}
          <path d="M76 142 L116 142" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
          {/* Upright heel behind */}
          <path d="M58 148 L64 128" stroke="currentColor" strokeWidth="6" strokeLinecap="round" />
          {/* Forearm resting on knee */}
          <path d="M82 104 Q98 118 114 132" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          {posture === 'tashahhud' && (
            /* Subtle raised index finger for Tashahhud */
            <path d="M114 132 L124 126" stroke="#9A7B3E" strokeWidth="3" strokeLinecap="round" />
          )}
        </g>
      )}

      {posture === 'salam' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          <circle cx="90" cy="78" r="10" fill="currentColor" />
          <path d="M90 92 L90 134" stroke="currentColor" strokeWidth="13" strokeLinecap="round" />
          <path d="M68 142 L112 142" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
          {/* Left & Right gentle Salam arcs */}
          <path d="M68 78 Q56 78 52 70" stroke="#9A7B3E" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M112 78 Q124 78 128 70" stroke="#9A7B3E" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M56 66 L51 70 L56 74" stroke="#9A7B3E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M124 66 L129 70 L124 74" stroke="#9A7B3E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      )}

      {posture === 'tayammum' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          {/* Soft earth mound */}
          <path d="M48 148 Q90 120 132 148 Z" fill="currentColor" opacity="0.22" />
          {/* Two clean stylized hands */}
          <path d="M72 96 V122 C72 128 84 128 84 122 V96" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" />
          <path d="M96 96 V122 C96 128 108 128 108 122 V96" stroke="currentColor" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Gentle downward motion arrows */}
          <path d="M78 72 V88 M74 84 L78 88 L82 84" stroke="#9A7B3E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M102 72 V88 M98 84 L102 88 L106 84" stroke="#9A7B3E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}

      {posture === 'wudu' && (
        <g className="text-[#14533C] dark:text-[#5DC69F]">
          {/* Pure water drop emblem */}
          <path
            d="M90 56 C90 56 66 86 66 106 C66 119 77 130 90 130 C103 130 114 119 114 106 C114 86 90 56 90 56 Z"
            fill="currentColor"
            opacity="0.18"
            stroke="currentColor"
            strokeWidth="3"
          />
          <path
            d="M80 108 Q84 118 92 119"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.7"
          />
          <circle cx="90" cy="46" r="3" fill="#9A7B3E" />
        </g>
      )}
    </svg>
  );
}
