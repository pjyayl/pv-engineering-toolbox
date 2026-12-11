import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  voc: 51.4,
  vocCoeff: -0.25,
  isc: 14.4,
  imp: 13.6,
  seriesFuseRating: 20,
  moduleMaxSeriesFuse: 25,
  parallelStrings: 8,
  tMin: -20,
  bifacialGainPct: 10,
  spdUcpv: 1500,
  cableIz: 32,
  switchUtilization: 'DC-PV2' as string,
  switchVoltage: 1500,
  modulesPerString: 24,
};

const COPY = {
  zh: {
    title: '光伏直流侧保护选型',
    description:
      '按 IEC 62548 / IEC 61643-31 校核组串熔断器、直流 SPD 与隔离开关：组串熔断器须满足 1.25·Isc·(N−1) < In < min(组件最大串联熔断器, 电缆 Iz)；SPD 持续工作电压 Ucpv ≥ 1.2×Voc,collector(Tmin)；隔离开关按 DC-PV 利用类别与额定电压选型。',
    note: '反向电流按并联组串数折算（N−1 路向故障组串倒灌）；双面增益放大 Isc 后参与熔断器下限校核。熔断器时间-电流特性与组件厂家最大串联熔断器额定以规格书为准；SPD 预警等级（Type II）与通流容量按当地雷电流等级另行选型。',
    groupModule: '组件参数',
    groupFuse: '组串熔断器',
    groupSpd: '直流 SPD',
    voc: '组件开路电压 Voc(STC)',
    vocCoeff: 'Voc 温度系数（负值）',
    isc: '组件短路电流 Isc(STC)',
    imp: '组件工作电流 Imp',
    parallelStrings: '并联到同一熔断器/汇流支路的组串数 N',
    modulesPerString: '每串组件数',
    tMin: '当地极端低温 Tmin',
    bifacialGain: '双面电流增益',
    seriesFuseRating: '拟选组串熔断器额定 In',
    moduleMaxSeriesFuse: '组件最大串联熔断器额定（规格书）',
    cableIz: '组串电缆允许载流量 Iz',
    spdUcpv: '拟选 SPD 持续工作电压 Ucpv',
    switchUtilization: '隔离开关利用类别',
    switchVoltage: '隔离开关额定电压',
    vocCold: '低温开路电压 Voc(Tmin)',
    vocCollector: '组串开路电压（低温，整串）',
    fuseLower: '熔断器下限 1.25·Isc·(N−1)（含双面）',
    fuseUpper: '熔断器上限 min(组件限, Iz)',
    fuseOk: '组串熔断器校核',
    spdRequired: 'SPD 所需 Ucpv ≥ 1.2×Voc,collector',
    spdOk: '直流 SPD 校核',
    switchOk: '隔离开关校核',
    pass: '满足',
    fail: '不满足',
    okMsg: '熔断器、SPD 与隔离开关三项均在规范窗口内，可按拟选规格采购（最终以厂家规格书复核）。',
    fuseLowMsg: (lo: string, v: string) => `熔断器额定 ${v} A 小于下限 ${lo} A，反向倒灌可能烧毁故障组串，请加大熔断器或拆分并联支路。`,
    fuseHighMsg: (v: string, hi: string) => `熔断器额定 ${v} A 超过上限 ${hi} A（组件/电缆限值），误动作与电缆过热风险，请降低熔断器额定或升级电缆。`,
    spdMsg: (req: string, v: string) => `SPD Ucpv ${v} V 小于所需 ${req} V，低温开路电压下可能击穿，请选更高 Ucpv 等级。`,
    switchMsg: '隔离开关须为 DC-PV1 以上利用类别且额定电压覆盖组串开路电压，当前选择不满足。',
    invalidMsg: '请输入有效值：Voc > 0、温度系数为负、Isc/Imp > 0、并联组串数 ≥ 1、Tmin 为数值、熔断器/电缆/SPD 电压电流 > 0。',
    kpiFuse: '熔断器判定',
    kpiSpd: 'SPD 判定',
    kpiSwitch: '开关判定',
  },
  en: {
    title: 'PV DC-Side Protection Selection',
    description:
      'Per IEC 62548 / IEC 61643-31: string fuse must satisfy 1.25·Isc·(N−1) < In < min(module max series fuse, cable Iz); SPD continuous voltage Ucpv ≥ 1.2×Voc,collector(Tmin); DC switch by DC-PV utilization category and voltage rating.',
    note: 'Reverse current is credited to the (N−1) healthy strings feeding a faulted string; bifacial gain inflates Isc before the fuse lower-bound check. Fuse time-current and the module max series-fuse rating follow the datasheet; SPD type (II) and discharge rating follow the local lightning level.',
    groupModule: 'Module parameters',
    groupFuse: 'String fuse',
    groupSpd: 'DC SPD',
    voc: 'Module Voc (STC)',
    vocCoeff: 'Voc temperature coefficient (negative)',
    isc: 'Module Isc (STC)',
    imp: 'Module Imp',
    parallelStrings: 'Parallel strings per fuse / combiner branch N',
    modulesPerString: 'Modules per string',
    tMin: 'Local extreme low temperature',
    bifacialGain: 'Bifacial current gain',
    seriesFuseRating: 'Candidate fuse rating In',
    moduleMaxSeriesFuse: 'Module max series fuse rating (datasheet)',
    cableIz: 'String cable ampacity Iz',
    spdUcpv: 'Candidate SPD Ucpv',
    switchUtilization: 'Switch utilization category',
    switchVoltage: 'Switch rated voltage',
    vocCold: 'Voc at Tmin',
    vocCollector: 'String Voc at Tmin (whole string)',
    fuseLower: 'Fuse lower bound 1.25·Isc·(N−1) (incl. bifacial)',
    fuseUpper: 'Fuse upper bound min(module limit, Iz)',
    fuseOk: 'String fuse check',
    spdRequired: 'SPD requires Ucpv ≥ 1.2×Voc,collector',
    spdOk: 'DC SPD check',
    switchOk: 'Isolator check',
    pass: 'Pass',
    fail: 'Fail',
    okMsg: 'Fuse, SPD and isolator all sit inside their normative windows — proceed to procurement (final check against datasheets).',
    fuseLowMsg: (lo: string, v: string) => `Fuse ${v} A is below the ${lo} A lower bound — reverse backfeed may destroy the faulted string; upsize the fuse or split branches.`,
    fuseHighMsg: (v: string, hi: string) => `Fuse ${v} A exceeds the ${hi} A upper bound (module/cable limit) — nuisance-trip and cable-overheat risk; downsize the fuse or upsize the cable.`,
    spdMsg: (req: string, v: string) => `SPD Ucpv ${v} V is below the required ${req} V — it may break down at cold Voc; choose a higher Ucpv class.`,
    switchMsg: 'The isolator needs a DC-PV1+ utilization category and a voltage rating covering string Voc; the current choice does not satisfy this.',
    invalidMsg: 'Enter valid values: Voc > 0, coefficient negative, Isc/Imp > 0, parallel strings ≥ 1, Tmin numeric, fuse/cable/SPD ratings > 0.',
    kpiFuse: 'Fuse',
    kpiSpd: 'SPD',
    kpiSwitch: 'Switch',
  },
};

