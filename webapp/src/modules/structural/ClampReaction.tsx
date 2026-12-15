import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  lengthMm: 2278,
  widthMm: 1134,
  moduleKg: 32,
  designLoadPa: 5400,
  clampCount: 4,
  clampLengthMm: 60,
  clampWidthMm: 35,
  glassThickness: 3.2,
  railCount: 2,
  layout: 'portrait' as 'portrait' | 'landscape',
};

const COPY = {
  zh: {
    title: '压块夹持反力与组件荷载分配',
    description:
      '按设计面荷载（2400 / 5400 Pa）与夹持方案，分配每块组件的总荷载，给出单点夹持反力、每根导轨线荷载、压块处边框承压应力与组件板跨的参考弯曲应力。用于压块数量与规格选型、导轨/檩条线荷载取值，以及安装方式审批中的夹持点核对。',
    note: '压块反力与导轨线荷载为静力平衡结果，可直接用于导轨、檩条与夹具选型。玻璃弯曲应力为简化板模型估算（板跨取夹持点间距与组件短边中的较小值、四边简支），仅供趋势判断；组件能否通过 2400/5400 Pa 载荷试验必须以 IEC 61215 / 61730 实测与厂家载荷报告为准。',
    groupModule: '组件参数',
    groupClamp: '夹持方案',
    groupLoad: '荷载条件',
    lengthMm: '组件长边 L',
    widthMm: '组件短边 W',
    moduleKg: '组件重量',
    layout: '安装方向',
    portrait: '竖装（1P，夹具沿长边）',
    landscape: '横装（1L，夹具沿短边）',
    designLoadPa: '设计面荷载',
    designLoadHelp: '正压取 2400 Pa（常规）/ 5400 Pa（高载荷）；风吸工况另按负压核算',
    clampCount: '每块组件夹点数',
    clampCountHelp: '2 组压块 = 4 个夹点；夹具数量不足会导致边框局部承压与玻璃应力上升',
    railCount: '导轨（檩条）数量',
    railCountHelp: '通常 2 根；竖装时平行长边布置',
    clampLengthMm: '压块接触长度',
    clampWidthMm: '压块接触宽度',
    glassThickness: '玻璃厚度',
    glassHint: '单玻典型 3.2 mm，双玻常见 2.0 + 2.0 mm（取等效或单面主承载厚度）',
    totalForce: '单块组件总荷载',
    selfWeightShare: '组件自重 / 总荷载占比',
    pointForce: '单点夹持反力',
    railLine: '每根导轨线荷载',
    clampStress: '压块处承压应力',
    clampAllow: '承压许用应力',
    glassStress: '板跨弯曲应力（估算）',
    glassAllow: '钢化玻璃许用应力',
    spanUsed: '计算板跨',
    verdict: '夹持方案判定',
    ok: '满足',
    fail: '偏紧 / 超限',
    okMsg: (f: string, r: string) => `单点反力 ${f} kN，每根导轨线荷载 ${r} kN/m，承压与弯曲应力均在许用范围内。`,
    clampOverMsg: (v: string) => `压块处承压应力 ${v} MPa 已超铝合金许用值，建议加大压块接触面积或增加夹点。`,
    glassOverMsg: (v: string) => `板跨弯曲应力 ${v} MPa 超出钢化玻璃许用值，建议增加夹点密度（缩小板跨）或改用更高载荷等级组件。`,
    pointOverMsg: (v: string) => `单点夹持反力 ${v} kN 已超过 6 kN 单点限值，建议增加夹点数分摊荷载。`,
    countHint: '每块组件仅 2 个夹点，边框与玻璃应力集中明显，工程上极少采用，建议不少于 4 点。',
    kpiPoint: '单点反力',
    kpiRail: '导轨线荷载',
    kpiVerdict: '判定',
  },
  en: {
    title: 'Clamp Reaction & Module Load Distribution',
    description:
      'Distributes the design area load (2400 / 5400 Pa) per module for a given clamping scheme, giving per-clamp reaction, line load per rail, frame bearing stress at the clamp and an indicative glass bending stress. For clamp count/size selection, rail and purlin line loads, and mounting approval checks.',
    note: 'Clamp reactions and rail line loads are static equilibrium results and can be used directly for rail, purlin and clamp selection. Glass bending stress is a simplified plate estimate (span taken as the smaller of clamp spacing and module short side, simply supported) — for trend only. Passing the 2400/5400 Pa test must be confirmed by IEC 61215 / 61730 testing and the manufacturer load report.',
    groupModule: 'Module',
    groupClamp: 'Clamping scheme',
    groupLoad: 'Load',
    lengthMm: 'Module long side L',
    widthMm: 'Module short side W',
    moduleKg: 'Module weight',
    layout: 'Orientation',
    portrait: 'Portrait (1P, clamps on long side)',
    landscape: 'Landscape (1L, clamps on short side)',
    designLoadPa: 'Design area load',
    designLoadHelp: 'Positive pressure 2400 Pa (standard) / 5400 Pa (high load); uplift checked separately',
    clampCount: 'Clamps per module',
    clampCountHelp: '2 clamp pairs = 4 points; too few clamps raises frame bearing and glass stress',
    railCount: 'Rails (purlins)',
    railCountHelp: 'Usually 2, parallel to the long side in portrait',
    clampLengthMm: 'Clamp contact length',
    clampWidthMm: 'Clamp contact width',
    glassThickness: 'Glass thickness',
    glassHint: 'Single-glass typically 3.2 mm; dual-glass typically 2.0 + 2.0 mm',
    totalForce: 'Total load per module',
    selfWeightShare: 'Module weight share of total load',
    pointForce: 'Reaction per clamp',
    railLine: 'Line load per rail',
    clampStress: 'Bearing stress at clamp',
    clampAllow: 'Allowable bearing stress',
    glassStress: 'Plate bending stress (est.)',
    glassAllow: 'Tempered glass allowable',
    spanUsed: 'Plate span used',
    verdict: 'Clamping verdict',
    ok: 'Acceptable',
    fail: 'Tight / over limit',
    okMsg: (f: string, r: string) => `Reaction ${f} kN per clamp, ${r} kN/m per rail — bearing and bending stresses are within limits.`,
    clampOverMsg: (v: string) => `Bearing stress ${v} MPa exceeds the aluminium allowable — enlarge the clamp contact area or add clamps.`,
    glassOverMsg: (v: string) => `Plate bending stress ${v} MPa exceeds the tempered glass allowable — add clamps (reduce span) or use a higher load-class module.`,
    pointOverMsg: (v: string) => `Reaction per clamp ${v} kN exceeds the 6 kN per-point limit — add clamps to share the load.`,
    countHint: 'Only 2 clamps per module concentrates stress in the frame and glass; 4 points is the practical minimum.',
    kpiPoint: 'Per clamp',
    kpiRail: 'Rail line load',
    kpiVerdict: 'Verdict',
  },
};

