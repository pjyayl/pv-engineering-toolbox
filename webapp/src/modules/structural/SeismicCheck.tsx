import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const SITE_CLASSES = [
  { id: 'I', zh: 'I 类（坚硬土/岩石）', en: 'Class I (rock/stiff)', factor: 0.8 },
  { id: 'II', zh: 'II 类（中硬土）', en: 'Class II (medium)', factor: 1.0 },
  { id: 'III', zh: 'III 类（软弱土）', en: 'Class III (soft)', factor: 1.25 },
  { id: 'IV', zh: 'IV 类（很软土）', en: 'Class IV (very soft)', factor: 1.5 },
] as const;

const DEFAULTS = {
  intensity: '7' as string,
  siteClass: 'II' as string,
  group: 'second' as string,
  alphaMax: 0.08,
  massPerModuleKg: 32,
  modulesPerSupport: 60,
  supportHeightM: 1.2,
  zeta: 0.75,
  betaFactor: 0.8,
  anchorCount: 4,
  anchorCapacity: 12,
};

const COPY = {
  zh: {
    title: '光伏支架抗震简算',
    description:
      '按 GB 50011 的底部剪力法简化估算支架在设防地震下的水平地震作用与基底剪力，并与锚固抗拔/抗滑能力比较。用于 7～8 度区地面/屋面支架的方案级抗震校核。',
    note: '简化取 ζ=0.75（顶点附加）、β=0.8（第一振型参与系数近似）；αmax 按设防烈度查表（7 度 0.10g 多遇、8 度 0.20g 多遇为常用档，此处允许手填场地系数修正后的 αmax）。精细设计须按反应谱与结构周期做振型分解。',
    groupSeismic: '地震作用',
    groupMass: '支架质量',
    intensity: '设防烈度',
    siteClass: '场地类别',
    group: '设计地震分组',
    alphaMax: '水平地震影响系数最大值 αmax',
    zeta: '顶点附加地震作用系数 ζ',
    betaFactor: '振型参与系数 β（第一振型近似）',
    modulesPerSupport: '单个支架单元组件数',
    massPerModule: '单组件重量（含支架分摊）',
    supportHeight: '支架高度（重心近似）',
    anchorCount: '锚点数/单元',
    anchorCapacity: '单锚抗拔设计值',
    geq: '总重力荷载代表值 Geq',
    feK: '总水平地震作用标准值 FEk',
    baseShear: '基底剪力（=FEk）',
    overturning: '倾覆力矩（FEk × h）',
    anchorDemand: '单锚水平剪力需求',
    anchorCapacityLabel: '单锚抗剪参考值（取抗拔×0.6 近似）',
    verdict: '抗震判定',
    pass: '满足',
    fail: '不满足',
    okMsg: '基底剪力下的单锚水平需求在抗剪参考值内，方案级抗震满足（精细设计须做反应谱分析）。',
    failMsg: (d: string, c: string) => `单锚水平剪力需求 ${d} kN 超过参考抗剪值 ${c} kN，建议增设抗剪键/拉杆或提高锚固规格。`,
    invalidMsg: '请输入有效值：αmax 0～1、ζ/β 0～2、组件数 ≥ 1、重量/高度 > 0、锚点数 ≥ 1。',
    kpiShear: '基底剪力',
    kpiMoment: '倾覆力矩',
    kpiVerdict: '判定',
  },
  en: {
    title: 'PV Racking Seismic Quick Check',
    description:
      'Simplified equivalent-static (base shear) estimate of seismic action on a racking unit per GB 50011, compared with anchor shear capacity. For concept-level checks in intensity 7–8 zones.',
    note: 'ζ=0.75 (top additional mass) and β=0.8 (first-mode participation approx.); αmax is entered directly (7° ≈ 0.10g frequent, 8° ≈ 0.20g frequent before site correction). Final design needs response-spectrum modal analysis.',
    groupSeismic: 'Seismic action',
    groupMass: 'Racking mass',
    intensity: 'Design intensity',
    siteClass: 'Site class',
    group: 'Seismic group',
    alphaMax: 'Max horizontal seismic coefficient αmax',
    zeta: 'Top additional factor ζ',
    betaFactor: 'Mode participation β (1st mode approx.)',
    modulesPerSupport: 'Modules per support unit',
    massPerModule: 'Mass per module (incl. racking share)',
    supportHeight: 'Support height (CG approx.)',
    anchorCount: 'Anchors per unit',
    anchorCapacity: 'Design pull-out per anchor',
    geq: 'Gravity representative value Geq',
    feK: 'Total horizontal seismic action FEk',
    baseShear: 'Base shear (= FEk)',
    overturning: 'Overturning moment (FEk × h)',
    anchorDemand: 'Shear demand per anchor',
    anchorCapacityLabel: 'Shear ref. per anchor (0.6 × pull-out approx.)',
    verdict: 'Verdict',
    pass: 'Pass',
    fail: 'Fail',
    okMsg: 'Per-anchor shear demand is within the shear reference — concept-level seismic check passes (response-spectrum analysis required for final design).',
    failMsg: (d: string, c: string) => `Per-anchor shear ${d} kN exceeds the ${c} kN reference — add shear keys/ties or upsize anchors.`,
    invalidMsg: 'Enter valid values: αmax 0–1, ζ/β 0–2, modules ≥ 1, mass/height > 0, anchors ≥ 1.',
    kpiShear: 'Base Shear',
    kpiMoment: 'Overturning',
    kpiVerdict: 'Verdict',
  },
};

