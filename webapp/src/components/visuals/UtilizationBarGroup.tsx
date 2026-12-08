import React from 'react';

export interface UtilizationBarItem {
  label: string;
  ratioPct: number;
  detail?: string;
  limitPct?: number;
}

export interface UtilizationBarGroupProps {
  title?: string;
  items: UtilizationBarItem[];
}

/**
 * 多维校核利用率水平条形图（纯 SVG）：适用于结构 3 轴校核、断路器/变压器负载率、接地阻值达标率等场景。
 */
export default function UtilizationBarGroup({ title, items }: UtilizationBarGroupProps) {
  if (!items || items.length === 0) return null;

  const rowH = 38;
  const topPad = title ? 28 : 12;
  const height = topPad + items.length * rowH + 8;
  const width = 420;
  const barX = 16;
  const barW = 388;

  return (
    <svg className="calc-diagram" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title ?? 'utilization gauges'}>
      <rect x="0" y="0" width={width} height={height} rx="10" fill="var(--pv-panel)" stroke="var(--pv-border)" strokeWidth="1" />

      {title ? (
        <text x={barX} y={19} fontSize="10.5" fontWeight="700" fill="var(--pv-text-muted)">
          {title}
        </text>
      ) : null}

      {items.map((item, idx) => {
        const y0 = topPad + idx * rowH;
        const limit = item.limitPct && item.limitPct > 0 ? item.limitPct : 100;
        const safeRatio = Number.isFinite(item.ratioPct) ? Math.max(0, item.ratioPct) : 0;
        const pctOfLimit = (safeRatio / limit) * 100;
        const fillW = Math.min(barW, (Math.min(125, pctOfLimit) / 125) * barW);
        const limitX = barX + (100 / 125) * barW;

        const color =
          pctOfLimit > 100
            ? 'var(--pv-red-text)'
            : pctOfLimit >= 85
            ? 'var(--pv-amber-text)'
            : 'var(--pv-green-text)';

        return (
          <g key={`${item.label}-${idx}`}>
            <text x={barX} y={y0 + 12} fontSize="10.5" fontWeight="600" fill="var(--pv-text)">
              {item.label}
            </text>
            <text x={barX + barW} y={y0 + 12} fontSize="10.5" fontFamily="var(--pv-font-mono)" fontWeight="700" textAnchor="end" fill={color}>
              {item.detail ?? `${safeRatio.toFixed(1)}%`}
            </text>
            <rect x={barX} y={y0 + 18} width={barW} height={9} rx="4.5" fill="var(--pv-surface-alt)" stroke="var(--pv-border)" strokeWidth="0.8" />
            <rect x={barX} y={y0 + 18} width={Math.max(2, fillW)} height={9} rx="4.5" fill={color} opacity="0.88" />
            <line x1={limitX} y1={y0 + 15} x2={limitX} y2={y0 + 30} stroke="var(--pv-text-muted)" strokeWidth="1.2" strokeDasharray="2 2" />
          </g>
        );
      })}
    </svg>
  );
}