const CLAMP_ALLOW_MPA = 90; // 6063-T5 铝合金承压许用（保守）
const GLASS_ALLOW_MPA = 120; // 钢化玻璃许用弯曲应力

export interface ClampReactionParams {
  lengthMm: number;
  widthMm: number;
  moduleKg: number;
  designLoadPa: number;
  clampCount: number;
  railCount: number;
  clampLengthMm: number;
  clampWidthMm: number;
  glassThickness: number;
  layout: 'portrait' | 'landscape';
}

/** 压块夹持反力与荷载分配（纯函数） */
export function computeClampReaction(p: ClampReactionParams) {
  const {
    lengthMm,
    widthMm,
    moduleKg,
    designLoadPa,
    clampCount,
    railCount,
    clampLengthMm,
    clampWidthMm,
    glassThickness,
    layout,
  } = p;

  // 压块尺寸必须校验：为 0/负数时接触面积为 0，承压会静默算出 0 并误判通过
  const valid =
    Number.isFinite(lengthMm) &&
    lengthMm > 0 &&
    Number.isFinite(widthMm) &&
    widthMm > 0 &&
    Number.isFinite(moduleKg) &&
    moduleKg >= 0 &&
    Number.isFinite(designLoadPa) &&
    designLoadPa > 0 &&
    Number.isInteger(clampCount) &&
    clampCount >= 2 &&
    Number.isFinite(railCount) &&
    railCount >= 1 &&
    Number.isFinite(clampLengthMm) &&
    clampLengthMm > 0 &&
    Number.isFinite(clampWidthMm) &&
    clampWidthMm > 0 &&
    Number.isFinite(glassThickness) &&
    glassThickness > 0;
  if (!valid) return { valid: false as const };

  // 安装方向决定夹持间距与导轨分摊宽度的边长口径：
  // 竖装（1P）夹具沿长边布置，导轨平行长边；横装（1L）则交换长/短边
  const clampDirMm = layout === 'landscape' ? widthMm : lengthMm;
  const shareDirMm = layout === 'landscape' ? lengthMm : widthMm;

  const areaM2 = (lengthMm * widthMm) / 1e6;
  const totalForceN = designLoadPa * areaM2;
  const selfWeightSharePct = totalForceN > 0 ? ((moduleKg * 9.80665) / totalForceN) * 100 : 0;
  const pointForceKn = totalForceN / clampCount / 1000;
  // 每根导轨承担的线荷载：面荷载 × 分摊宽度（按导轨数均分分摊方向边长）
  const shareWidthM = shareDirMm / 1000 / Math.max(1, railCount);
  const railLineKnM = (designLoadPa * shareWidthM) / 1000;
  // 板跨：沿夹持方向的夹点间距 vs 垂直方向边长，取小
  const clampSpacingMm = clampDirMm / Math.max(1, clampCount / 2);
  const spanMm = Math.min(clampSpacingMm, shareDirMm);
  const spanM = spanMm / 1000;
  const glassStress = (0.5 * designLoadPa * spanM * spanM) / Math.pow(glassThickness / 1000, 2) / 1e6;
  // 压块承压：单点反力 / 接触面积（已保证接触面积 > 0）
  const contactM2 = (clampLengthMm * clampWidthMm) / 1e6;
  const clampStress = (pointForceKn * 1000) / contactM2 / 1e6;

  const okClamp = clampStress <= CLAMP_ALLOW_MPA;
  const okGlass = glassStress <= GLASS_ALLOW_MPA;
  const okPoint = pointForceKn <= 6;

  return {
    valid: true as const,
    areaM2,
    totalForceKn: totalForceN / 1000,
    selfWeightSharePct,
    pointForceKn,
    railLineKnM,
    spanM,
    glassStress,
    clampStress,
    okClamp,
    okGlass,
    okPoint,
    ok: okClamp && okGlass && okPoint,
  };
}

