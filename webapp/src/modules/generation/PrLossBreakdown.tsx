import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';
import { UNITS } from '../../components/units';

const DEFAULTS = {
  capacityKwp: 1000,
  peakHours: 1350,
  tempLoss: 3,
  dirtLoss: 2,
  mismatchLoss: 1,
  dcCableLoss: 1,
  acCableLoss: 0.5,
  trafoLoss: 1,
  availabilityLoss: 1,
  shadingLoss: 1,
  inverterEff: 98.5,
  firstYearDeg: 2,
};

const COPY = {
  zh: {
    title: '系统 PR 分项损耗与发电量',
    description:
      '把系统效率 PR 拆成温度、灰尘、失配、直流线损、交流线损、变压器、可用率、遮挡与逆变器效率逐项计入，输出合成 PR、首年发电量与各项损耗贡献排序。相比直接填一个 PR 值，可用于定位"该优化哪一项"与向客户解释效率构成。',
    note: '各项损耗按串联相乘（PR = Π(1−Li) × η_inv × (1−首年衰减)），适用于方案阶段估算。温度损耗应按当地月均气温与组件温度系数估算，本工具取年综合值；灰尘与遮挡损耗随清洗周期、周边环境波动较大，建议按同类电站实测值校准。',
    groupBase: '基础条件',
    groupLoss: '分项损耗',
    capacityKwp: '装机容量',
    pullCapacity: '从「场地布置容量估算」获取装机',
    peakHours: '年等效峰值日照小时',
    peakHoursHelp: '年水平面总辐照 ÷ 1000',
    tempLoss: '温度损耗',
    dirtLoss: '灰尘 / 污染损耗',
    mismatchLoss: '组件失配损耗',
    dcCableLoss: '直流线损',
    acCableLoss: '交流线损',
    trafoLoss: '变压器损耗',
    availabilityLoss: '可用率损耗',
    shadingLoss: '遮挡损耗',
    inverterEff: '逆变器效率',
    firstYearDeg: '首年衰减（LID/LeTID）',
    pr: '系统效率 PR',
    energy: '首年发电量',
    yieldPerKwp: '单位装机发电量',
    nominalYield: '额定单位产出（未扣首年衰减，供现金流取用）',
    biggest: '最大损耗项',
    verdict: 'PR 水平评价',
    good: '优良（≥82%）',
    normal: '一般（78%～82%）',
    low: '偏低（<78%）',
    okMsg: (pr: string, e: string) => `合成 PR = ${pr}%，首年发电量 ${e} kWh。`,
    lowMsg: (name: string, v: string) => `PR 偏低，主要损耗项为「${name}」(${v}%)，建议优先排查该项（清洗周期、线径、遮挡、变压器选型）。`,
    highMsg: 'PR 高于 86% 属偏乐观，请核对温度损耗与灰尘损耗是否按当地实际取值（尤其高温、多尘地区难以达到）。',
    kpiPr: 'PR',
    kpiEnergy: '首年发电量',
    kpiYield: '单位发电量',
  },
  en: {
    title: 'System PR Loss Breakdown & Yield',
    description:
      'Breaks the performance ratio into temperature, soiling, mismatch, DC/AC wiring, transformer, availability, shading and inverter efficiency, then outputs the combined PR, first-year yield and a ranking of loss contributors — useful for targeting optimisation and explaining efficiency to customers.',
    note: 'Losses are combined multiplicatively (PR = Π(1−Li) × η_inv × (1−first-year degradation)), suitable for concept-stage estimates. Temperature loss should reflect local monthly temperature and the module coefficient; soiling and shading vary widely — calibrate against measurements from similar plants.',
    groupBase: 'Basis',
    groupLoss: 'Loss components',
    capacityKwp: 'DC capacity',
    pullCapacity: 'Pull capacity from Site Layout Capacity',
    peakHours: 'Annual peak sun hours',
    peakHoursHelp: 'Annual global horizontal irradiation ÷ 1000',
    tempLoss: 'Temperature loss',
    dirtLoss: 'Soiling loss',
    mismatchLoss: 'Mismatch loss',
    dcCableLoss: 'DC wiring loss',
    acCableLoss: 'AC wiring loss',
    trafoLoss: 'Transformer loss',
    availabilityLoss: 'Availability loss',
    shadingLoss: 'Shading loss',
    inverterEff: 'Inverter efficiency',
    firstYearDeg: 'First-year degradation (LID/LeTID)',
    pr: 'Performance ratio PR',
    energy: 'First-year yield',
    yieldPerKwp: 'Yield per kWp',
    nominalYield: 'Nominal rating (before year-1 degradation, for cash-flow)',
    biggest: 'Largest loss',
    verdict: 'PR level',
    good: 'Good (≥82%)',
    normal: 'Fair (78–82%)',
    low: 'Low (<78%)',
    okMsg: (pr: string, e: string) => `Combined PR = ${pr}%, first-year yield ${e} kWh.`,
    lowMsg: (name: string, v: string) => `PR is low; the dominant loss is "${name}" (${v}%) — check cleaning cycle, cable sizing, shading and transformer selection first.`,
    highMsg: 'A PR above 86% is optimistic — verify temperature and soiling losses against local conditions (hard to reach in hot, dusty regions).',
    kpiPr: 'PR',
    kpiEnergy: 'Year-1 yield',
    kpiYield: 'Yield/kWp',
  },
};

