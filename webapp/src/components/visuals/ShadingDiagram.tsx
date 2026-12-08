import React from 'react';

export interface ShadingDiagramProps {
  deltaH: number;
  solarAltDeg: number;
  shadowNs: number;
  shadowEw: number;
  labels: {
    height: string;
    alt: string;
    shadowNs: string;
    shadowEw: string;
    sun: string;
  };
}

/**
 * 遮挡物阴影几何原理图：展示障碍物高差 ΔH、太阳高度角 h、斜线影长及南北向/东西向投影。
 */
export default function ShadingDiagram({
  solarAltDeg,
  labels,
}: ShadingDiagramProps) {
  const safeAlt = Number.isFinite(solarAltDeg) ? Math.max(8, Math.min(68, solarAltDeg)) : 22;
  const baseY = 148;
  const obsX = 110;
  const obsH = 64;
  const obsTopY = baseY - obsH;
  const shadowLen = Math.min(190, Math.max(70, obsH / Math.tan((safeAlt * Math.PI) / 180)));
  const shadowTipX = obsX + shadowLen;
  const drawRad = Math.atan2(obsH, shadowLen);

  const sunX = obsX - 48;
  const sunY = Math.max(22, obsTopY - 50 * Math.tan(drawRad));

  const arcR = 26;
  const arcStartX = shadowTipX - arcR;
  const arcEndX = shadowTipX - arcR * Math.cos(drawRad);
  const arcEndY = baseY - arcR * Math.sin(drawRad);

  return (
    <svg className="calc-diagram" viewBox="0 0 360 198" role="img" aria-label="shading geometry diagram">
      <defs>
        <pattern id="pvGridShade" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="var(--pv-border)" strokeWidth="0.6" opacity="0.8" />
        </pattern>
        <marker id="shadeArrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--pv-primary)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="360" height="198" fill="url(#pvGridShade)" rx="10" />

      {/* 地面线 */}
      <line x1="16" y1={baseY} x2="344" y2={baseY} stroke="var(--pv-border-strong)" strokeWidth="2" strokeLinecap="round" />

      {/* 遮挡物实体 */}
      <rect x={obsX - 10} y={obsTopY} width="12" height={obsH} rx="2" fill="var(--pv-text-muted)" opacity="0.85" />
      <text x={obsX - 16} y={obsTopY + obsH / 2 + 4} fontSize="10" fontFamily="var(--pv-font-mono)" textAnchor="end" fill="var(--pv-text)">
        {labels.height}
      </text>

      {/* 太阳光线 */}
      <line x1={sunX} y1={sunY} x2={shadowTipX} y2={baseY} stroke="var(--pv-solar)" strokeWidth="1.75" strokeDasharray="5 4" />
      <circle cx={sunX} cy={sunY} r="5" fill="var(--pv-solar)" opacity="0.22" />
      <circle cx={sunX} cy={sunY} r="3.5" fill="var(--pv-solar)" />
      <text x={sunX + 9} y={sunY + 3.5} fontSize="10" fontWeight="600" fill="var(--pv-amber-text)">
        {labels.sun}
      </text>

      {/* 阴影投影 */}
      <line x1={obsX + 2} y1={baseY} x2={shadowTipX} y2={baseY} stroke="var(--pv-primary)" strokeWidth="4" strokeLinecap="round" opacity="0.4" />

      {/* 太阳高度角弧线与右上角独立标注（完全避开光线） */}
      <path
        d={`M ${arcStartX} ${baseY} A ${arcR} ${arcR} 0 0 1 ${arcEndX.toFixed(1)} ${arcEndY.toFixed(1)}`}
        fill="none"
        stroke="var(--pv-solar)"
        strokeWidth="1.4"
      />
      <text
        x={344}
        y={24}
        fontSize="10.5"
        fontFamily="var(--pv-font-mono)"
        textAnchor="end"
        fill="var(--pv-amber-text)"
        fontWeight="700"
      >
        {labels.alt}
      </text>

      {/* 投影距离标注 */}
      <line x1={obsX + 2} y1={baseY + 18} x2={shadowTipX} y2={baseY + 18} stroke="var(--pv-primary)" strokeWidth="1.4" markerStart="url(#shadeArrow)" markerEnd="url(#shadeArrow)" />
      <text x={(obsX + shadowTipX) / 2} y={baseY + 32} fontSize="10" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-primary-dark)" fontWeight="700">
        {labels.shadowNs}
      </text>
      <text x={(obsX + shadowTipX) / 2} y={baseY + 45} fontSize="9.5" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-text-muted)">
        {labels.shadowEw}
      </text>
    </svg>
  );
}
