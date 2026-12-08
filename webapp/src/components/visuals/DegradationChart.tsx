import React from 'react';

export interface DegradationChartProps {
  points: { year: number; power: number; ratio: number }[];
  p0: number;
  labels?: {
    title?: string;
    yearUnit?: string;
    retention?: string;
  };
}

/**
 * 组件质保期功率保持率衰减曲线（纯 SVG 面积折线图）。
 */
export default function DegradationChart({ points, p0, labels }: DegradationChartProps) {
  if (!points || points.length < 2 || !Number.isFinite(p0) || p0 <= 0) {
    return null;
  }

  const valid = points.filter((p) => Number.isFinite(p.year) && Number.isFinite(p.ratio));
  if (valid.length < 2) return null;

  const padL = 44;
  const padR = 20;
  const padT = 26;
  const padB = 30;
  const width = 420;
  const height = 166;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxYear = Math.max(...valid.map((p) => p.year), 1);
  const minRatioRaw = Math.min(...valid.map((p) => p.ratio));
  const minY = Math.max(0, Math.floor((minRatioRaw - 4) / 5) * 5);
  const maxY = 100;
  const ySpan = Math.max(5, maxY - minY);

  const toX = (year: number) => padL + (year / maxYear) * plotW;
  const toY = (ratio: number) => padT + ((maxY - Math.max(minY, Math.min(maxY, ratio))) / ySpan) * plotH;

  const fullPoints = valid[0].year === 0 ? valid : [{ year: 0, power: p0, ratio: 100 }, ...valid];
  const polylinePts = fullPoints.map((p) => `${toX(p.year).toFixed(1)},${toY(p.ratio).toFixed(1)}`).join(' ');
  const areaPath =
    `M ${toX(fullPoints[0].year).toFixed(1)},${(padT + plotH).toFixed(1)} ` +
    fullPoints.map((p) => `L ${toX(p.year).toFixed(1)},${toY(p.ratio).toFixed(1)}`).join(' ') +
    ` L ${toX(fullPoints[fullPoints.length - 1].year).toFixed(1)},${(padT + plotH).toFixed(1)} Z`;

  const yTicks = [maxY, Math.round((maxY + minY) / 2), minY];
  const last = fullPoints[fullPoints.length - 1];

  return (
    <svg className="calc-diagram" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="degradation curve">
      <defs>
        <linearGradient id="degAreaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--pv-primary)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--pv-primary)" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width={width} height={height} rx="10" fill="var(--pv-panel)" stroke="var(--pv-border)" strokeWidth="1" />

      {labels?.title ? (
        <text x={padL} y={16} fontSize="10.5" fontWeight="700" fill="var(--pv-text-muted)">
          {labels.title}
        </text>
      ) : null}

      {/* Y轴网格线 */}
      {yTicks.map((tick) => {
        const y = toY(tick);
        return (
          <g key={tick}>
            <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="var(--pv-border)" strokeDasharray="3 3" strokeWidth="1" />
            <text x={padL - 6} y={y + 3.5} fontSize="9.5" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-text-muted)">
              {tick}%
            </text>
          </g>
        );
      })}

      {/* 面积与曲线 */}
      <path d={areaPath} fill="url(#degAreaGrad)" />
      <polyline points={polylinePts} fill="none" stroke="var(--pv-primary)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />

      {/* 关键节点 */}
      {fullPoints
        .filter((_, idx) => idx === 0 || idx === fullPoints.length - 1 || fullPoints.length <= 10 || idx % 5 === 0)
        .map((p) => (
          <circle
            key={p.year}
            cx={toX(p.year)}
            cy={toY(p.ratio)}
            r="3"
            fill="var(--pv-panel)"
            stroke="var(--pv-primary)"
            strokeWidth="2"
          />
        ))}

      {/* X轴首尾标签 */}
      <text x={padL} y={height - 10} fontSize="9.5" fontFamily="var(--pv-font-mono)" fill="var(--pv-text-muted)">
        0{labels?.yearUnit ?? 'y'}
      </text>
      <text x={toX(last.year)} y={height - 10} fontSize="9.5" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-text-muted)">
        {last.year}{labels?.yearUnit ?? 'y'} ({last.ratio.toFixed(1)}%)
      </text>
    </svg>
  );
}