export default function PrLossBreakdown() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const u = UNITS[locale];
  const { state, setField, reset } = useCalcState('pr-loss-breakdown', DEFAULTS);
  const { values } = useSharedValues();
  const {
    capacityKwp,
    peakHours,
    tempLoss,
    dirtLoss,
    mismatchLoss,
    dcCableLoss,
    acCableLoss,
    trafoLoss,
    availabilityLoss,
    shadingLoss,
    inverterEff,
    firstYearDeg,
  } = state;

  const result = useMemo(() => {
    const items = [
      { key: 'temp', name: copy.tempLoss, v: tempLoss },
      { key: 'dirt', name: copy.dirtLoss, v: dirtLoss },
      { key: 'mismatch', name: copy.mismatchLoss, v: mismatchLoss },
      { key: 'dc', name: copy.dcCableLoss, v: dcCableLoss },
      { key: 'ac', name: copy.acCableLoss, v: acCableLoss },
      { key: 'trafo', name: copy.trafoLoss, v: trafoLoss },
      { key: 'avail', name: copy.availabilityLoss, v: availabilityLoss },
      { key: 'shade', name: copy.shadingLoss, v: shadingLoss },
    ];
    const valid =
      Number.isFinite(capacityKwp) &&
      capacityKwp > 0 &&
      Number.isFinite(peakHours) &&
      peakHours > 0 &&
      items.every((i) => Number.isFinite(i.v) && i.v >= 0 && i.v < 100) &&
      Number.isFinite(inverterEff) &&
      inverterEff > 0 &&
      inverterEff <= 100 &&
      Number.isFinite(firstYearDeg) &&
      firstYearDeg >= 0 &&
      firstYearDeg < 100;
    if (!valid) return { valid: false as const };

    let prNominal = 1;
    items.forEach((i) => {
      prNominal *= 1 - i.v / 100;
    });
    prNominal *= inverterEff / 100;
    // PR 口径（IEC 61724）：PR 本身不含衰减；首年实际产出才乘 (1−d1)。
    // nominalYieldPerKwp 为未扣衰减的额定值，供 CashflowIrr 直接取用，避免重复扣首年衰减。
    const pr = prNominal * (1 - firstYearDeg / 100);

    const energy = capacityKwp * peakHours * pr;
    const yieldPerKwp = peakHours * pr;
    const nominalYieldPerKwp = peakHours * prNominal;
    const sorted = [...items].sort((a, b) => b.v - a.v);
    const biggest = sorted[0];
    const prPct = pr * 100;
    const level: 'good' | 'normal' | 'low' = prPct >= 82 ? 'good' : prPct >= 78 ? 'normal' : 'low';

    return { valid: true as const, items, pr: prPct, energy, yieldPerKwp, nominalYieldPerKwp, biggest, level };
  }, [
    capacityKwp,
    peakHours,
    tempLoss,
    dirtLoss,
    mismatchLoss,
    dcCableLoss,
    acCableLoss,
    trafoLoss,
    availabilityLoss,
    shadingLoss,
    inverterEff,
    firstYearDeg,
    copy,
  ]);

  const { setValue } = useSharedValues();
  useEffect(() => {
    setValue('nominalYieldPerKwp', result.valid ? result.nominalYieldPerKwp : null);
  }, [result, setValue]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.kpiPr,
          value: result.pr.toFixed(1),
          unit: '%',
          tone: result.level === 'good' ? 'good' : result.level === 'normal' ? 'warn' : 'bad',
        },
        { label: copy.kpiEnergy, value: Math.round(result.energy).toLocaleString(), unit: locale === 'zh' ? 'kWh/年' : 'kWh/yr' },
        { label: copy.kpiYield, value: result.yieldPerKwp.toFixed(0), unit: 'kWh/kWp' },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupBase}</div>
            <NumberField
              label={copy.capacityKwp}
              unit="kWp"
              value={capacityKwp}
              onChange={(v) => setField('capacityKwp', v)}
              step={10}
              min={0.1}
            />
            <PullValueButton
              label={copy.pullCapacity}
              value={values.plantCapacityKw}
              onPull={(v) => setField('capacityKwp', v)}
              formatValue={(v) => v.toFixed(0)}
            />
            <NumberField
              label={copy.peakHours}
              unit="h"
              help={copy.peakHoursHelp}
              value={peakHours}
              onChange={(v) => setField('peakHours', v)}
              step={10}
              min={100}
              rangeHint={{ min: 800, max: 2200, message: copy.peakHoursHelp }}
            />
            <div className="calc-group-label">{copy.groupLoss}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.tempLoss} unit="%" value={tempLoss} onChange={(v) => setField('tempLoss', v)} step={0.5} min={0} />
              <NumberField label={copy.dirtLoss} unit="%" value={dirtLoss} onChange={(v) => setField('dirtLoss', v)} step={0.5} min={0} />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.mismatchLoss}
                unit="%"
                value={mismatchLoss}
                onChange={(v) => setField('mismatchLoss', v)}
                step={0.5}
                min={0}
              />
              <NumberField
                label={copy.dcCableLoss}
                unit="%"
                value={dcCableLoss}
                onChange={(v) => setField('dcCableLoss', v)}
                step={0.1}
                min={0}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.acCableLoss}
                unit="%"
                value={acCableLoss}
                onChange={(v) => setField('acCableLoss', v)}
                step={0.1}
                min={0}
              />
              <NumberField label={copy.trafoLoss} unit="%" value={trafoLoss} onChange={(v) => setField('trafoLoss', v)} step={0.1} min={0} />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.availabilityLoss}
                unit="%"
                value={availabilityLoss}
                onChange={(v) => setField('availabilityLoss', v)}
                step={0.5}
                min={0}
              />
              <NumberField label={copy.shadingLoss} unit="%" value={shadingLoss} onChange={(v) => setField('shadingLoss', v)} step={0.5} min={0} />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.inverterEff}
                unit="%"
                value={inverterEff}
                onChange={(v) => setField('inverterEff', v)}
                step={0.1}
                min={80}
                max={100}
              />
              <NumberField
                label={copy.firstYearDeg}
                unit="%"
                value={firstYearDeg}
                onChange={(v) => setField('firstYearDeg', v)}
                step={0.1}
                min={0}
                max={10}
              />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.pr} value="—" unit="%" />
              <ResultMessage tone="bad">{copy.peakHoursHelp}</ResultMessage>
            </>
          ) : (
            <>
              {result.items.map((i) => (
                <ResultRow key={i.key} label={i.name} value={i.v.toFixed(1)} unit="%" />
              ))}
              <ResultRow label={copy.inverterEff} value={inverterEff.toFixed(1)} unit="%" />
              <ResultRow label={copy.firstYearDeg} value={firstYearDeg.toFixed(1)} unit="%" />
              <ResultRow
                label={copy.pr}
                value={result.pr.toFixed(1)}
                unit="%"
                tone={result.level === 'good' ? 'good' : result.level === 'normal' ? 'warn' : 'bad'}
              />
              <ResultRow label={copy.energy} value={Math.round(result.energy).toLocaleString()} unit={u.kwhYear} tone="good" />
              <ResultRow label={copy.yieldPerKwp} value={result.yieldPerKwp.toFixed(0)} unit="kWh/kWp" />
              <ResultRow label={copy.nominalYield} value={result.nominalYieldPerKwp.toFixed(0)} unit="kWh/kWp" tone="good" />
              <ResultRow label={copy.biggest} value={`${result.biggest.name} ${result.biggest.v.toFixed(1)}%`} />
              <ResultRow
                label={copy.verdict}
                value={result.level === 'good' ? copy.good : result.level === 'normal' ? copy.normal : copy.low}
                tone={result.level === 'good' ? 'good' : result.level === 'normal' ? 'warn' : 'bad'}
              />
              <ResultMessage tone="good">{copy.okMsg(result.pr.toFixed(1), Math.round(result.energy).toLocaleString())}</ResultMessage>
              {result.level === 'low' ? (
                <ResultMessage tone="bad">{copy.lowMsg(result.biggest.name, result.biggest.v.toFixed(1))}</ResultMessage>
              ) : null}
              {result.pr > 86 ? <ResultMessage tone="warn">{copy.highMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