export interface DcProtectionParams {
  voc: number;
  vocCoeff: number;
  isc: number;
  imp: number;
  parallelStrings: number;
  tMin: number;
  bifacialGainPct: number;
  seriesFuseRating: number;
  moduleMaxSeriesFuse: number;
  cableIz: number;
  spdUcpv: number;
  switchUtilization: string;
  switchVoltage: number;
  modulesPerString: number;
}

/** 光伏直流侧保护选型（纯函数）：IEC 62548 熔断器 + IEC 61643-31 SPD + DC-PV 开关 */
export function computeDcProtection(p: DcProtectionParams) {
  const {
    voc, vocCoeff, isc, parallelStrings, tMin, bifacialGainPct,
    seriesFuseRating, moduleMaxSeriesFuse, cableIz, spdUcpv,
    switchUtilization, switchVoltage, modulesPerString,
  } = p;
  const valid =
    Number.isFinite(voc) && voc > 0 &&
    Number.isFinite(vocCoeff) && vocCoeff < 0 &&
    Number.isFinite(isc) && isc > 0 &&
    Number.isFinite(parallelStrings) && parallelStrings >= 1 &&
    Number.isFinite(tMin) &&
    Number.isFinite(bifacialGainPct) && bifacialGainPct >= 0 && bifacialGainPct <= 50 &&
    Number.isFinite(seriesFuseRating) && seriesFuseRating > 0 &&
    Number.isFinite(moduleMaxSeriesFuse) && moduleMaxSeriesFuse > 0 &&
    Number.isFinite(cableIz) && cableIz > 0 &&
    Number.isFinite(spdUcpv) && spdUcpv > 0 &&
    Number.isFinite(switchVoltage) && switchVoltage > 0 &&
    Number.isFinite(modulesPerString) && modulesPerString >= 1;
  if (!valid) return null;

  const n = Math.round(parallelStrings);
  const vocCold = voc * (1 + (vocCoeff / 100) * (tMin - 25));
  const vocCollector = Math.round(modulesPerString) * vocCold;
  const iscEff = isc * (1 + bifacialGainPct / 100);
  const fuseLower = 1.25 * iscEff * Math.max(0, n - 1);
  const fuseUpper = Math.min(moduleMaxSeriesFuse, cableIz);
  const fuseLowOk = seriesFuseRating > fuseLower;
  const fuseHighOk = seriesFuseRating < fuseUpper;
  const fuseOk = fuseLowOk && fuseHighOk;

  const spdRequired = 1.2 * vocCollector;
  const spdOk = spdUcpv >= spdRequired;

  const switchCatOk = switchUtilization === 'DC-PV1' || switchUtilization === 'DC-PV2';
  const switchVoltOk = switchVoltage >= vocCollector;
  const switchOk = switchCatOk && switchVoltOk;

  return {
    vocCold,
    vocCollector,
    iscEff,
    fuseLower,
    fuseUpper,
    fuseLowOk,
    fuseHighOk,
    fuseOk,
    spdRequired,
    spdOk,
    switchCatOk,
    switchVoltOk,
    switchOk,
    ok: fuseOk && spdOk && switchOk,
  };
}

