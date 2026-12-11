import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  capacityKwh: 1000,
  dischargeHours: 2,
  singlePcsKw: 250,
  overloadPct: 110,
  gridLimitKw: 0,
  dodPct: 90,
};

const COPY = {
  zh: {
    title: '储能 PCS 功率选型',
    description:
      '按目标放电时长与功率能量比选 PCS 单机容量与并机台数，校核过载能力、电网并网点容量约束与直流侧倍率。用于工商业储能的 PCS 配置与并网容量申报。',
    note: '所需总功率 P = E / t_dis（受 DoD 与效率约束时按可用能量折算）；台数按单机容量向上取整并留一台备用可选。电网限额为并网点合同容量，超限须配合限功率或扩容。',
    groupBatt: '电池侧',
    groupPcs: 'PCS 配置',
    capacity: '额定容量',
    dischargeHours: '目标放电时长（满功率）',
    dod: '可用放电深度',
    singlePcs: '单台 PCS 额定功率',
    overload: 'PCS 短时过载能力',
    gridLimit: '并网点合同容量限额（0=不限）',
    requiredPower: '所需总功率',
    powerRatio: '功率能量比 C 比率（1/h）',
    unitCount: 'PCS 并机台数（向上取整）',
    installedPower: '实际装机总功率',
    actualHours: '实际满功率放电时长',
    overloadHeadroom: '过载裕度（vs 所需）',
    gridOk: '并网容量校核',
    pass: '满足',
    fail: '超限',
    okMsg: (n: string) => `需 ${n} 台 PCS 并机，装机功率满足目标时长；并网容量在合同限额内可直接申报。`,
    gridMsg: (p: string, g: string) => `装机功率 ${p} kW 超过并网限额 ${g} kW，须限功率运行或申请扩容。`,
    invalidMsg: '请输入有效值：容量/时长/单机功率 > 0，DoD 0～100%，过载 ≥ 100%。',
    kpiPower: '所需总功率',
    kpiUnits: '并机台数',
    kpiHours: '实际放电时长',
  },
  en: {
    title: 'Storage PCS Sizing',
    description:
      'Sizes PCS unit power and parallel count from target discharge duration and power-to-energy ratio, checking overload, grid-connection capacity and DC-side C-rate. For C&I storage PCS configuration and grid-capacity applications.',
    note: 'Required total power P = Eusable / t_dis (DoD-adjusted); units round up (optionally +1 spare). Grid limit is the contracted connection capacity — exceeding it needs curtailment or a capacity increase.',
    groupBatt: 'Battery side',
    groupPcs: 'PCS configuration',
    capacity: 'Rated capacity',
    dischargeHours: 'Target discharge duration (at full power)',
    dod: 'Usable depth of discharge',
    singlePcs: 'Single PCS rating',
    overload: 'PCS short-term overload',
    gridLimit: 'Grid connection limit (0 = unlimited)',
    requiredPower: 'Required total power',
    powerRatio: 'Power-to-energy ratio (1/h)',
    unitCount: 'Parallel PCS units (ceil)',
    installedPower: 'Installed total power',
    actualHours: 'Actual full-power discharge duration',
    overloadHeadroom: 'Overload headroom (vs required)',
    gridOk: 'Grid capacity check',
    pass: 'Pass',
    fail: 'Over limit',
    okMsg: (n: string) => `${n} PCS unit(s) in parallel meet the target duration; installed power stays within the grid limit.`,
    gridMsg: (p: string, g: string) => `Installed ${p} kW exceeds the ${g} kW grid limit — curtail or apply for more capacity.`,
    invalidMsg: 'Enter valid values: capacity/duration/unit power > 0, DoD 0–100%, overload ≥ 100%.',
    kpiPower: 'Required Power',
    kpiUnits: 'PCS Units',
    kpiHours: 'Actual Duration',
  },
};

export interface PcsSizingParams {
  capacityKwh: number;
  dischargeHours: number;
  dodPct: number;
  singlePcsKw: number;
  overloadPct: number;
  gridLimitKw: number;
}

