import React from 'react';

export interface StringVoltageGaugeProps {
  inverterMaxV: number;
  mpptMin: number;
  mpptMax: number;
  vocColdV: number;
  vmpHotV: number;
  labels?: {
    mpptWindow?: string;
    vmpHot?: string;
    vocCold?: string;
    maxLimit?: string;
  };
}

/**
 * 组串电压窗口标尺图：直观对比高温工作电压 Vmp(Tmax)、低温开路电压 Voc(Tmin)
 * 与逆变器 MPPT 窗口 [mpptMin, mpptMax] 及直流耐压上限 inverterMaxV 的安全裕度。
 */
export default function StringVoltageGauge({
  inverterMaxV,
  mpptMin,
  mpptMax,
  vocColdV,
  vmpHotV,
  labels,
}: StringVoltageGaugeProps) {
  if (
    !Number.isFinite(inverterMaxV) ||
    inverterMaxV <= 0 ||
    !Number.isFinite(mpptMin) ||
    !Number.isFinite(mpptMax)
  ) {
    return null;
  }

  const maxAxis = Math.max(inverterMaxV * 1.1, vocColdV * 1.08, mpptMax * 1.05, 100);
  const trackLeft = 36;
  const trackRight = 384;
  const trackWidth = trackRight - trackLeft;
  const toX = (v: number) =>
    trackLeft + Math.max(0, Math.min(1, v / maxAxis)) * trackWidth;

  const mpptX1 = toX(Math.max(0, mpptMin));
  const mpptX2 = toX(Math.min(maxAxis, mpptMax));
  const invMaxX = toX(inverterMaxV);
  const vmpX = Number.isFinite(vmpHotV) ? toX(Math.max(0, vmpHotV)) : trackLeft;
  const vocX = Number.isFinite(vocColdV) ? toX(Math.max(0, vocColdV)) : trackLeft;

  const vmpOk = Number.isFinite(vmpHotV) && vmpHotV >= mpptMin && vmpHotV <= mpptMax;
  const vocOk = Number.isFinite(vocColdV) && vocColdV <= inverterMaxV;

  const vmpColor = vmpOk ? 'var(--pv-primary)' : 'var(--pv-amber-text)';
  const vocColor = vocOk ? 'var(--pv-green-text)' : 'var(--pv-red-text)';

  // Avoid overlapping pin labels if Vmp and Voc are close
  const pinsClose = Math.abs(vocX - vmpX) < 76;
  const vmpLabelAnchor = vmpX < 90 ? 'start' : 'end';
  const vocLabelAnchor = vocX > 330 ? 'end' : pinsClose ? 'start' : 'middle';

  return (
    <svg className="calc-diagram" viewBox="0 0 420 128" role="img" aria-label="string voltage window gauge">
      <rect x="0" y="0" width="420" height="128" rx="10" fill="var(--pv-panel)" stroke="var(--pv-border)" strokeWidth="1" />

      {/* 标题与图例 */}
      <text x={trackLeft} y={22} fontSize="10.5" fontWeight="700" fill="var(--pv-text-muted)">
        {labels?.mpptWindow ?? `MPPT ${mpptMin}–${mpptMax} V`}
      </text>
      <text x={trackRight} y={22} fontSize="10.5" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-red-text)">
        {labels?.maxLimit ?? `Max ${inverterMaxV} V`}
      </text>

      {/* 底轨 */}
      <rect x={trackLeft} y={58} width={trackWidth} height={12} rx="6" fill="var(--pv-surface-alt)" stroke="var(--pv-border)" strokeWidth="1" />

      {/* MPPT 有效区间 */}
      <rect
        x={mpptX1}
        y={58}
        width={Math.max(4, mpptX2 - mpptX1)}
        height={12}
        rx="5"
        fill="var(--pv-green-bg)"
        stroke="var(--pv-green-text)"
        strokeWidth="1.2"
      />

      {/* 超压红区 */}
      <rect
        x={invMaxX}
        y={58}
        width={Math.max(2, trackRight - invMaxX)}
        height={12}
        rx="4"
        fill="var(--pv-red-bg)"
      />
      <line x1={invMaxX} y1={52} x2={invMaxX} y2={76} stroke="var(--pv-red-text)" strokeWidth="1.75" strokeDasharray="3 2" />

      {/* MPPT 刻度 */}
      <text x={mpptX1} y={87} fontSize="9.5" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-text-muted)">
        {Math.round(mpptMin)}V
      </text>
      <text x={invMaxX} y={87} fontSize="9.5" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-red-text)" fontWeight="700">
        {Math.round(inverterMaxV)}V
      </text>

      {/* Vmp(Tmax) 指针 */}
      {Number.isFinite(vmpHotV) && vmpHotV > 0 ? (
        <g>
          <line x1={vmpX} y1={41} x2={vmpX} y2={72} stroke={vmpColor} strokeWidth="2" />
          <circle cx={vmpX} cy={64} r="4.5" fill={vmpColor} stroke="var(--pv-panel)" strokeWidth="1.5" />
          <text
            x={vmpX + (vmpLabelAnchor === 'start' ? 5 : -5)}
            y={42}
            fontSize="10"
            fontFamily="var(--pv-font-mono)"
            fontWeight="700"
            textAnchor={vmpLabelAnchor}
            fill={vmpColor}
          >
            {labels?.vmpHot ?? 'Vmp'}: {vmpHotV.toFixed(0)}V
          </text>
        </g>
      ) : null}

      {/* Voc(Tmin) 指针 */}
      {Number.isFinite(vocColdV) && vocColdV > 0 ? (
        <g>
          <line x1={vocX} y1={54} x2={vocX} y2={98} stroke={vocColor} strokeWidth="2" />
          <circle cx={vocX} cy={64} r="4.5" fill={vocColor} stroke="var(--pv-panel)" strokeWidth="1.5" />
          <text
            x={vocX + (vocLabelAnchor === 'start' ? 5 : vocLabelAnchor === 'end' ? -5 : 0)}
            y={112}
            fontSize="10"
            fontFamily="var(--pv-font-mono)"
            fontWeight="700"
            textAnchor={vocLabelAnchor}
            fill={vocColor}
          >
            {labels?.vocCold ?? 'Voc'}: {vocColdV.toFixed(0)}V
          </text>
        </g>
      ) : null}
    </svg>
  );
}
