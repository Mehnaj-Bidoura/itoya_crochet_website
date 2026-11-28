import React from 'react';

interface ArtworkProps {
  artworkKey: string;
  imageUrl?: string | null;
  alt: string;
  className?: string;
}

export function AlpanaFlourish({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 28"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M8 14 C36 14, 52 14, 72 14 M108 14 C128 14, 144 14, 172 14"
        stroke="#DCC1B8"
        strokeWidth="1.2"
        strokeDasharray="4 4"
        strokeLinecap="round"
      />
      <path
        d="M90 4 C94 10, 94 18, 90 24 C86 18, 86 10, 90 4 Z"
        fill="#F2CEDB"
        stroke="#604C45"
        strokeWidth="1.1"
      />
      <path
        d="M80 14 C86 10, 94 10, 100 14 C94 18, 86 18, 80 14 Z"
        fill="#C6E2CE"
        stroke="#604C45"
        strokeWidth="1.1"
      />
      <circle cx="90" cy="14" r="2.2" fill="#604C45" />
    </svg>
  );
}

export function JamdaniBorder({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 18"
      preserveAspectRatio="none"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {Array.from({ length: 18 }).map((_, i) => {
        const x = i * 20 + 10;
        return (
          <g key={i}>
            <path
              d={`M${x} 2 L${x + 7} 9 L${x} 16 L${x - 7} 9 Z`}
              stroke="#D6A1B1"
              strokeWidth="1"
              fill={i % 2 === 0 ? '#F6DFE8' : 'none'}
            />
            <circle cx={x} cy="9" r="1.3" fill="#70886F" />
          </g>
        );
      })}
    </svg>
  );
}