/** PCS 选型（纯函数）：功率能量比与并机台数 */
export function computePcsSizing(p: PcsSizingParams) {
  const { capacityKwh, dischargeHours, dodPct, singlePcsKw, overloadPct, gridLimitKw } = p;
  const valid =
    Number.isFinite(capacityKwh) && capacityKwh > 0 &&
    Number.isFinite(dischargeHours) && dischargeHours > 0 &&
    Number.isFinite(dodPct) && dodPct > 0 && dodPct <= 100 &&
    Number.isFinite(singlePcsKw) && singlePcsKw > 0 &&
    Number.isFinite(overloadPct) && overloadPct >= 100 &&
    Number.isFinite(gridLimitKw) && gridLimitKw >= 0;
  if (!valid) return null;

  const usable = capacityKwh * (dodPct / 100);
  const requiredPower = usable / dischargeHours;
  const unitCount = Math.max(1, Math.ceil(requiredPower / singlePcsKw));
  const installedPower = unitCount * singlePcsKw;
  const actualHours = installedPower > 0 ? usable / installedPower : 0;
  const gridOk = gridLimitKw <= 0 || installedPower <= gridLimitKw;

  return {
    usable,
    requiredPower,
    powerRatio: capacityKwh > 0 ? requiredPower / capacityKwh : 0,
    unitCount,
    installedPower,
    actualHours,
    overloadHeadroom: requiredPower > 0 ? ((installedPower * (overloadPct / 100)) / requiredPower - 1) * 100 : 0,
    gridOk,
  };
}

export default function PcsSizing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('pcs-sizing', DEFAULTS);
  const { capacityKwh, dischargeHours, dodPct, singlePcsKw, overloadPct, gridLimitKw } = state;

  const result = useMemo(
    () => computePcsSizing({ capacityKwh, dischargeHours, dodPct, singlePcsKw, overloadPct, gridLimitKw }),
    [capacityKwh, dischargeHours, dodPct, singlePcsKw, overloadPct, gridLimitKw],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiPower, value: result.requiredPower.toFixed(0), unit: 'kW', tone: 'good' },
        { label: copy.kpiUnits, value: String(result.unitCount), unit: locale === 'en' ? 'unit(s)' : '台', tone: result.gridOk ? 'good' : 'bad' },
        { label: copy.kpiHours, value: result.actualHours.toFixed(2), unit: 'h' },
      ]
    : [{ label: copy.kpiPower, value: '—', unit: 'kW', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupBatt}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.capacity} unit="kWh" value={capacityKwh} onChange={(v) => setField('capacityKwh', v)} step={50} min={1} />
              <NumberField label={copy.dischargeHours} unit="h" value={dischargeHours} onChange={(v) => setField('dischargeHours', v)} step={0.5} min={0.25} max={12} />
            </div>
            <NumberField label={copy.dod} unit="%" value={dodPct} onChange={(v) => setField('dodPct', v)} step={1} min={10} max={100} />
            <div className="calc-group-label">{copy.groupPcs}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.singlePcs} unit="kW" value={singlePcsKw} onChange={(v) => setField('singlePcsKw', v)} step={25} min={10} />
              <NumberField label={copy.overload} unit="%" value={overloadPct} onChange={(v) => setField('overloadPct', v)} step={5} min={100} max={200} />
            </div>
            <NumberField label={copy.gridLimit} unit="kW" value={gridLimitKw} onChange={(v) => setField('gridLimitKw', v)} step={50} min={0} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.requiredPower} value={result.requiredPower.toFixed(0)} unit="kW" tone="good" />
              <ResultRow label={copy.powerRatio} value={result.powerRatio.toFixed(3)} unit="C" />
              <ResultRow label={copy.unitCount} value={String(result.unitCount)} unit={locale === 'en' ? 'unit(s)' : '台'} tone={result.gridOk ? 'good' : 'bad'} />
              <ResultRow label={copy.installedPower} value={result.installedPower.toFixed(0)} unit="kW" />
              <ResultRow label={copy.actualHours} value={result.actualHours.toFixed(2)} unit="h" />
              <ResultRow label={copy.overloadHeadroom} value={result.overloadHeadroom.toFixed(1)} unit="%" />
              <ResultRow label={copy.gridOk} value={result.gridOk ? copy.pass : copy.fail} tone={result.gridOk ? 'good' : 'bad'} />
              {result.gridOk ? (
                <ResultMessage tone="good">{copy.okMsg(String(result.unitCount))}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.gridMsg(result.installedPower.toFixed(0), gridLimitKw.toFixed(0))}</ResultMessage>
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