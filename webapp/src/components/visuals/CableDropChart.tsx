import React from 'react';

export interface CableDropChartProps {
  dropPct: number;
  targetPct: number;
  maxCodePct?: number;
  candidates?: { section: number; dropPct: number; active?: boolean }[];
  labels?: {
    title?: string;
    target?: string;
    codeLimit?: string;
  };
}

/**
 * 电缆压降对比柱状图：展示相邻标准线径的压降 % 对比目标限值（targetPct）与规范上限（maxCodePct）。
 */
export default function CableDropChart({
  dropPct,
  targetPct,
  maxCodePct = 5,
  candidates,
  labels,
}: CableDropChartProps) {
  if (!Number.isFinite(dropPct) || dropPct < 0) return null;

  const bars =
    candidates && candidates.length > 0
      ? candidates.slice(0, 6)
      : [{ section: 0, dropPct, active: true }];

  const padL = 38;
  const padR = 16;
  const padT = 32;
  const padB = 26;
  const width = 420;
  const height = 156;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxY = Math.max(maxCodePct * 1.25, targetPct * 1.4, ...bars.map((b) => b.dropPct * 1.18), 2);
  const toY = (v: number) => padT + plotH - (Math.min(maxY, Math.max(0, v)) / maxY) * plotH;

  const colW = plotW / bars.length;
  const barW = Math.min(34, colW * 0.56);

  return (
    <svg className="calc-diagram" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="cable voltage drop comparison">
      <rect x="0" y="0" width={width} height={height} rx="10" fill="var(--pv-panel)" stroke="var(--pv-border)" strokeWidth="1" />

      <text x={padL} y={17} fontSize="10.5" fontWeight="700" fill="var(--pv-text-muted)">
        {labels?.title ?? 'ΔU%'}
      </text>

      {/* 顶部图例（避免限值文字落在柱状图上方产生遮挡） */}
      <g fontSize="9.5" fontFamily="var(--pv-font-mono)" textAnchor="end">
        {Number.isFinite(targetPct) && targetPct > 0 ? (
          <text x={Number.isFinite(maxCodePct) && maxCodePct > 0 ? width - padR - 76 : width - padR} y={17} fill="var(--pv-green-text)" fontWeight="600">
            ┄ {labels?.target ?? 'Target'} {targetPct}%
          </text>
        ) : null}
        {Number.isFinite(maxCodePct) && maxCodePct > 0 ? (
          <text x={width - padR} y={17} fill="var(--pv-red-text)" fontWeight="600">
            ┄ {labels?.codeLimit ?? 'Limit'} {maxCodePct}%
          </text>
        ) : null}
      </g>

      {/* 目标限值线 */}
      {Number.isFinite(targetPct) && targetPct > 0 ? (
        <line
          x1={padL}
          y1={toY(targetPct)}
          x2={width - padR}
          y2={toY(targetPct)}
          stroke="var(--pv-green-text)"
          strokeDasharray="4 3"
          strokeWidth="1.25"
          opacity="0.75"
        />
      ) : null}

      {/* 规范红线 */}
      {Number.isFinite(maxCodePct) && maxCodePct > 0 ? (
        <line
          x1={padL}
          y1={toY(maxCodePct)}
          x2={width - padR}
          y2={toY(maxCodePct)}
          stroke="var(--pv-red-text)"
          strokeDasharray="3 3"
          strokeWidth="1.15"
          opacity="0.7"
        />
      ) : null}

      {/* 柱状与数值标注（带背景描边 halo，虚线绝不穿字） */}
      {bars.map((b, idx) => {
        const cx = padL + colW * (idx + 0.5);
        const y = toY(b.dropPct);
        const h = Math.max(2, padT + plotH - y);
        const toneColor =
          b.dropPct <= targetPct
            ? 'var(--pv-green-text)'
            : b.dropPct <= maxCodePct
            ? 'var(--pv-solar)'
            : 'var(--pv-red-text)';
        const fill = b.active ? toneColor : 'var(--pv-border-strong)';
        return (
          <g key={`${b.section}-${idx}`}>
            <rect x={cx - barW / 2} y={y} width={barW} height={h} rx="4" fill={fill} opacity={b.active ? 0.92 : 0.45} />
            <text
              x={cx}
              y={Math.max(padT + 10, y - 5)}
              fontSize="9.5"
              fontFamily="var(--pv-font-mono)"
              textAnchor="middle"
              fontWeight={b.active ? 700 : 600}
              fill={b.active ? toneColor : 'var(--pv-text-muted)'}
              paintOrder="stroke"
              stroke="var(--pv-panel)"
              strokeWidth="4"
              strokeLinejoin="round"
            >
              {b.dropPct.toFixed(2)}%
            </text>
            <text
              x={cx}
              y={height - 9}
              fontSize="9.5"
              fontFamily="var(--pv-font-mono)"
              textAnchor="middle"
              fontWeight={b.active ? 700 : 500}
              fill={b.active ? 'var(--pv-text)' : 'var(--pv-text-muted)'}
            >
              {b.section > 0 ? `${b.section}mm²` : 'Current'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