export interface SeismicParams {
  alphaMax: number;
  siteFactor: number;
  zeta: number;
  betaFactor: number;
  modulesPerSupport: number;
  massPerModuleKg: number;
  supportHeightM: number;
  anchorCount: number;
  anchorCapacity: number;
}

/** 支架抗震简算（纯函数）：底部剪力法 */
export function computeSeismic(p: SeismicParams) {
  const { alphaMax, siteFactor, zeta, betaFactor, modulesPerSupport, massPerModuleKg, supportHeightM, anchorCount, anchorCapacity } = p;
  const valid =
    Number.isFinite(alphaMax) && alphaMax > 0 && alphaMax <= 1 &&
    Number.isFinite(siteFactor) && siteFactor > 0 && siteFactor <= 2 &&
    Number.isFinite(zeta) && zeta >= 0 && zeta <= 2 &&
    Number.isFinite(betaFactor) && betaFactor > 0 && betaFactor <= 2 &&
    Number.isFinite(modulesPerSupport) && modulesPerSupport >= 1 &&
    Number.isFinite(massPerModuleKg) && massPerModuleKg > 0 &&
    Number.isFinite(supportHeightM) && supportHeightM > 0 &&
    Number.isFinite(anchorCount) && anchorCount >= 1 &&
    Number.isFinite(anchorCapacity) && anchorCapacity > 0;
  if (!valid) return null;

  const geqKn = (modulesPerSupport * massPerModuleKg * 9.81) / 1000;
  const alpha = alphaMax * siteFactor;
  const feK = betaFactor * alpha * geqKn * (1 + zeta * 0.2);
  const overturning = feK * supportHeightM;
  const anchorDemand = feK / Math.round(anchorCount);
  const shearRef = anchorCapacity * 0.6;

  return {
    alphaEff: alpha,
    geqKn,
    feK,
    overturning,
    anchorDemand,
    shearRef,
    ok: anchorDemand <= shearRef,
  };
}

