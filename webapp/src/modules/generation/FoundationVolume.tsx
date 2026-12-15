import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const FOUNDATION_PRESETS = [
  { id: 'ground-pile', zh: '地面独立基础（阶梯式）', en: 'Ground footing (stepped)', kind: 'stepped' as const },
  { id: 'screw-pile', zh: '螺旋桩基混凝土灌芯', en: 'Screw pile grout core', kind: 'pile' as const },
  { id: 'roof-ballast', zh: '屋面配重块', en: 'Roof ballast block', kind: 'ballast' as const },
] as const;

const DEFAULTS = {
  kind: 'stepped' as string,
  baseLength: 1.2,
  baseWidth: 1.2,
  baseHeight: 0.4,
  stepLength: 0.8,
  stepWidth: 0.8,
  stepHeight: 0.35,
  pileDiameter: 0.408,
  pileDepth: 2.2,
  ballastLength: 1.0,
  ballastWidth: 0.5,
  ballastHeight: 0.25,
  count: 100,
  density: 2400,
  wastePct: 3,
};

const COPY = {
  zh: {
    title: '独立基础混凝土方量估算',
    description:
      '按阶梯独立基础、螺旋桩灌芯或屋面配重块三种典型形式，估算单基混凝土方量、总方量与重量，并计入施工损耗系数，给出材料采购量。用于光伏支架基础的方案阶段材料估算。',
    note: '阶梯基按底板 + 台阶两段矩形体积计；螺旋桩灌芯按圆柱体积（桩径×灌深）计；配重块按矩形体积计。混凝土密度默认 2400 kg/m³，损耗率含泵送/洒落与超灌。正式施工图方量须按结构详图（含垫层、杯口、钢筋体积扣除）核算。',
    kindGroup: '基础形式',
    steppedGroup: '阶梯基础尺寸',
    pileGroup: '螺旋桩灌芯参数',
    ballastGroup: '配重块尺寸',
    baseLength: '底板长',
    baseWidth: '底板宽',
    baseHeight: '底板高',
    stepLength: '台阶长',
    stepWidth: '台阶宽',
    stepHeight: '台阶高',
    pileDiameter: '桩外径（灌芯直径）',
    pileDepth: '灌芯深度',
    ballastLength: '配重块长',
    ballastWidth: '配重块宽',
    ballastHeight: '配重块高',
    count: '基础数量',
    density: '混凝土密度',
    wastePct: '施工损耗率',
    singleVol: '单基混凝土方量',
    totalVol: '总混凝土方量（含损耗）',
    singleWeight: '单基重量',
    totalWeight: '总重量（含损耗）',
    ofWhichBase: '其中：底板方量',
    ofWhichStep: '其中：台阶方量',
    okMsg: (v: string) => `共需混凝土约 ${v} m³（含损耗），已按密度折算总重量，可直接用于采购估算。`,
    invalidMsg: '请输入有效正数：各尺寸与数量须大于 0，密度须大于 0，损耗率 0～30%。',
    kpiSingle: '单基方量',
    kpiTotal: '总方量（含损耗）',
    kpiWeight: '总重量',
  },
  en: {
    title: 'Footing Concrete Volume Estimate',
    description:
      'Estimates concrete volume per footing — stepped footing, screw-pile grout core, or roof ballast block — with total volume, weight and a construction waste allowance for procurement at planning stage.',
    note: 'Stepped footings sum base slab + step blocks; screw piles use cylinder volume (diameter × grout depth); ballast blocks are rectangular. Concrete density defaults to 2400 kg/m³; waste covers pump/spillage/over-pour. Final quantities must follow structural drawings (blinding, sockets, rebar deduction).',
    kindGroup: 'Footing type',
    steppedGroup: 'Stepped footing dimensions',
    pileGroup: 'Screw-pile grout parameters',
    ballastGroup: 'Ballast block dimensions',
    baseLength: 'Base slab length',
    baseWidth: 'Base slab width',
    baseHeight: 'Base slab height',
    stepLength: 'Step length',
    stepWidth: 'Step width',
    stepHeight: 'Step height',
    pileDiameter: 'Pile OD (grout core dia.)',
    pileDepth: 'Grout depth',
    ballastLength: 'Block length',
    ballastWidth: 'Block width',
    ballastHeight: 'Block height',
    count: 'Footing count',
    density: 'Concrete density',
    wastePct: 'Waste allowance',
    singleVol: 'Volume per footing',
    totalVol: 'Total concrete (incl. waste)',
    singleWeight: 'Weight per footing',
    totalWeight: 'Total weight (incl. waste)',
    ofWhichBase: 'of which: base slab',
    ofWhichStep: 'of which: step block',
    okMsg: (v: string) => `Concrete required: about ${v} m³ including waste; total weight has been converted from density for procurement.`,
    invalidMsg: 'Enter positive values: all dimensions and count > 0, density > 0, waste 0–30%.',
    kpiSingle: 'Per footing',
    kpiTotal: 'Total (incl. waste)',
    kpiWeight: 'Total weight',
  },
};

