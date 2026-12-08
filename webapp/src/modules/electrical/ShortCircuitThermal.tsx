import React, { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

/** 短路热稳定系数 k（A·√s/mm²），依据 GB 50054-2011 附录 A / IEC 60364-4-43 表 43.1 */
const K_TABLE: Record<string, Record<string, number>> = {
  pvc: { copper: 115, aluminum: 76 }, // 初温 30℃、终温 160℃
  xlpe: { copper: 143, aluminum: 94 }, // 初温 30℃、终温 250℃
  bare: { copper: 176, aluminum: 116 }, // 裸导体，终温 300℃
};

const DEFAULTS = {
  material: 'copper' as 'copper' | 'aluminum',
  insulation: 'xlpe' as 'pvc' | 'xlpe' | 'bare',
  ikKa: 10,
  tSec: 0.1,
  section: 25,
  parallelRuns: 1,
};

const COPY = {
  zh: {
    title: '短路电流热稳定校核',
    description:
      '按 GB 50054-2011 / IEC 60364-4-43 的最小允许截面法校核导体在短路持续时间内的热稳定：S ≥ √(I²t)/k。用于确认已选电缆在预期短路电流下不会被烧损，并反算该截面允许的最大短路电流或最长切除时间。',
    note: '短路持续时间 t 应取保护电器全分断时间（含断路器燃弧时间），瞬时保护取 0.1 s、带延时的后备保护取 0.3～0.5 s；并联多根电缆按总截面计，且每根均需满足最小截面。本计算为简化工程估算，正式设计请以现行规范与短路电流计算书为准。',
    groupCable: '导体条件',
    groupFault: '故障条件',
    material: '导体材质',
    materialCu: '铜',
    materialAl: '铝',
    insulation: '绝缘类型 / 允许终温',
    insulationPvc: 'PVC 70℃（终温 160℃）',
    insulationXlpe: 'XLPE / EPR 90℃（终温 250℃）',
    insulationBare: '裸导体（终温 300℃）',
    ikKa: '预期短路电流 Ik',
    ikHelp: '安装点最大三相短路电流（方均根值）',
    tSec: '短路持续时间 t',
    tHelp: '保护电器全分断时间，瞬时保护一般 0.1 s',
    section: '已选导体截面 S',
    sectionHelp: '常用 1.5～400 mm²，请按实际选型填写',
    parallelRuns: '并联根数',
    k: '热稳定系数 k',
    kHelp: '由材质与绝缘允许终温决定',
    i2t: '短路热效应 I²t',
    sMin: '最小允许截面 S_min',
    sEff: '实际总截面 S_eff',
    util: '截面利用率',
    ikMax: '该截面允许最大 Ik',
    tMax: '该截面允许最长 t',
    verdict: '热稳定判定',
    pass: '合格（S_eff ≥ S_min）',
    fail: '不合格（截面不足）',
    okMsg: (s: string, m: string) => `截面满足热稳定要求，最小需要 ${s} mm²，实际 ${m} mm²，此时允许的短路电流可达参考值上限。`,
    failMsg: (s: string, m: string) => `截面不足：需要 ${s} mm²，实际仅 ${m} mm²，应加大截面或缩短保护动作时间（如改用瞬时保护、加装限流器件）。`,
    tHintMsg: (t: string) => `提示：若保护为带延时的后备保护（如 0.5 s），同样截面下允许的短路电流会显著下降，请按实际 t 复核（当前按 ${t} s 计算）。`,
    kpiSM: '最小截面',
    kpiVerdict: '判定',
    kpiIk: '允许最大 Ik',
    overMsg: '短路电流超过该截面允许值，必须加大截面或降低故障切除时间。',
  },
  en: {
    title: 'Short-Circuit Thermal Withstand',
    description:
      'Checks conductor thermal withstand under short-circuit current per GB 50054-2011 / IEC 60364-4-43 (minimum permissible section method): S ≥ √(I²t)/k. Use it to verify a selected cable survives the prospective fault current, and to back-calculate the maximum fault current or longest clearing time the section allows.',
    note: 'Fault duration t should be the total clearing time of the protective device (including arcing); 0.1 s for instantaneous protection, 0.3–0.5 s for time-delayed backup. For parallel cables use the total section, and each run must also satisfy the minimum. Simplified engineering estimate — final design per applicable codes and the short-circuit study.',
    groupCable: 'Conductor',
    groupFault: 'Fault condition',
    material: 'Conductor material',
    materialCu: 'Copper',
    materialAl: 'Aluminium',
    insulation: 'Insulation / final temperature',
    insulationPvc: 'PVC 70℃ (final 160℃)',
    insulationXlpe: 'XLPE / EPR 90℃ (final 250℃)',
    insulationBare: 'Bare conductor (final 300℃)',
    ikKa: 'Prospective fault current Ik',
    ikHelp: 'Maximum three-phase short-circuit current at the installation point (rms)',
    tSec: 'Fault duration t',
    tHelp: 'Total clearing time; 0.1 s for instantaneous protection',
    section: 'Selected section S',
    sectionHelp: 'Typically 1.5–400 mm² — enter the actual selection',
    parallelRuns: 'Parallel runs',
    k: 'Thermal constant k',
    kHelp: 'Determined by material and permitted final temperature',
    i2t: 'Thermal stress I²t',
    sMin: 'Minimum required section S_min',
    sEff: 'Actual total section S_eff',
    util: 'Section utilisation',
    ikMax: 'Max Ik allowed by this section',
    tMax: 'Max t allowed by this section',
    verdict: 'Thermal withstand',
    pass: 'Pass (S_eff ≥ S_min)',
    fail: 'Fail (section too small)',
    okMsg: (s: string, m: string) => `Section meets thermal withstand: ${s} mm² required, ${m} mm² provided.`,
    failMsg: (s: string, m: string) => `Section insufficient: ${s} mm² required, only ${m} mm² provided. Increase the section or shorten the clearing time (instantaneous protection, current-limiting device).`,
    tHintMsg: (t: string) => `Note: a time-delayed backup protection (e.g. 0.5 s) sharply reduces the permissible fault current for the same section — verify with the actual t (currently ${t} s).`,
    kpiSM: 'Min section',
    kpiVerdict: 'Verdict',
    kpiIk: 'Max Ik',
    overMsg: 'Fault current exceeds the section capability — enlarge the conductor or reduce clearing time.',
  },
};

export default function ShortCircuitThermal() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('short-circuit-thermal', DEFAULTS);
  const { material, insulation, ikKa, tSec, section, parallelRuns } = state;

  const result = useMemo(() => {
    const k = K_TABLE[insulation]?.[material] ?? K_TABLE.xlpe.copper;
    const valid =
      Number.isFinite(ikKa) &&
      ikKa > 0 &&
      Number.isFinite(tSec) &&
      tSec > 0 &&
      Number.isFinite(section) &&
      section > 0 &&
      Number.isInteger(parallelRuns) &&
      parallelRuns >= 1;
    if (!valid) return { valid: false as const };

    const ikA = ikKa * 1000;
    const sMin = (ikA * Math.sqrt(tSec)) / k;
    const sEff = section * parallelRuns;
    const util = (sMin / sEff) * 100;
    const ok = sEff >= sMin - 1e-9;
    const i2t = ikA * ikA * tSec;
    const ikMaxKa = (k * sEff) / Math.sqrt(tSec) / 1000;
    const tMax = Math.pow((k * sEff) / ikA, 2);

    return { valid: true as const, k, sMin, sEff, util, ok, i2t, ikMaxKa, tMax };
  }, [material, insulation, ikKa, tSec, section, parallelRuns]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.kpiSM,
          value: result.sMin.toFixed(1),
          unit: 'mm²',
          tone: result.ok ? 'good' : 'bad',
        },
        {
          label: copy.kpiVerdict,
          value: result.ok ? copy.pass : copy.fail,
          tone: result.ok ? 'good' : 'bad',
        },
        {
          label: copy.kpiIk,
          value: result.ikMaxKa.toFixed(1),
          unit: 'kA',
          tone: ikKa <= result.ikMaxKa ? 'good' : 'bad',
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
            <div className="calc-group-label">{copy.groupCable}</div>
            <SelectField
              label={copy.material}
              value={material}
              onChange={(v) => setField('material', v as 'copper' | 'aluminum')}
              options={[
                { value: 'copper', label: copy.materialCu },
                { value: 'aluminum', label: copy.materialAl },
              ]}
            />
            <SelectField
              label={copy.insulation}
              value={insulation}
              onChange={(v) => setField('insulation', v as 'pvc' | 'xlpe' | 'bare')}
              options={[
                { value: 'pvc', label: copy.insulationPvc },
                { value: 'xlpe', label: copy.insulationXlpe },
                { value: 'bare', label: copy.insulationBare },
              ]}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.section}
                unit="mm²"
                value={section}
                onChange={(v) => setField('section', v)}
                step={1}
                min={0.5}
                rangeHint={{ min: 1.5, max: 400, message: copy.sectionHelp }}
              />
              <NumberField
                label={copy.parallelRuns}
                value={parallelRuns}
                onChange={(v) => setField('parallelRuns', Math.round(v))}
                step={1}
                min={1}
              />
            </div>
            <div className="calc-group-label">{copy.groupFault}</div>
            <NumberField
              label={copy.ikKa}
              unit="kA"
              help={copy.ikHelp}
              value={ikKa}
              onChange={(v) => setField('ikKa', v)}
              step={0.5}
              min={0.01}
              rangeHint={{ min: 0.5, max: 80, message: copy.ikHelp }}
            />
            <NumberField
              label={copy.tSec}
              unit="s"
              help={copy.tHelp}
              value={tSec}
              onChange={(v) => setField('tSec', v)}
              step={0.05}
              min={0.005}
              rangeHint={{ min: 0.02, max: 1, message: copy.tHelp }}
            />
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.sMin} value="—" unit="mm²" />
              <ResultMessage tone="bad">{copy.ikHelp}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.k} value={result.k.toFixed(0)} />
              <ResultRow label={copy.i2t} value={(result.i2t / 1e6).toFixed(2)} unit="×10⁶ A²s" />
              <ResultRow label={copy.sMin} value={result.sMin.toFixed(2)} unit="mm²" tone={result.ok ? 'good' : 'bad'} />
              <ResultRow label={copy.sEff} value={result.sEff.toFixed(1)} unit="mm²" />
              <ResultRow label={copy.util} value={result.util.toFixed(1)} unit="%" tone={result.util <= 100 ? 'good' : 'bad'} />
              <ResultRow
                label={copy.ikMax}
                value={result.ikMaxKa.toFixed(1)}
                unit="kA"
                tone={ikKa <= result.ikMaxKa ? 'good' : 'bad'}
              />
              <ResultRow label={copy.tMax} value={result.tMax >= 100 ? '∞' : result.tMax.toFixed(3)} unit={result.tMax >= 100 ? undefined : 's'} />
              <ResultRow
                label={copy.verdict}
                value={result.ok ? copy.pass : copy.fail}
                tone={result.ok ? 'good' : 'bad'}
              />
              {result.ok ? (
                <ResultMessage tone="good">{copy.okMsg(result.sMin.toFixed(1), result.sEff.toFixed(1))}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.failMsg(result.sMin.toFixed(1), result.sEff.toFixed(1))}</ResultMessage>
              )}
              {tSec > 0.3 ? <ResultMessage tone="warn">{copy.tHintMsg(String(tSec))}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
