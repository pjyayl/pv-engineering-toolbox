import React from 'react';

export interface ConduitCrossSectionDiagramProps {
  mode: 'round' | 'trunking';
  fillRatioPct: number;
  allowedFillPct: number;
  diameterMm?: number;
  widthMm?: number;
  heightMm?: number;
  wires: { size: number; count: number }[];
  labels?: {
    fillLabel?: string;
    limitLabel?: string;
  };
}

/**
 * 线管 / 矩形线槽截面填充示意图：可视化展示线缆占用率及与允许上限的关系。
 */
export default function ConduitCrossSectionDiagram({
  mode,
  fillRatioPct,
  allowedFillPct,
  diameterMm = 25,
  widthMm = 100,
  heightMm = 50,
  wires,
  labels,
}: ConduitCrossSectionDiagramProps) {
  const safeFill = Number.isFinite(fillRatioPct) ? Math.max(0, fillRatioPct) : 0;
  const safeLimit = Number.isFinite(allowedFillPct) && allowedFillPct > 0 ? allowedFillPct : 30;
  const ok = safeFill <= safeLimit;
  const statusColor = ok ? 'var(--pv-green-text)' : 'var(--pv-red-text)';

  // Flatten up to 24 representative circles for visual clarity
  const circles: number[] = [];
  for (const w of wires) {
    if (!Number.isFinite(w.size) || !Number.isFinite(w.count) || w.size <= 0 || w.count <= 0) continue;
    const n = Math.min(24 - circles.length, Math.round(w.count));
    for (let i = 0; i < n; i++) circles.push(w.size);
    if (circles.length >= 24) break;
  }

  return (
    <svg className="calc-diagram" viewBox="0 0 360 156" role="img" aria-label="conduit cross section diagram">
      <rect x="0" y="0" width="360" height="156" rx="10" fill="var(--pv-panel)" stroke="var(--pv-border)" strokeWidth="1" />

      {mode === 'round' ? (
        <g>
          {/* 管壁与内腔 */}
          <circle cx="96" cy="78" r="54" fill="var(--pv-surface-alt)" stroke="var(--pv-border-strong)" strokeWidth="5" />
          <circle cx="96" cy="78" r="48" fill="var(--pv-panel)" stroke="var(--pv-border)" strokeWidth="1" />
          {/* 示意线芯圆点 */}
          {circles.map((_, idx) => {
            const total = circles.length;
            const ring = idx === 0 && total > 6 ? 0 : idx < 7 ? 1 : 2;
            const angle = total === 1 ? 0 : (idx / Math.max(1, Math.min(total, 12))) * Math.PI * 2;
            const rOffset = ring === 0 ? 0 : ring === 1 ? 18 : 32;
            const cx = 96 + rOffset * Math.cos(angle);
            const cy = 78 + rOffset * Math.sin(angle);
            const dotR = total > 12 ? 5.5 : total > 5 ? 7.5 : 10;
            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r={dotR}
                fill="var(--pv-primary-tint)"
                stroke="var(--pv-primary)"
                strokeWidth="1.5"
              />
            );
          })}
          <text x="96" y="146" fontSize="10" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-text-muted)">
            φ {Number.isFinite(diameterMm) ? diameterMm : '—'} mm
          </text>
        </g>
      ) : (
        <g>
          <rect x="36" y="34" width="120" height="82" rx="6" fill="var(--pv-surface-alt)" stroke="var(--pv-border-strong)" strokeWidth="3.5" />
          <rect x="40" y="38" width="112" height="74" rx="4" fill="var(--pv-panel)" />
          {circles.map((_, idx) => {
            const cols = 6;
            const col = idx % cols;
            const row = Math.floor(idx / cols);
            const cx = 52 + col * 17.5;
            const cy = 98 - row * 16;
            return (
              <circle
                key={idx}
                cx={cx}
                cy={cy}
                r="6.2"
                fill="var(--pv-primary-tint)"
                stroke="var(--pv-primary)"
                strokeWidth="1.4"
              />
            );
          })}
          <text x="96" y="136" fontSize="10" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-text-muted)">
            {Math.round(widthMm)} × {Number.isFinite(heightMm) ? heightMm.toFixed(0) : '—'} mm
          </text>
        </g>
      )}

      {/* 右侧填充率仪表条 */}
      <g>
        <text x="184" y="48" fontSize="11" fontWeight="700" fill="var(--pv-text)">
          {labels?.fillLabel ?? 'Fill Ratio'}
        </text>
        <text x="336" y="48" fontSize="14" fontFamily="var(--pv-font-mono)" fontWeight="700" textAnchor="end" fill={statusColor}>
          {safeFill.toFixed(1)}%
        </text>

        <rect x="184" y="62" width="152" height="12" rx="6" fill="var(--pv-surface-alt)" stroke="var(--pv-border)" strokeWidth="1" />
        <rect
          x="184"
          y="62"
          width={Math.min(152, (safeFill / 100) * 152)}
          height="12"
          rx="6"
          fill={statusColor}
          opacity="0.88"
        />
        {/* 允许上限标记线 */}
        <line
          x1={184 + Math.min(152, (safeLimit / 100) * 152)}
          y1="56"
          x2={184 + Math.min(152, (safeLimit / 100) * 152)}
          y2="80"
          stroke="var(--pv-text)"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
        <text x="184" y="96" fontSize="10" fontFamily="var(--pv-font-mono)" fill="var(--pv-text-muted)">
          {labels?.limitLabel ?? 'Limit'}: {safeLimit.toFixed(0)}%
        </text>
      </g>
    </svg>
  );
}