export interface FoundationVolumeParams {
  kind: string;
  baseLength: number;
  baseWidth: number;
  baseHeight: number;
  stepLength: number;
  stepWidth: number;
  stepHeight: number;
  pileDiameter: number;
  pileDepth: number;
  ballastLength: number;
  ballastWidth: number;
  ballastHeight: number;
  count: number;
  density: number;
  wastePct: number;
}

/** 基础混凝土方量（纯函数）：阶梯式 = 底板+台阶；桩灌芯 = π(d/2)²·L；配重块 = 长×宽×高 */
export function computeFoundationVolume(p: FoundationVolumeParams) {
  const {
    kind, baseLength, baseWidth, baseHeight, stepLength, stepWidth, stepHeight,
    pileDiameter, pileDepth, ballastLength, ballastWidth, ballastHeight,
    count, density, wastePct,
  } = p;
  const positive = (v: number) => Number.isFinite(v) && v > 0;

  const kindValid =
    kind === 'stepped'
      ? [baseLength, baseWidth, baseHeight, stepLength, stepWidth, stepHeight].every(positive)
      : kind === 'pile'
        ? [pileDiameter, pileDepth].every(positive)
        : kind === 'ballast'
          ? [ballastLength, ballastWidth, ballastHeight].every(positive)
          : false;

  const valid =
    kindValid &&
    positive(count) &&
    positive(density) &&
    Number.isFinite(wastePct) && wastePct >= 0 && wastePct <= 30;
  if (!valid) return null;

  let singleVol = 0;
  let baseVol = 0;
  let stepVol = 0;
  if (kind === 'stepped') {
    baseVol = baseLength * baseWidth * baseHeight;
    stepVol = stepLength * stepWidth * stepHeight;
    singleVol = baseVol + stepVol;
  } else if (kind === 'pile') {
    singleVol = Math.PI * Math.pow(pileDiameter / 2, 2) * pileDepth;
  } else {
    singleVol = ballastLength * ballastWidth * ballastHeight;
  }

  const n = Math.round(count);
  const wasteFactor = 1 + wastePct / 100;
  const totalVol = singleVol * n * wasteFactor;
  const singleWeight = singleVol * density;
  const totalWeight = totalVol * density;

  return { singleVol, totalVol, singleWeight, totalWeight, baseVol, stepVol, n };
}

