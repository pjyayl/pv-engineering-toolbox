import React from 'react';

/**
 * 阵列前后排间距示意图（原理图，非精确比例）：
 * 两排倾斜安装的组件，标注倾角 β、组件斜长 L、前排挡光高度 H、净间距 D 与中心距 pitch，
 * 并画一条代表临界时刻太阳光线的斜线，帮助理解"遮挡高度 → 阴影长度 → 需要的排间距"这条推理链。
 */
export default function RowSpacingDiagram({
  beta,
  labels,
}: {
  beta: number;
  labels: { L: string; H: string; D: string; pitch: string; sun: string };
}) {
  const safeBeta = Number.isFinite(beta) ? beta : 25;
  const drawAngle = Math.max(15, Math.min(45, safeBeta));
  const rad = (drawAngle * Math.PI) / 180;
  const panelLen = 70;
  const baseY = 146;
  const row1X = 78;
  const row2X = 224;

  const row1TopX = row1X + panelLen * Math.cos(rad);
  const row1TopY = baseY - panelLen * Math.sin(rad);
  const row2TopX = row2X + panelLen * Math.cos(rad);
  const row2TopY = baseY - panelLen * Math.sin(rad);

  const sunX = Math.max(24, row1TopX - 68);
  const sunY = Math.max(20, row1TopY - 42);

  return (
    <svg className="calc-diagram" viewBox="0 0 360 206" role="img" aria-label="row spacing diagram">
      <defs>
        <pattern id="pvGridRow" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="var(--pv-border)" strokeWidth="0.6" opacity="0.8" />
        </pattern>
        <marker id="arrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--pv-text)" />
        </marker>
        <marker id="arrowPrimary" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto-start-reverse">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--pv-primary)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="360" height="206" fill="url(#pvGridRow)" rx="10" />

      {/* 地面线 */}
      <line x1="16" y1={baseY} x2="344" y2={baseY} stroke="var(--pv-border-strong)" strokeWidth="2" strokeLinecap="round" />

      {/* 太阳光线（临界遮挡光线） */}
      <line
        x1={sunX}
        y1={sunY}
        x2={row2X}
        y2={baseY}
        stroke="var(--pv-solar)"
        strokeWidth="1.75"
        strokeDasharray="5 4"
      />
      <circle cx={sunX} cy={sunY} r="5" fill="var(--pv-solar)" opacity="0.22" />
      <circle cx={sunX} cy={sunY} r="3.5" fill="var(--pv-solar)" />
      <text x={sunX + 9} y={sunY + 3.5} fontSize="10" fontWeight="600" fill="var(--pv-amber-text)">
        {labels.sun}
      </text>

      {/* 前排组件 & 支架支柱 */}
      <line x1={row1TopX} y1={row1TopY} x2={row1TopX} y2={baseY} stroke="var(--pv-text-muted)" strokeDasharray="3 3" strokeWidth="1.2" />
      <line x1={row1X} y1={baseY} x2={row1TopX} y2={row1TopY} stroke="var(--pv-text)" strokeWidth="6" strokeLinecap="round" />
      <line x1={row1X} y1={baseY} x2={row1TopX} y2={row1TopY} stroke="var(--pv-primary)" strokeWidth="2.5" strokeLinecap="round" />

      {/* 后排组件 */}
      <line x1={row2X} y1={baseY} x2={row2TopX} y2={row2TopY} stroke="var(--pv-text)" strokeWidth="6" strokeLinecap="round" />
      <line x1={row2X} y1={baseY} x2={row2TopX} y2={row2TopY} stroke="var(--pv-primary)" strokeWidth="2.5" strokeLinecap="round" />

      {/* 挡光高度 H 标注 */}
      <text x={row1TopX + 6} y={(row1TopY + baseY) / 2 + 3} fontSize="10" fontFamily="var(--pv-font-mono)" fill="var(--pv-text-muted)">
        {labels.H}
      </text>

      {/* 净间距 D */}
      <line x1={row1TopX} y1={baseY + 15} x2={row2X} y2={baseY + 15} stroke="var(--pv-text)" strokeWidth="1.2" markerEnd="url(#arrow)" markerStart="url(#arrow)" />
      <text x={(row1TopX + row2X) / 2} y={baseY + 27} fontSize="10" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-text)">
        {labels.D}
      </text>

      {/* 中心距 pitch */}
      <line x1={row1X} y1={baseY + 36} x2={row2X} y2={baseY + 36} stroke="var(--pv-primary)" strokeWidth="1.4" markerEnd="url(#arrowPrimary)" markerStart="url(#arrowPrimary)" />
      <text x={(row1X + row2X) / 2} y={baseY + 48} fontSize="10.5" fontFamily="var(--pv-font-mono)" textAnchor="middle" fill="var(--pv-primary-dark)" fontWeight={700}>
        {labels.pitch}
      </text>

      {/* 组件斜长 L 标注 */}
      <text x={row1X - 9} y={(baseY + row1TopY) / 2 + 4} fontSize="10" fontFamily="var(--pv-font-mono)" fill="var(--pv-text-muted)" textAnchor="end">
        {labels.L}
      </text>
    </svg>
  );
}
