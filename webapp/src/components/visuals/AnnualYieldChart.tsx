import React from 'react';

export interface AnnualYieldChartProps {
  years: number;
  year1Kwh: number;
  firstYearDegPct: number;
  annualDegPct: number;
  labels?: {
    title?: string;
    yearPrefix?: string;
    unit?: string;
  };
}

/**
 * 运行期逐年发电量柱状图（MWh）：
 * 传入首年理论基准发电量 year1Kwh（E0 = P·H·PR），对第 y 年（y = 1..N）按
 * E_y = E0 × (1 - d1/100) × (1 - da/100)^(y - 1) 绘制逐年柱状图，使柱状总和与全寿命期累计发电量严格一致。
 */
export default function AnnualYieldChart({
  years,
  year1Kwh,
  firstYearDegPct,
  annualDegPct,
  labels,
}: AnnualYieldChartProps) {
  if (!Number.isFinite(years) || years < 1 || !Number.isFinite(year1Kwh) || year1Kwh <= 0) {
    return null;
  }

  const count = Math.min(40, Math.max(1, Math.round(years)));
  const d1 = Number.isFinite(firstYearDegPct) ? firstYearDegPct / 100 : 0.02;
  const da = Number.isFinite(annualDegPct) ? annualDegPct / 100 : 0.0045;

  const series: { year: number; mwh: number }[] = [];
  for (let y = 1; y <= count; y++) {
    const kwh = year1Kwh * (1 - d1) * Math.pow(1 - da, y - 1);
    series.push({ year: y, mwh: Math.max(0, kwh / 1000) });
  }

  const padL = 46;
  const padR = 16;
  const padT = 26;
  const padB = 26;
  const width = 420;
  const height = 158;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxMwh = Math.max(...series.map((s) => s.mwh), 1);
  const stepW = plotW / series.length;
  const barW = Math.max(3, stepW * 0.68);
  const last = series[series.length - 1];

  return (
    <svg className="calc-diagram" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="annual energy yield chart">
      <rect x="0" y="0" width={width} height={height} rx="10" fill="var(--pv-panel)" stroke="var(--pv-border)" strokeWidth="1" />

      <text x={padL} y={16} fontSize="10.5" fontWeight="700" fill="var(--pv-text-muted)">
        {labels?.title ?? 'Annual Yield'}
      </text>
      <text x={width - padR} y={16} fontSize="10" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-primary-dark)">
        Y1: {series[0].mwh.toFixed(1)} → Y{last.year}: {last.mwh.toFixed(1)} {labels?.unit ?? 'MWh'}
      </text>

      {/* 参考线 */}
      <line x1={padL} y1={padT} x2={width - padR} y2={padT} stroke="var(--pv-border)" strokeDasharray="3 3" strokeWidth="1" />
      <line x1={padL} y1={padT + plotH / 2} x2={width - padR} y2={padT + plotH / 2} stroke="var(--pv-border)" strokeDasharray="3 3" strokeWidth="1" />
      <text x={padL - 5} y={padT + 4} fontSize="9" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-text-muted)">
        {maxMwh.toFixed(0)}
      </text>
      <text x={padL - 5} y={padT + plotH / 2 + 4} fontSize="9" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-text-muted)">
        {(maxMwh / 2).toFixed(0)}
      </text>

      {series.map((s, idx) => {
        const barH = Math.max(2, (s.mwh / maxMwh) * plotH);
        const x = padL + idx * stepW + (stepW - barW) / 2;
        const y = padT + plotH - barH;
        const isEndpoint = idx === 0 || idx === series.length - 1;
        return (
          <rect
            key={s.year}
            x={x}
            y={y}
            width={barW}
            height={barH}
            rx="2"
            fill={isEndpoint ? 'var(--pv-primary)' : 'var(--pv-teal)'}
            opacity={isEndpoint ? 0.95 : 0.65}
          />
        );
      })}

      <text x={padL} y={height - 9} fontSize="9.5" fontFamily="var(--pv-font-mono)" fill="var(--pv-text-muted)">
        {labels?.yearPrefix ?? 'Y'}1
      </text>
      <text x={width - padR} y={height - 9} fontSize="9.5" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-text-muted)">
        {labels?.yearPrefix ?? 'Y'}{last.year}
      </text>
    </svg>
  );
}
