import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

/** 均布荷载等跨连续梁系数（三弯矩方程解）：[支座弯矩系数, 跨中弯矩系数, 挠度系数] */
const SPAN_COEFF: Record<string, { mB: number; mS: number; defl: number; rEdge: number; rMid: number }> = {
  '2': { mB: 0.125, mS: 0.0703, defl: 0.00521, rEdge: 0.375, rMid: 1.25 },
  '3': { mB: 0.1, mS: 0.08, defl: 0.00677, rEdge: 0.4, rMid: 1.1 },
  '4': { mB: 0.107, mS: 0.077, defl: 0.00632, rEdge: 0.4, rMid: 1.1 },
  '5': { mB: 0.105, mS: 0.078, defl: 0.00645, rEdge: 0.4, rMid: 1.1 },
  '6': { mB: 0.105, mS: 0.078, defl: 0.00646, rEdge: 0.4, rMid: 1.1 },
};

const GRADE_SIGMA: Record<string, number> = {
  Q235: 215,
  Q355: 305,
  Q390: 345,
  '6063-T5': 85.5,
  '6063-T6': 110,
};

const DEFAULTS = {
  spans: '3',
  spanM: 6,
  qKnM: 1.2,
  iCm4: 500,
  wCm3: 60,
  eGpa: 206,
  material: 'Q235',
  deflLimit: '200',
};

const COPY = {
  zh: {
    title: '多跨连续檩条（3～6 跨）验算',
    description:
      '按三弯矩方程解出的等跨连续梁系数，计算多跨连续檩条的支座与跨中弯矩、支座反力、挠度与挠跨比，并与允许值比较；同时给出拉条（撑杆）布置建议。用于彩钢屋面长向连续檩条的整体验算，补充简支梁算法在连续多跨工况下的不足。',
    note: '按等跨、等截面、均布荷载、各跨同时满载考虑，不含活荷载不利布置（隔跨加载）、风吸工况下的下翼缘受压与畸变屈曲、多跨连续檩条支座处的负弯矩稳定问题。验算结果偏于不保守的场合（如隔跨堆载、单坡积雪）请按最不利工况单独复核。',
    groupGeom: '几何与荷载',
    groupSection: '截面参数',
    groupLimit: '允许值',
    spans: '跨数',
    spanM: '单跨跨度 L',
    qKnM: '均布线荷载 q',
    qHelp: '由檩条计算模块的标准值或设计值传入，注意与分项系数口径一致',
    iCm4: '截面惯性矩 Ix',
    wCm3: '截面模量 Wx',
    eGpa: '弹性模量 E',
    material: '钢材/型材牌号',
    deflLimit: '允许挠跨比',
    mB: '支座负弯矩 M_B',
    mS: '跨中正弯矩 M_span',
    sigma: '最大弯曲应力 σ',
    sigmaAllow: '材料抗弯强度设计值',
    defl: '最大挠度 δ',
    deflRatio: '实际挠跨比',
    rEdge: '边支座反力',
    rMid: '中间支座反力',
    verdict: '验算结论',
    pass: '满足',
    fail: '不满足',
    invalidMsg: '请输入有效正数：跨度、荷载、截面惯性矩 Ix、截面模量 Wx 与弹性模量 E 均须大于 0。',
    okMsg: (s: string, d: string) => `最大应力 ${s} MPa、挠跨比 ${d}，均在允许范围内。`,
    stressMsg: (s: string, a: string) => `弯曲应力 ${s} MPa 超过设计值 ${a} MPa，应加大截面或减小跨度。`,
    deflMsg: (d: string, l: string) => `挠跨比 ${d} 超过允许值 ${l}，应加大截面惯性矩或减小檩条跨度。`,
    braceMsg: '拉条建议：跨数 ≥3 且跨度 >4 m 时，宜在跨中设 1 道拉条；风吸工况下上翼缘受拉、下翼缘受压，需增设下翼缘拉条或撑杆以约束侧向失稳。',
    braceShortMsg: '跨度较小、跨数不多，可按常规设置檩托与端部连接；仍建议按 GB 51022 复核风吸工况下的下翼缘稳定。',
    kpiSigma: '最大应力',
    kpiDefl: '挠跨比',
    kpiVerdict: '结论',
  },
  en: {
    title: 'Multi-span Continuous Purlin (3–6 spans)',
    description:
      'Uses equal-span continuous beam coefficients (three-moment equation) to compute support and mid-span moments, reactions, deflection and span-deflection ratio, compares with allowable values, and suggests sag rod / brace layout. Complements the simple-span method for long continuous purlins on steel roofs.',
    note: 'Assumes equal spans, uniform section, uniform load, all spans fully loaded. Does not cover unfavourable load patterns (alternate span loading), wind uplift with bottom-flange compression / distortional buckling, or negative-moment stability at interior supports. Re-check the governing case separately for alternate-span stacking or single-slope snow.',
    groupGeom: 'Geometry & load',
    groupSection: 'Section',
    groupLimit: 'Allowables',
    spans: 'Number of spans',
    spanM: 'Span L',
    qKnM: 'Uniform line load q',
    qHelp: 'Pass characteristic or design value from the purlin module — keep partial-factor basis consistent',
    iCm4: 'Moment of inertia Ix',
    wCm3: 'Section modulus Wx',
    eGpa: 'Elastic modulus E',
    material: 'Material grade',
    deflLimit: 'Allowable span/deflection',
    mB: 'Support moment M_B',
    mS: 'Mid-span moment M_span',
    sigma: 'Max bending stress σ',
    sigmaAllow: 'Material design bending strength',
    defl: 'Max deflection δ',
    deflRatio: 'Actual span/deflection',
    rEdge: 'Edge reaction',
    rMid: 'Interior reaction',
    verdict: 'Check result',
    pass: 'Pass',
    fail: 'Fail',
    invalidMsg: 'Enter valid positive numbers: span, line load, inertia Ix, modulus Wx and elastic modulus E must all be > 0.',
    okMsg: (s: string, d: string) => `Max stress ${s} MPa, span/deflection ${d} — both within limits.`,
    stressMsg: (s: string, a: string) => `Bending stress ${s} MPa exceeds the design value ${a} MPa — enlarge the section or reduce the span.`,
    deflMsg: (d: string, l: string) => `Span/deflection ${d} exceeds the allowable ${l} — increase the moment of inertia or reduce the span.`,
    braceMsg: 'Bracing: for ≥3 spans and spans >4 m, provide one sag rod at mid-span; under wind uplift the bottom flange is in compression and needs bottom-flange bracing or struts against lateral buckling.',
    braceShortMsg: 'Short spans and few spans — standard cleats and end connections suffice; still verify bottom-flange stability under uplift per GB 51022.',
    kpiSigma: 'Max stress',
    kpiDefl: 'Span/defl.',
    kpiVerdict: 'Result',
  },
};