export default function SeismicCheck() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('seismic-check', DEFAULTS);
  const { intensity, siteClass, alphaMax, zeta, betaFactor, modulesPerSupport, massPerModuleKg, supportHeightM, anchorCount, anchorCapacity } = state;

  const siteFactor = SITE_CLASSES.find((s) => s.id === siteClass)?.factor ?? 1;

  const result = useMemo(
    () =>
      computeSeismic({
        alphaMax, siteFactor, zeta, betaFactor, modulesPerSupport, massPerModuleKg,
        supportHeightM, anchorCount, anchorCapacity,
      }),
    [alphaMax, siteFactor, zeta, betaFactor, modulesPerSupport, massPerModuleKg, supportHeightM, anchorCount, anchorCapacity],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiShear, value: result.feK.toFixed(1), unit: 'kN', tone: result.ok ? 'good' : 'bad' },
        { label: copy.kpiMoment, value: result.overturning.toFixed(1), unit: 'kN·m' },
        { label: copy.kpiVerdict, value: result.ok ? copy.pass : copy.fail, tone: result.ok ? 'good' : 'bad' },
      ]
    : [{ label: copy.kpiShear, value: '—', unit: 'kN', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupSeismic}</div>
            <div className="calc-row-2col">
              <SelectField
                label={copy.intensity}
                value={intensity}
                onChange={(v) => {
                  setField('intensity', v);
                  if (v === '7') setField('alphaMax', 0.1);
                  else if (v === '8') setField('alphaMax', 0.2);
                  else if (v === '6') setField('alphaMax', 0.04);
                  else if (v === '9') setField('alphaMax', 0.4);
                }}
                options={[
                  { value: '6', label: locale === 'en' ? '6 (0.04g)' : '6 度 (0.04g)' },
                  { value: '7', label: locale === 'en' ? '7 (0.10g)' : '7 度 (0.10g)' },
                  { value: '8', label: locale === 'en' ? '8 (0.20g)' : '8 度 (0.20g)' },
                  { value: '9', label: locale === 'en' ? '9 (0.40g)' : '9 度 (0.40g)' },
                ]}
              />
              <SelectField
                label={copy.siteClass}
                value={siteClass}
                onChange={(v) => setField('siteClass', v)}
                options={SITE_CLASSES.map((s) => ({ value: s.id, label: locale === 'en' ? s.en : s.zh }))}
              />
            </div>
            <div className="calc-row-3col">
              <NumberField label={copy.alphaMax} value={alphaMax} onChange={(v) => setField('alphaMax', v)} step={0.01} min={0.01} max={1} />
              <NumberField label={copy.zeta} value={zeta} onChange={(v) => setField('zeta', v)} step={0.05} min={0} max={2} />
              <NumberField label={copy.betaFactor} value={betaFactor} onChange={(v) => setField('betaFactor', v)} step={0.05} min={0.1} max={2} />
            </div>
            <div className="calc-group-label">{copy.groupMass}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.modulesPerSupport} value={modulesPerSupport} onChange={(v) => setField('modulesPerSupport', Math.round(v))} step={1} min={1} />
              <NumberField label={copy.massPerModule} unit="kg" value={massPerModuleKg} onChange={(v) => setField('massPerModuleKg', v)} step={1} min={1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.supportHeight} unit="m" value={supportHeightM} onChange={(v) => setField('supportHeightM', v)} step={0.1} min={0.1} />
              <NumberField label={copy.anchorCapacity} unit="kN" value={anchorCapacity} onChange={(v) => setField('anchorCapacity', v)} step={1} min={1} />
            </div>
            <NumberField label={copy.anchorCount} value={anchorCount} onChange={(v) => setField('anchorCount', Math.round(v))} step={1} min={1} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.geq} value={result.geqKn.toFixed(1)} unit="kN" />
              <ResultRow label={copy.alphaMax} value={`${result.alphaEff.toFixed(3)} ${locale === 'en' ? '(incl. site factor)' : '（含场地系数修正）'}`} />
              <ResultRow label={copy.feK} value={result.feK.toFixed(1)} unit="kN" tone="good" />
              <ResultRow label={copy.overturning} value={result.overturning.toFixed(1)} unit="kN·m" />
              <ResultRow label={copy.anchorDemand} value={result.anchorDemand.toFixed(2)} unit="kN" tone={result.ok ? 'good' : 'bad'} />
              <ResultRow label={copy.anchorCapacityLabel} value={result.shearRef.toFixed(2)} unit="kN" />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              {result.ok ? (
                <ResultMessage tone="good">{copy.okMsg}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.failMsg(result.anchorDemand.toFixed(2), result.shearRef.toFixed(2))}</ResultMessage>
              )}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