export default function FoundationVolume() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('foundation-volume', DEFAULTS);
  const {
    kind, baseLength, baseWidth, baseHeight, stepLength, stepWidth, stepHeight,
    pileDiameter, pileDepth, ballastLength, ballastWidth, ballastHeight,
    count, density, wastePct,
  } = state;

  const result = useMemo(
    () =>
      computeFoundationVolume({
        kind, baseLength, baseWidth, baseHeight, stepLength, stepWidth, stepHeight,
        pileDiameter, pileDepth, ballastLength, ballastWidth, ballastHeight,
        count, density, wastePct,
      }),
    [kind, baseLength, baseWidth, baseHeight, stepLength, stepWidth, stepHeight, pileDiameter, pileDepth, ballastLength, ballastWidth, ballastHeight, count, density, wastePct],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiSingle, value: result.singleVol.toFixed(3), unit: 'm³', tone: 'good' },
        { label: copy.kpiTotal, value: result.totalVol.toFixed(1), unit: 'm³' },
        { label: copy.kpiWeight, value: (result.totalWeight / 1000).toFixed(1), unit: 't' },
      ]
    : [{ label: copy.kpiSingle, value: '—', unit: 'm³', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.kindGroup}</div>
            <SelectField
              label={copy.kindGroup}
              value={kind}
              onChange={(v) => setField('kind', v)}
              options={FOUNDATION_PRESETS.map((f) => ({ value: f.kind, label: locale === 'en' ? f.en : f.zh }))}
            />
            {kind === 'stepped' ? (
              <>
                <div className="calc-group-label">{copy.steppedGroup}</div>
                <div className="calc-row-3col">
                  <NumberField label={copy.baseLength} unit="m" value={baseLength} onChange={(v) => setField('baseLength', v)} step={0.1} min={0.1} />
                  <NumberField label={copy.baseWidth} unit="m" value={baseWidth} onChange={(v) => setField('baseWidth', v)} step={0.1} min={0.1} />
                  <NumberField label={copy.baseHeight} unit="m" value={baseHeight} onChange={(v) => setField('baseHeight', v)} step={0.05} min={0.05} />
                </div>
                <div className="calc-row-3col">
                  <NumberField label={copy.stepLength} unit="m" value={stepLength} onChange={(v) => setField('stepLength', v)} step={0.1} min={0.1} />
                  <NumberField label={copy.stepWidth} unit="m" value={stepWidth} onChange={(v) => setField('stepWidth', v)} step={0.1} min={0.1} />
                  <NumberField label={copy.stepHeight} unit="m" value={stepHeight} onChange={(v) => setField('stepHeight', v)} step={0.05} min={0.05} />
                </div>
              </>
            ) : kind === 'pile' ? (
              <>
                <div className="calc-group-label">{copy.pileGroup}</div>
                <div className="calc-row-2col">
                  <NumberField label={copy.pileDiameter} unit="m" value={pileDiameter} onChange={(v) => setField('pileDiameter', v)} step={0.01} min={0.05} />
                  <NumberField label={copy.pileDepth} unit="m" value={pileDepth} onChange={(v) => setField('pileDepth', v)} step={0.1} min={0.1} />
                </div>
              </>
            ) : (
              <>
                <div className="calc-group-label">{copy.ballastGroup}</div>
                <div className="calc-row-3col">
                  <NumberField label={copy.ballastLength} unit="m" value={ballastLength} onChange={(v) => setField('ballastLength', v)} step={0.05} min={0.05} />
                  <NumberField label={copy.ballastWidth} unit="m" value={ballastWidth} onChange={(v) => setField('ballastWidth', v)} step={0.05} min={0.05} />
                  <NumberField label={copy.ballastHeight} unit="m" value={ballastHeight} onChange={(v) => setField('ballastHeight', v)} step={0.05} min={0.05} />
                </div>
              </>
            )}
            <div className="calc-row-2col">
              <NumberField label={copy.count} value={count} onChange={(v) => setField('count', v)} step={1} min={1} />
              <NumberField label={copy.density} unit="kg/m³" value={density} onChange={(v) => setField('density', v)} step={50} min={100} />
            </div>
            <NumberField label={copy.wastePct} unit="%" value={wastePct} onChange={(v) => setField('wastePct', v)} step={0.5} min={0} max={30} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.singleVol} value={result.singleVol.toFixed(3)} unit="m³" tone="good" />
              {kind === 'stepped' ? (
                <>
                  <ResultRow label={copy.ofWhichBase} value={result.baseVol.toFixed(3)} unit="m³" />
                  <ResultRow label={copy.ofWhichStep} value={result.stepVol.toFixed(3)} unit="m³" />
                </>
              ) : null}
              <ResultRow label={copy.totalVol} value={result.totalVol.toFixed(2)} unit="m³" />
              <ResultRow label={copy.singleWeight} value={(result.singleWeight / 1000).toFixed(3)} unit="t" />
              <ResultRow label={copy.totalWeight} value={(result.totalWeight / 1000).toFixed(2)} unit="t" />
              <ResultMessage tone="good">{copy.okMsg(result.totalVol.toFixed(1))}</ResultMessage>
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