export interface PurlinMultispanParams {
  spans: string;
  spanM: number;
  qKnM: number;
  iCm4: number;
  wCm3: number;
  eGpa: number;
  material?: string;
  deflLimit: string;
}

/** 多跨连续檩条三弯矩法验算（纯函数） */
export function computePurlinMultispan(p: PurlinMultispanParams) {
  const { spans, spanM, qKnM, iCm4, wCm3, eGpa, deflLimit } = p;
  const material = p.material ?? 'Q235';
  const valid =
    Number.isFinite(spanM) &&
    spanM > 0 &&
    Number.isFinite(qKnM) &&
    qKnM > 0 &&
    Number.isFinite(iCm4) &&
    iCm4 > 0 &&
    Number.isFinite(wCm3) &&
    wCm3 > 0 &&
    Number.isFinite(eGpa) &&
    eGpa > 0;
  if (!valid) return { valid: false as const };

  const c = SPAN_COEFF[spans] ?? SPAN_COEFF['3'];
  const mB = c.mB * qKnM * spanM * spanM; // kN·m
  const mS = c.mS * qKnM * spanM * spanM;
  const mMax = Math.max(mB, mS);
  const sigma = (mMax * 1000) / wCm3; // MPa (kN·m → N·mm /(cm³→mm³))
  // δ = coeff × q(N/mm) × L(mm)^4 / (E(MPa) × I(mm⁴))
  const defl = (c.defl * qKnM * Math.pow(spanM * 1000, 4)) / (eGpa * 1000 * iCm4 * 1e4);
  const limitRatio = Number(deflLimit) || 200;
  const deflAllow = (spanM * 1000) / limitRatio;
  const deflRatio = defl > 0 ? (spanM * 1000) / defl : Infinity;
  const rEdge = c.rEdge * qKnM * spanM;
  const rMid = c.rMid * qKnM * spanM;

  const sigmaAllow = GRADE_SIGMA[material] ?? 215;
  const okStress = sigma <= sigmaAllow;
  const okDefl = defl <= deflAllow;

  return {
    valid: true as const,
    mB,
    mS,
    sigma,
    sigmaAllow,
    defl,
    deflAllow,
    deflRatio,
    limitRatio,
    rEdge,
    rMid,
    okStress,
    okDefl,
    ok: okStress && okDefl,
  };
}