export function CrochetArtwork({
  artworkKey,
  imageUrl,
  alt,
  className = 'w-full h-full',
}: ArtworkProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        referrerPolicy="no-referrer"
        className={`${className} object-cover`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative overflow-hidden bg-gradient-to-br from-[#FFF9F0] via-[#F6DFE8]/55 to-[#EDE3D5]/80 flex items-center justify-center ${className}`}
    >
      {/* Subtle Jamdani corner diamonds */}
      <svg
        viewBox="0 0 320 260"
        className="w-full h-full"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern
            id={`kantha-${artworkKey}`}
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="12" cy="12" r="0.8" fill="#DCC1B8" opacity="0.55" />
          </pattern>
        </defs>
        <rect width="320" height="260" fill={`url(#kantha-${artworkKey})`} />
        <rect
          x="14"
          y="14"
          width="292"
          height="232"
          rx="16"
          stroke="#DCC1B8"
          strokeWidth="1"
          strokeDasharray="5 5"
        />

        {artworkKey === 'tulip-bouquet' && (
          <g>
            {/* Kraft & Muslin Wrap */}
            <path
              d="M115 148 L205 148 L175 232 L145 232 Z"
              fill="#EDE3D5"
              stroke="#604C45"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d="M126 148 L194 148 L172 222 L148 222 Z"
              fill="#FFF9F0"
              stroke="#DCC1B8"
              strokeWidth="1.2"
            />
            {/* Ribbon */}
            <path
              d="M142 186 Q160 194 178 186"
              stroke="#D6A1B1"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M160 190 C148 180 138 192 152 197 M160 190 C172 180 182 192 168 197"
              stroke="#604C45"
              strokeWidth="1.4"
              fill="#F2CEDB"
            />
            {/* Stems & Sage Leaves */}
            <path d="M160 150 L160 88" stroke="#70886F" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M150 150 L125 96" stroke="#70886F" strokeWidth="3" strokeLinecap="round" />
            <path d="M170 150 L196 96" stroke="#70886F" strokeWidth="3" strokeLinecap="round" />
            <path
              d="M148 148 C118 134 114 108 138 124 Z"
              fill="#A3B99C"
              stroke="#604C45"
              strokeWidth="1.3"
            />
            <path
              d="M172 148 C202 134 206 108 182 124 Z"
              fill="#C6E2CE"
              stroke="#604C45"
              strokeWidth="1.3"
            />
            {/* Crochet Tulips */}
            {[
              { cx: 124, cy: 86, fill: '#F2CEDB' },
              { cx: 196, cy: 86, fill: '#F6DFE8' },
              { cx: 160, cy: 70, fill: '#D6A1B1' },
            ].map((t, idx) => (
              <g key={idx}>
                <path
                  d={`M${t.cx - 16} ${t.cy - 6} C${t.cx - 18} ${t.cy + 16}, ${t.cx + 18} ${t.cy + 16}, ${t.cx + 16} ${t.cy - 6} C${t.cx + 8} ${t.cy - 18}, ${t.cx + 4} ${t.cy - 8}, ${t.cx} ${t.cy - 18} C${t.cx - 4} ${t.cy - 8}, ${t.cx - 8} ${t.cy - 18}, ${t.cx - 16} ${t.cy - 6} Z`}
                  fill={t.fill}
                  stroke="#604C45"
                  strokeWidth="1.5"
                  strokeLinejoin="round"
                />
                <path
                  d={`M${t.cx - 5} ${t.cy} Q${t.cx} ${t.cy + 6} ${t.cx + 5} ${t.cy}`}
                  stroke="#604C45"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              </g>
            ))}
          </g>
        )}

        {artworkKey === 'jamdani-pouch' && (
          <g>
            {/* Brass Clasp */}
            <path
              d="M112 96 C112 68 208 68 208 96"
              stroke="#B69463"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="154" cy="70" r="5" fill="#D5B582" stroke="#604C45" strokeWidth="1.3" />
            <circle cx="166" cy="70" r="5" fill="#D5B582" stroke="#604C45" strokeWidth="1.3" />
            {/* Pouch Body */}
            <path
              d="M108 96 L212 96 C228 148 220 206 160 206 C100 206 92 148 108 96 Z"
              fill="#EDE3D5"
              stroke="#604C45"
              strokeWidth="1.6"
            />
            {/* Jamdani Diamond Lattice */}
            {[126, 160, 194].map((x) =>
              [124, 158].map((y) => (
                <path
                  key={`${x}-${y}`}
                  d={`M${x} ${y - 12} L${x + 12} ${y} L${x} ${y + 12} L${x - 12} ${y} Z`}
                  fill="#F2CEDB"
                  stroke="#604C45"
                  strokeWidth="1.2"
                />
              )),
            )}
            <path
              d="M112 186 Q160 198 208 186"
              stroke="#70886F"
              strokeWidth="1.4"
              strokeDasharray="4 3"
            />
          </g>
        )}

        {artworkKey === 'clover-bunny' && (
          <g>
            {/* Ears */}
            <ellipse
              cx="138"
              cy="68"
              rx="13"
              ry="34"
              transform="rotate(-10 138 68)"
              fill="#EDE3D5"
              stroke="#604C45"
              strokeWidth="1.5"
            />
            <ellipse
              cx="138"
              cy="69"
              rx="6"
              ry="22"
              transform="rotate(-10 138 69)"
              fill="#F6DFE8"
            />
            <ellipse
              cx="182"
              cy="68"
              rx="13"
              ry="34"
              transform="rotate(10 182 68)"
              fill="#EDE3D5"
              stroke="#604C45"
              strokeWidth="1.5"
            />
            <ellipse
              cx="182"
              cy="69"
              rx="6"
              ry="22"
              transform="rotate(10 182 69)"
              fill="#F6DFE8"
            />
            {/* Body & Sage Pinafore */}
            <ellipse
              cx="160"
              cy="176"
              rx="42"
              ry="46"
              fill="#C6E2CE"
              stroke="#604C45"
              strokeWidth="1.5"
            />
            <path
              d="M132 192 Q160 202 188 192"
              stroke="#604C45"
              strokeWidth="1.1"
              strokeDasharray="3 3"
            />
            {/* Head */}
            <circle
              cx="160"
              cy="118"
              r="34"
              fill="#FFF9F0"
              stroke="#604C45"
              strokeWidth="1.5"
            />
            {/* Eyes, Blush & Nose */}
            <circle cx="147" cy="116" r="3" fill="#604C45" />
            <circle cx="173" cy="116" r="3" fill="#604C45" />
            <ellipse cx="140" cy="124" rx="5.5" ry="3.5" fill="#F2CEDB" />
            <ellipse cx="180" cy="124" rx="5.5" ry="3.5" fill="#F2CEDB" />
            <path d="M156 123 Q160 128 164 123" stroke="#604C45" strokeWidth="1.4" strokeLinecap="round" />
            {/* Tiny Clover */}
            <circle cx="184" cy="96" r="4" fill="#70886F" />
            <circle cx="191" cy="98" r="4" fill="#A3B99C" />
          </g>
        )}

        {artworkKey === 'lily-charm' && (
          <g>
            {/* Brass Clasp & Stem */}
            <circle cx="160" cy="52" r="11" stroke="#B69463" strokeWidth="3" />
            <path
              d="M160 63 C160 88, 128 100, 128 134 C128 166, 174 176, 188 148"
              stroke="#70886F"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M158 92 C192 84, 206 108, 172 114 Z"
              fill="#A3B99C"
              stroke="#604C45"
              strokeWidth="1.4"
            />
            {/* Three Bell Blossoms */}
            {[
              { x: 128, y: 146 },
              { x: 158, y: 174 },
              { x: 188, y: 162 },
            ].map((b, i) => (
              <g key={i}>
                <path
                  d={`M${b.x - 13} ${b.y + 12} C${b.x - 12} ${b.y - 10}, ${b.x + 12} ${b.y - 10}, ${b.x + 13} ${b.y + 12} Q${b.x} ${b.y + 18} ${b.x - 13} ${b.y + 12} Z`}
                  fill="#FFF9F0"
                  stroke="#604C45"
                  strokeWidth="1.5"
                />
                <circle cx={b.x} cy={b.y + 14} r="3" fill="#F2CEDB" />
              </g>
            ))}
          </g>
        )}

        {artworkKey === 'peony-bouquet' && (
          <g>
            <path
              d="M118 152 L202 152 L176 226 L144 226 Z"
              fill="#F6DFE8"
              stroke="#604C45"
              strokeWidth="1.5"
            />
            <path d="M160 152 L160 95" stroke="#70886F" strokeWidth="3" />
            {[
              { cx: 136, cy: 108, r: 24, fill: '#F2CEDB' },
              { cx: 184, cy: 108, r: 24, fill: '#F6DFE8' },
              { cx: 160, cy: 86, r: 28, fill: '#D6A1B1' },
            ].map((p, i) => (
              <g key={i}>
                <circle cx={p.cx} cy={p.cy} r={p.r} fill={p.fill} stroke="#604C45" strokeWidth="1.5" />
                <circle cx={p.cx} cy={p.cy} r={p.r * 0.58} fill="#FFF9F0" fillOpacity="0.45" stroke="#604C45" strokeWidth="1.1" strokeDasharray="3 3" />
                <circle cx={p.cx} cy={p.cy} r={5} fill="#EDE3D5" stroke="#604C45" strokeWidth="1.1" />
              </g>
            ))}
          </g>
        )}

        {artworkKey === 'frog-charm' && (
          <g>
            <circle cx="160" cy="64" r="12" stroke="#9E9E9E" strokeWidth="2.5" />
            <line x1="160" y1="76" x2="160" y2="96" stroke="#604C45" strokeWidth="2" />
            <ellipse cx="160" cy="148" rx="46" ry="38" fill="#F2CEDB" stroke="#604C45" strokeWidth="1.6" />
            <circle cx="136" cy="116" r="14" fill="#F2CEDB" stroke="#604C45" strokeWidth="1.5" />
            <circle cx="184" cy="116" r="14" fill="#F2CEDB" stroke="#604C45" strokeWidth="1.5" />
            <circle cx="136" cy="116" r="5" fill="#604C45" />
            <circle cx="184" cy="116" r="5" fill="#604C45" />
            <ellipse cx="160" cy="158" rx="28" ry="18" fill="#FFF9F0" />
            <path d="M148 138 Q160 146 172 138" stroke="#604C45" strokeWidth="1.6" strokeLinecap="round" />
            {/* Berry Cap */}
            <path d="M148 106 Q160 88 172 106 Z" fill="#C6E2CE" stroke="#604C45" strokeWidth="1.3" />
          </g>
        )}

        {artworkKey === 'daisy-cardigan' && (
          <g>
            {/* Cropped Cardigan Silhouette */}
            <path
              d="M95 82 L134 70 L160 98 L186 70 L225 82 L242 162 L212 168 L204 126 L204 198 L116 198 L116 126 L108 168 L78 162 Z"
              fill="#FFF9F0"
              stroke="#604C45"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            {/* Granny Square Grid */}
            <rect x="122" y="108" width="32" height="32" rx="4" fill="#C6E2CE" stroke="#604C45" strokeWidth="1" />
            <rect x="166" y="108" width="32" height="32" rx="4" fill="#C6E2CE" stroke="#604C45" strokeWidth="1" />
            <rect x="122" y="150" width="32" height="32" rx="4" fill="#F6DFE8" stroke="#604C45" strokeWidth="1" />
            <rect x="166" y="150" width="32" height="32" rx="4" fill="#F6DFE8" stroke="#604C45" strokeWidth="1" />
            {[
              [138, 124],
              [182, 124],
              [138, 166],
              [182, 166],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="7" fill="#FFF9F0" stroke="#604C45" strokeWidth="1" />
                <circle cx={cx} cy={cy} r="3" fill="#D6A1B1" />
              </g>
            ))}
          </g>
        )}

        {artworkKey === 'alpana-coaster' && (
          <g>
            <circle cx="144" cy="142" r="46" fill="#EDE3D5" stroke="#604C45" strokeWidth="1.5" />
            <circle cx="144" cy="142" r="34" fill="#FFF9F0" stroke="#D6A1B1" strokeWidth="1.5" strokeDasharray="4 3" />
            <circle cx="180" cy="118" r="46" fill="#F6DFE8" stroke="#604C45" strokeWidth="1.5" />
            <circle cx="180" cy="118" r="30" fill="#FFF9F0" stroke="#70886F" strokeWidth="1.4" />
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = (i * Math.PI) / 4;
              const px = 180 + Math.cos(angle) * 18;
              const py = 118 + Math.sin(angle) * 18;
              return <circle key={i} cx={px} cy={py} r="4" fill="#D6A1B1" />;
            })}
            <circle cx="180" cy="118" r="7" fill="#C6E2CE" stroke="#604C45" strokeWidth="1.2" />
          </g>
        )}

        {artworkKey === 'hero-garden' && (
          <g>
            {/* Sun-dappled arch frame */}
            <path
              d="M52 232 L52 120 C52 58, 268 58, 268 120 L268 232 Z"
              fill="#FFF9F0"
              stroke="#DCC1B8"
              strokeWidth="1.5"
            />
            {/* Sun halo */}
            <circle cx="160" cy="118" r="54" fill="#F6DFE8" opacity="0.65" />
            {/* Ribbon-tied Tulip & Bunny Keepsake Scene */}
            <path d="M126 168 L194 168 L178 224 L142 224 Z" fill="#EDE3D5" stroke="#604C45" strokeWidth="1.5" />
            <path d="M160 168 L160 104" stroke="#70886F" strokeWidth="3" />
            <path d="M148 168 L128 116" stroke="#70886F" strokeWidth="2.8" />
            <path d="M172 168 L192 116" stroke="#70886F" strokeWidth="2.8" />
            <ellipse cx="144" cy="156" rx="16" ry="8" transform="rotate(-25 144 156)" fill="#C6E2CE" stroke="#604C45" strokeWidth="1.2" />
            <ellipse cx="176" cy="156" rx="16" ry="8" transform="rotate(25 176 156)" fill="#A3B99C" stroke="#604C45" strokeWidth="1.2" />
            <circle cx="160" cy="96" r="18" fill="#D6A1B1" stroke="#604C45" strokeWidth="1.5" />
            <circle cx="128" cy="110" r="14" fill="#F2CEDB" stroke="#604C45" strokeWidth="1.5" />
            <circle cx="192" cy="110" r="14" fill="#F6DFE8" stroke="#604C45" strokeWidth="1.5" />
            <path d="M142 192 Q160 202 178 192" stroke="#D6A1B1" strokeWidth="4" strokeLinecap="round" />
          </g>
        )}
      </svg>
    </div>
  );
}
