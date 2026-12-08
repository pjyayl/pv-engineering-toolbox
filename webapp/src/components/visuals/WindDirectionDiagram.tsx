import React from 'react';

/**
 * 风荷载作用示意图（原理图，非精确比例）：
 * 一块倾斜安装的组件/支架，标注来风方向，以及 w0（基本风压）经体型系数 μs、
 * 高度变化系数 μz、风振系数 βz 放大为设计风压 wk，再乘以迎风面积得到合力 F 的推导链条。
 */
export default function WindDirectionDiagram({
  labels,
}: {
  labels: { w0: string; wk: string; force: string; wind: string };
}) {
  const baseY = 156;
  const panelX = 180;
  const panelLen = 96;
  const angleDeg = 26;
  const rad = (angleDeg * Math.PI) / 180;
  const topX = panelX + panelLen * Math.cos(rad);
  const topY = baseY - panelLen * Math.sin(rad);

  const midX = (panelX + topX) / 2;
  const midY = (baseY + topY) / 2;
  const forceEndX = midX - 2;
  const forceEndY = midY - 9;
  const forceStartX = forceEndX - 34 * Math.sin(rad);
  const forceStartY = forceEndY - 34 * Math.cos(rad);

  return (
    <svg className="calc-diagram" viewBox="0 0 360 190" role="img" aria-label="wind load diagram">
      <defs>
        <pattern id="pvGridWind" width="16" height="16" patternUnits="userSpaceOnUse">
          <path d="M 16 0 L 0 0 0 16" fill="none" stroke="var(--pv-border)" strokeWidth="0.6" opacity="0.8" />
        </pattern>
        <marker id="windArrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--pv-primary)" />
        </marker>
        <marker id="forceArrow" markerWidth="6" markerHeight="6" refX="3" refY="3" orient="auto">
          <path d="M0,0 L6,3 L0,6 Z" fill="var(--pv-solar)" />
        </marker>
      </defs>

      <rect x="0" y="0" width="360" height="190" fill="url(#pvGridWind)" rx="10" />

      {/* 地面线 */}
      <line x1="16" y1={baseY} x2="344" y2={baseY} stroke="var(--pv-border-strong)" strokeWidth="2" strokeLinecap="round" />

      {/* 支架前后立柱 */}
      <line x1={panelX + 12} y1={baseY} x2={panelX + 12} y2={baseY - 6} stroke="var(--pv-text-muted)" strokeWidth="4" strokeLinecap="round" />
      <line x1={topX - 16} y1={baseY} x2={topX - 16} y2={topY + 8} stroke="var(--pv-text-muted)" strokeWidth="3.5" strokeLinecap="round" />

      {/* 组件面板 */}
      <line x1={panelX} y1={baseY} x2={topX} y2={topY} stroke="var(--pv-text)" strokeWidth="7" strokeLinecap="round" />
      <line x1={panelX} y1={baseY} x2={topX} y2={topY} stroke="var(--pv-primary)" strokeWidth="2.5" strokeLinecap="round" />

      {/* 来风箭头 */}
      {[0, 1, 2].map((i) => (
        <line
          key={i}
          x1={24}
          y1={74 + i * 22}
          x2={118}
          y2={74 + i * 22}
          stroke="var(--pv-primary)"
          strokeWidth="1.8"
          strokeLinecap="round"
          markerEnd="url(#windArrow)"
        />
      ))}
      <text x={24} y={56} fontSize="11" fill="var(--pv-primary)" fontWeight={700}>
        {labels.wind}
      </text>

      {/* 风压作用力箭头：垂直于面板（位于推导文字下方，互不遮挡） */}
      <line
        x1={forceStartX}
        y1={forceStartY}
        x2={forceEndX}
        y2={forceEndY}
        stroke="var(--pv-solar)"
        strokeWidth="2.2"
        strokeLinecap="round"
        markerEnd="url(#forceArrow)"
      />

      {/* 推导链标注 */}
      <text x={180} y={24} fontSize="10.5" fontFamily="var(--pv-font-mono)" fill="var(--pv-text-muted)">{labels.w0}</text>
      <text x={180} y={40} fontSize="10.5" fontFamily="var(--pv-font-mono)" fill="var(--pv-text)">→ {labels.wk}</text>
      <text x={180} y={56} fontSize="11" fontFamily="var(--pv-font-mono)" fill="var(--pv-amber-text)" fontWeight={700}>→ {labels.force}</text>
    </svg>
  );
}