export default function ClampReaction() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('clamp-reaction', DEFAULTS);
  const {
    lengthMm,
    widthMm,
    moduleKg,
    designLoadPa,
    clampCount,
    clampLengthMm,
    clampWidthMm,
    glassThickness,
    railCount,
    layout,
  } = state;

  const result = useMemo(
    () =>
      computeClampReaction({
        lengthMm,
        widthMm,
        moduleKg,
        designLoadPa,
        clampCount,
        railCount,
        clampLengthMm,
        clampWidthMm,
        glassThickness,
        layout,
      }),
    [lengthMm, widthMm, moduleKg, designLoadPa, clampCount, railCount, clampLengthMm, clampWidthMm, glassThickness, layout],
  );

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiPoint, value: result.pointForceKn.toFixed(2), unit: 'kN' },
        { label: copy.kpiRail, value: result.railLineKnM.toFixed(2), unit: 'kN/m' },
        {
          label: copy.kpiVerdict,
          value: result.ok ? copy.ok : copy.fail,
          tone: result.ok ? 'good' : 'bad',
        },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupModule}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.lengthMm} unit="mm" value={lengthMm} onChange={(v) => setField('lengthMm', v)} step={1} min={100} />
              <NumberField label={copy.widthMm} unit="mm" value={widthMm} onChange={(v) => setField('widthMm', v)} step={1} min={100} />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.moduleKg}
                unit="kg"
                value={moduleKg}
                onChange={(v) => setField('moduleKg', v)}
                step={0.5}
                min={0}
                help={
                  locale === 'en'
                    ? 'For reference only (self-weight share); clamp reactions are driven by the design area load, not module mass'
                    : '仅作参考（自重占比展示），夹持反力由设计面荷载决定、不含组件自重'
                }
              />
              <NumberField
                label={copy.glassThickness}
                unit="mm"
                value={glassThickness}
                onChange={(v) => setField('glassThickness', v)}
                step={0.1}
                min={1}
                rangeHint={{ min: 2, max: 5, message: copy.glassHint }}
              />
            </div>
            <div className="calc-group-label">{copy.groupClamp}</div>
            <SelectField
              label={copy.layout}
              value={layout}
              onChange={(v) => setField('layout', v as 'portrait' | 'landscape')}
              options={[
                { value: 'portrait', label: copy.portrait },
                { value: 'landscape', label: copy.landscape },
              ]}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.clampCount}
                help={copy.clampCountHelp}
                value={clampCount}
                onChange={(v) => setField('clampCount', Math.round(v))}
                step={2}
                min={2}
                rangeHint={{ min: 4, max: 8, message: copy.countHint }}
              />
              <NumberField
                label={copy.railCount}
                help={copy.railCountHelp}
                value={railCount}
                onChange={(v) => setField('railCount', Math.max(1, Math.round(v)))}
                step={1}
                min={1}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.clampLengthMm}
                unit="mm"
                value={clampLengthMm}
                onChange={(v) => setField('clampLengthMm', v)}
                step={5}
                min={10}
              />
              <NumberField
                label={copy.clampWidthMm}
                unit="mm"
                value={clampWidthMm}
                onChange={(v) => setField('clampWidthMm', v)}
                step={5}
                min={10}
              />
            </div>
            <div className="calc-group-label">{copy.groupLoad}</div>
            <NumberField
              label={copy.designLoadPa}
              unit="Pa"
              help={copy.designLoadHelp}
              value={designLoadPa}
              onChange={(v) => setField('designLoadPa', v)}
              step={200}
              min={200}
              rangeHint={{ min: 1200, max: 8000, message: copy.designLoadHelp }}
            />
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.pointForce} value="—" unit="kN" />
              <ResultMessage tone="bad">{copy.clampCountHelp}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.totalForce} value={result.totalForceKn.toFixed(2)} unit="kN" />
              <ResultRow label={copy.selfWeightShare} value={result.selfWeightSharePct.toFixed(1)} unit="%" />
              <ResultRow label={copy.pointForce} value={result.pointForceKn.toFixed(2)} unit="kN" />
              <ResultRow label={copy.railLine} value={result.railLineKnM.toFixed(2)} unit="kN/m" tone="good" />
              <ResultRow label={copy.spanUsed} value={(result.spanM * 1000).toFixed(0)} unit="mm" />
              <ResultRow
                label={copy.clampStress}
                value={result.clampStress.toFixed(1)}
                unit="MPa"
                tone={result.okClamp ? 'good' : 'bad'}
              />
              <ResultRow label={copy.clampAllow} value={String(CLAMP_ALLOW_MPA)} unit="MPa" />
              <ResultRow
                label={copy.glassStress}
                value={result.glassStress.toFixed(1)}
                unit="MPa"
                tone={result.okGlass ? 'good' : 'bad'}
              />
              <ResultRow label={copy.glassAllow} value={String(GLASS_ALLOW_MPA)} unit="MPa" />
              <ResultRow label={copy.verdict} value={result.ok ? copy.ok : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              {result.ok ? (
                <ResultMessage tone="good">{copy.okMsg(result.pointForceKn.toFixed(2), result.railLineKnM.toFixed(2))}</ResultMessage>
              ) : null}
              {!result.okClamp ? <ResultMessage tone="bad">{copy.clampOverMsg(result.clampStress.toFixed(1))}</ResultMessage> : null}
              {!result.okGlass ? <ResultMessage tone="bad">{copy.glassOverMsg(result.glassStress.toFixed(1))}</ResultMessage> : null}
              {!result.okPoint ? <ResultMessage tone="bad">{copy.pointOverMsg(result.pointForceKn.toFixed(2))}</ResultMessage> : null}
              {clampCount < 4 ? <ResultMessage tone="warn">{copy.countHint}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