export default function DcProtection() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('dc-protection', DEFAULTS);
  const {
    voc, vocCoeff, isc, imp, parallelStrings, tMin, bifacialGainPct,
    seriesFuseRating, moduleMaxSeriesFuse, cableIz, spdUcpv,
    switchUtilization, switchVoltage, modulesPerString,
  } = state;

  const result = useMemo(
    () =>
      computeDcProtection({
        voc, vocCoeff, isc, imp, parallelStrings, tMin, bifacialGainPct,
        seriesFuseRating, moduleMaxSeriesFuse, cableIz, spdUcpv,
        switchUtilization, switchVoltage, modulesPerString,
      }),
    [voc, vocCoeff, isc, imp, parallelStrings, tMin, bifacialGainPct, seriesFuseRating, moduleMaxSeriesFuse, cableIz, spdUcpv, switchUtilization, switchVoltage, modulesPerString],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiFuse, value: result.fuseOk ? copy.pass : copy.fail, tone: result.fuseOk ? 'good' : 'bad' },
        { label: copy.kpiSpd, value: result.spdOk ? copy.pass : copy.fail, tone: result.spdOk ? 'good' : 'bad' },
        { label: copy.kpiSwitch, value: result.switchOk ? copy.pass : copy.fail, tone: result.switchOk ? 'good' : 'bad' },
      ]
    : [{ label: copy.kpiFuse, value: '—', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupModule}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.voc} unit="V" value={voc} onChange={(v) => setField('voc', v)} step={0.1} min={1} />
              <NumberField label={copy.vocCoeff} unit="%/°C" value={vocCoeff} onChange={(v) => setField('vocCoeff', v)} step={0.01} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.isc} unit="A" value={isc} onChange={(v) => setField('isc', v)} step={0.1} min={0.1} />
              <NumberField label={copy.imp} unit="A" value={imp} onChange={(v) => setField('imp', v)} step={0.1} min={0.1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.parallelStrings} value={parallelStrings} onChange={(v) => setField('parallelStrings', Math.round(v))} step={1} min={1} />
              <NumberField label={copy.tMin} unit="°C" value={tMin} onChange={(v) => setField('tMin', v)} step={1} />
            </div>
            <NumberField label={copy.modulesPerString} value={modulesPerString} onChange={(v) => setField('modulesPerString', Math.round(v))} step={1} min={1} />
            <NumberField label={copy.bifacialGain} unit="%" value={bifacialGainPct} onChange={(v) => setField('bifacialGainPct', v)} step={1} min={0} max={50} />
            <div className="calc-group-label">{copy.groupFuse}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.seriesFuseRating} unit="A" value={seriesFuseRating} onChange={(v) => setField('seriesFuseRating', v)} step={1} min={1} />
              <NumberField label={copy.moduleMaxSeriesFuse} unit="A" value={moduleMaxSeriesFuse} onChange={(v) => setField('moduleMaxSeriesFuse', v)} step={1} min={1} />
            </div>
            <NumberField label={copy.cableIz} unit="A" value={cableIz} onChange={(v) => setField('cableIz', v)} step={1} min={1} />
            <div className="calc-group-label">{copy.groupSpd}</div>
            <NumberField label={copy.spdUcpv} unit="V" value={spdUcpv} onChange={(v) => setField('spdUcpv', v)} step={50} min={50} />
            <SelectField
              label={copy.switchUtilization}
              value={switchUtilization}
              onChange={(v) => setField('switchUtilization', v)}
              options={[
                { value: 'DC-PV0', label: 'DC-PV0（仅无载）' },
                { value: 'DC-PV1', label: 'DC-PV1（带载操作）' },
                { value: 'DC-PV2', label: 'DC-PV2（带载+频繁操作）' },
              ]}
            />
            <NumberField label={copy.switchVoltage} unit="V" value={switchVoltage} onChange={(v) => setField('switchVoltage', v)} step={50} min={50} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.vocCold} value={result.vocCold.toFixed(1)} unit="V" />
              <ResultRow label={copy.vocCollector} value={result.vocCollector.toFixed(0)} unit="V" tone="good" />
              <ResultRow label={copy.fuseLower} value={result.fuseLower.toFixed(1)} unit="A" />
              <ResultRow label={copy.fuseUpper} value={result.fuseUpper.toFixed(1)} unit="A" />
              <ResultRow label={copy.fuseOk} value={result.fuseOk ? copy.pass : copy.fail} tone={result.fuseOk ? 'good' : 'bad'} />
              <ResultRow label={copy.spdRequired} value={result.spdRequired.toFixed(0)} unit="V" />
              <ResultRow label={copy.spdOk} value={result.spdOk ? copy.pass : copy.fail} tone={result.spdOk ? 'good' : 'bad'} />
              <ResultRow label={copy.switchOk} value={result.switchOk ? copy.pass : copy.fail} tone={result.switchOk ? 'good' : 'bad'} />
              {result.ok ? <ResultMessage tone="good">{copy.okMsg}</ResultMessage> : null}
              {!result.fuseLowOk ? (
                <ResultMessage tone="bad">{copy.fuseLowMsg(result.fuseLower.toFixed(1), seriesFuseRating.toFixed(0))}</ResultMessage>
              ) : null}
              {!result.fuseHighOk ? (
                <ResultMessage tone="bad">{copy.fuseHighMsg(seriesFuseRating.toFixed(0), result.fuseUpper.toFixed(1))}</ResultMessage>
              ) : null}
              {!result.spdOk ? (
                <ResultMessage tone="bad">{copy.spdMsg(result.spdRequired.toFixed(0), spdUcpv.toFixed(0))}</ResultMessage>
              ) : null}
              {!result.switchOk ? <ResultMessage tone="bad">{copy.switchMsg}</ResultMessage> : null}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
