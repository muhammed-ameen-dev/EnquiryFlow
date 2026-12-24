export default function InstituteBuildingIllustration() {
  return (
    <svg
      viewBox="0 0 680 340"
      width="100%"
      height="auto"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="institute-building-svg"
      role="img"
      aria-label="Modern glass-fronted coaching institute building"
    >
      <defs>
        <linearGradient id="glassMain" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E3A8A" stopOpacity="0.92" />
          <stop offset="48%" stopColor="#2563EB" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.82" />
        </linearGradient>
        <linearGradient id="glassWing" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1E40AF" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.72" />
        </linearGradient>
        <linearGradient id="concreteLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="concreteSide" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id="warmGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="warmLobby" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.92" />
          <stop offset="100%" stopColor="#FDE68A" stopOpacity="0.62" />
        </linearGradient>
        <linearGradient id="glassSheen" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="plazaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#F8FAFC" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="shrubGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#22C55E" stopOpacity="0.45" />
        </linearGradient>
        <linearGradient id="cloudSoft" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.94" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.72" />
        </linearGradient>
      </defs>

      {/* Soft distant skyline silhouettes for depth */}
      <g opacity="0.18">
        <rect x="34" y="168" width="46" height="122" rx="4" fill="#FFFFFF" />
        <rect x="92" y="142" width="38" height="148" rx="4" fill="#FFFFFF" />
        <rect x="556" y="154" width="42" height="136" rx="4" fill="#FFFFFF" />
        <rect x="608" y="180" width="38" height="110" rx="4" fill="#FFFFFF" />
      </g>

      {/* Subtle architectural shadow on plaza */}
      <ellipse cx="342" cy="296" rx="255" ry="18" fill="#1E3A8A" opacity="0.18" />

      {/* Ground plaza base */}
      <path d="M52 292H628L660 332H20L52 292Z" fill="url(#plazaGrad)" />

      {/* Right modern glass east wing (secondary perspective depth) */}
      <g>
        <polygon points="436,112 580,144 580,290 436,290" fill="url(#concreteSide)" />
        <polygon points="436,112 580,144 580,154 436,124" fill="#F8FAFC" />
        <polygon points="444,132 570,158 570,272 444,272" fill="url(#glassWing)" />
        {/* Warm lit east wing windows */}
        <polygon points="452,144 484,151 484,174 452,169" fill="url(#warmGlow)" opacity="0.55" />
        <polygon points="528,160 560,167 560,190 528,185" fill="url(#warmGlow)" opacity="0.38" />
        <polygon points="490,194 522,200 522,223 490,219" fill="url(#warmGlow)" opacity="0.62" />
        <polygon points="452,232 484,235 484,258 452,257" fill="url(#warmGlow)" opacity="0.48" />
        <polygon points="528,238 560,240 560,263 528,262" fill="url(#warmGlow)" opacity="0.44" />
        {/* East wing vertical mullions */}
        <line x1="487" y1="141" x2="487" y2="272" stroke="#E0F2FE" strokeOpacity="0.45" strokeWidth="1.5" />
        <line x1="525" y1="149" x2="525" y2="272" stroke="#E0F2FE" strokeOpacity="0.45" strokeWidth="1.5" />
        {/* Horizontal floor slabs */}
        <polygon points="436,174 580,197 580,203 436,182" fill="#E2E8F0" />
        <polygon points="436,222 580,238 580,244 436,230" fill="#E2E8F0" />
        {/* Diagonal sky sheen */}
        <polygon points="444,132 512,146 476,272 444,272" fill="url(#glassSheen)" />
      </g>

      {/* Left architectural concrete wing */}
      <g>
        <polygon points="102,138 190,118 190,290 102,290" fill="url(#concreteSide)" />
        <polygon points="116,154 176,142 176,272 116,272" fill="url(#glassWing)" />
        <polygon points="122,162 146,157 146,181 122,184" fill="url(#warmGlow)" opacity="0.52" />
        <polygon points="150,198 171,195 171,219 150,221" fill="url(#warmGlow)" opacity="0.48" />
        <polygon points="122,235 146,234 146,257 122,257" fill="url(#warmGlow)" opacity="0.58" />
        <polygon points="102,186 190,174 190,181 102,193" fill="#F1F5F9" />
        <polygon points="102,226 190,219 190,225 102,232" fill="#F1F5F9" />
        <line x1="148" y1="148" x2="148" y2="272" stroke="#E0F2FE" strokeOpacity="0.45" strokeWidth="1.5" />
      </g>

      {/* Main central 4-story glass-fronted building */}
      <g>
        {/* Rooftop penthouse / parapet */}
        <rect x="214" y="42" width="198" height="22" rx="4" fill="#F8FAFC" />
        <rect x="214" y="56" width="198" height="8" fill="#CBD5E1" />
        <rect x="228" y="48" width="170" height="5" rx="2" fill="#93C5FD" opacity="0.6" />

        {/* Main structural frame */}
        <rect x="186" y="64" width="256" height="226" rx="4" fill="url(#concreteLight)" />
        {/* Side shadow edge */}
        <rect x="434" y="64" width="8" height="226" fill="#CBD5E1" />

        {/* Glass curtain wall */}
        <rect x="198" y="78" width="224" height="196" rx="2" fill="url(#glassMain)" />

        {/* Warm glowing interior rooms (varied softly for realism) */}
        {/* Floor 4 */}
        <rect x="206" y="88" width="44" height="28" rx="1.5" fill="url(#warmGlow)" opacity="0.72" />
        <rect x="314" y="88" width="44" height="28" rx="1.5" fill="url(#warmGlow)" opacity="0.42" />
        <rect x="368" y="88" width="44" height="28" rx="1.5" fill="url(#warmGlow)" opacity="0.58" />
        {/* Floor 3 */}
        <rect x="260" y="132" width="44" height="28" rx="1.5" fill="url(#warmGlow)" opacity="0.76" />
        <rect x="314" y="132" width="44" height="28" rx="1.5" fill="url(#warmGlow)" opacity="0.6" />
        {/* Floor 2 */}
        <rect x="206" y="176" width="44" height="28" rx="1.5" fill="url(#warmGlow)" opacity="0.55" />
        <rect x="368" y="176" width="44" height="28" rx="1.5" fill="url(#warmGlow)" opacity="0.78" />

        {/* Architectural horizontal floor bands */}
        <rect x="184" y="118" width="260" height="8" rx="1" fill="#F8FAFC" />
        <rect x="184" y="162" width="260" height="8" rx="1" fill="#F8FAFC" />
        <rect x="184" y="206" width="260" height="8" rx="1" fill="#F8FAFC" />

        {/* Vertical curtain-wall mullions */}
        <line x1="255" y1="78" x2="255" y2="214" stroke="#E0F2FE" strokeOpacity="0.6" strokeWidth="2" />
        <line x1="309" y1="78" x2="309" y2="214" stroke="#E0F2FE" strokeOpacity="0.6" strokeWidth="2" />
        <line x1="363" y1="78" x2="363" y2="214" stroke="#E0F2FE" strokeOpacity="0.6" strokeWidth="2" />

        {/* Sky reflection sheen across main facade */}
        <polygon points="198,78 308,78 242,274 198,274" fill="url(#glassSheen)" />

        {/* Warm ground-floor lobby & entrance */}
        <rect x="208" y="220" width="204" height="68" fill="#1E3A8A" opacity="0.88" />
        <rect x="220" y="228" width="180" height="60" fill="url(#warmLobby)" />
        {/* Double glass entrance doors */}
        <rect x="284" y="242" width="25" height="46" fill="#1E40AF" opacity="0.52" stroke="#FFFFFF" strokeWidth="1.2" />
        <rect x="311" y="242" width="25" height="46" fill="#1E40AF" opacity="0.52" stroke="#FFFFFF" strokeWidth="1.2" />
        <line x1="304" y1="262" x2="304" y2="270" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="316" y1="262" x2="316" y2="270" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />

        {/* Entrance canopy + subtle EnquiryFlow facade sign */}
        <rect x="242" y="216" width="136" height="20" rx="3" fill="#1E3A8A" />
        <rect x="234" y="232" width="152" height="6" rx="2" fill="#FFFFFF" />
        <text
          x="310"
          y="229"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="0.8"
          fontFamily="Inter, system-ui, sans-serif"
        >
          ENQUIRYFLOW
        </text>

        {/* Entrance steps */}
        <rect x="268" y="286" width="84" height="4" rx="1" fill="#E2E8F0" />
        <rect x="258" y="290" width="104" height="4" rx="1" fill="#CBD5E1" />

        {/* Subtle side architectural columns */}
        <rect x="202" y="214" width="10" height="76" fill="#F8FAFC" />
        <rect x="408" y="214" width="10" height="76" fill="#F8FAFC" />
      </g>

      {/* Minimal landscaped greenery at entrance base */}
      <g>
        <ellipse cx="152" cy="292" rx="34" ry="11" fill="url(#shrubGrad)" />
        <ellipse cx="176" cy="293" rx="22" ry="8" fill="#4ADE80" opacity="0.58" />
        <ellipse cx="478" cy="292" rx="32" ry="10" fill="url(#shrubGrad)" />
        <ellipse cx="508" cy="293" rx="24" ry="8" fill="#4ADE80" opacity="0.52" />
      </g>

      {/* Smooth layered white cloud foreground edge */}
      <g>
        <ellipse cx="86" cy="316" rx="112" ry="34" fill="url(#cloudSoft)" />
        <ellipse cx="212" cy="328" rx="128" ry="28" fill="#FFFFFF" opacity="0.84" />
        <ellipse cx="520" cy="324" rx="140" ry="30" fill="#FFFFFF" opacity="0.86" />
        <ellipse cx="628" cy="312" rx="96" ry="32" fill="url(#cloudSoft)" />
      </g>
    </svg>
  );
}