export default function PurlinMultispan() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const L = (zh: string, en: string) => (locale === 'zh' ? zh : en);
  const { state, setField, reset } = useCalcState('purlin-multispan', DEFAULTS);
  const { spans, spanM, qKnM, iCm4, wCm3, eGpa, material, deflLimit } = state;

  const result = useMemo(
    () => computePurlinMultispan({ spans, spanM, qKnM, iCm4, wCm3, eGpa, material, deflLimit }),
    [spans, spanM, qKnM, iCm4, wCm3, eGpa, material, deflLimit],
  );

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.kpiSigma,
          value: result.sigma.toFixed(1),
          unit: 'MPa',
          tone: result.okStress ? 'good' : 'bad',
        },
        {
          label: copy.kpiDefl,
          value: Number.isFinite(result.deflRatio) ? `L/${Math.round(result.deflRatio)}` : '—',
          tone: result.okDefl ? 'good' : 'bad',
        },
        { label: copy.kpiVerdict, value: result.ok ? copy.pass : copy.fail, tone: result.ok ? 'good' : 'bad' },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupGeom}</div>
            <SelectField
              label={copy.spans}
              value={spans}
              onChange={(v) => setField('spans', v)}
              options={[
                { value: '2', label: L('2 跨', '2 spans') },
                { value: '3', label: L('3 跨', '3 spans') },
                { value: '4', label: L('4 跨', '4 spans') },
                { value: '5', label: L('5 跨', '5 spans') },
                { value: '6', label: L('6 跨及以上', '6+ spans') },
              ]}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.spanM} unit="m" value={spanM} onChange={(v) => setField('spanM', v)} step={0.1} min={0.5} />
              <NumberField
                label={copy.qKnM}
                unit="kN/m"
                help={copy.qHelp}
                value={qKnM}
                onChange={(v) => setField('qKnM', v)}
                step={0.05}
                min={0.01}
              />
            </div>
            <div className="calc-group-label">{copy.groupSection}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.iCm4} unit="cm⁴" value={iCm4} onChange={(v) => setField('iCm4', v)} step={10} min={1} />
              <NumberField label={copy.wCm3} unit="cm³" value={wCm3} onChange={(v) => setField('wCm3', v)} step={1} min={1} />
            </div>
            <div className="calc-group-label">{copy.groupLimit}</div>
            <div className="calc-row-2col">
              <SelectField
                label={copy.material}
                value={material}
                onChange={(v) => {
                  setField('material', v);
                  setField('eGpa', v.startsWith('6063') ? 70 : 206);
                }}
                options={[
                  { value: 'Q235', label: 'Q235 (215 MPa, E=206)' },
                  { value: 'Q355', label: 'Q355 (305 MPa, E=206)' },
                  { value: 'Q390', label: 'Q390 (345 MPa, E=206)' },
                  { value: '6063-T5', label: '6063-T5 (85.5 MPa, E=70)' },
                  { value: '6063-T6', label: '6063-T6 (110 MPa, E=70)' },
                ]}
              />
              <NumberField label={copy.eGpa} unit="GPa" value={eGpa} onChange={(v) => setField('eGpa', v)} step={1} min={10} />
            </div>
            <SelectField
              label={copy.deflLimit}
              value={deflLimit}
              onChange={(v) => setField('deflLimit', v)}
              options={[
                { value: '150', label: L('L/150（屋面檩条常用）', 'L/150 (typical roof purlin)') },
                { value: '200', label: L('L/200（较严）', 'L/200 (stricter)') },
                { value: '250', label: L('L/250（严格）', 'L/250 (strict)') },
              ]}
            />
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.sigma} value="—" unit="MPa" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.mB} value={result.mB.toFixed(2)} unit="kN·m" />
              <ResultRow label={copy.mS} value={result.mS.toFixed(2)} unit="kN·m" />
              <ResultRow
                label={copy.sigma}
                value={result.sigma.toFixed(1)}
                unit="MPa"
                tone={result.okStress ? 'good' : 'bad'}
              />
              <ResultRow label={copy.sigmaAllow} value={String(result.sigmaAllow)} unit="MPa" />
              <ResultRow label={copy.defl} value={(result.defl).toFixed(1)} unit="mm" tone={result.okDefl ? 'good' : 'bad'} />
              <ResultRow
                label={copy.deflRatio}
                value={Number.isFinite(result.deflRatio) ? `L/${Math.round(result.deflRatio)}` : '—'}
                tone={result.okDefl ? 'good' : 'warn'}
              />
              <ResultRow label={copy.rEdge} value={result.rEdge.toFixed(2)} unit="kN" />
              <ResultRow label={copy.rMid} value={result.rMid.toFixed(2)} unit="kN" />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              {result.ok ? (
                <ResultMessage tone="good">{copy.okMsg(result.sigma.toFixed(1), `L/${Math.round(result.deflRatio)}`)}</ResultMessage>
              ) : null}
              {!result.okStress ? (
                <ResultMessage tone="bad">{copy.stressMsg(result.sigma.toFixed(1), String(result.sigmaAllow))}</ResultMessage>
              ) : null}
              {!result.okDefl ? (
                <ResultMessage tone="bad">{copy.deflMsg(`L/${Math.round(result.deflRatio)}`, `L/${result.limitRatio}`)}</ResultMessage>
              ) : null}
              <ResultMessage tone={Number(spans) >= 3 && spanM > 4 ? 'warn' : 'good'}>
                {Number(spans) >= 3 && spanM > 4 ? copy.braceMsg : copy.braceShortMsg}
              </ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}
