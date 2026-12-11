import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';

const INVERTER_PRESETS = [
  { id: 'sungrow-320', zh: '组串 320kW（6 MPPT）', en: 'String 320kW (6 MPPT)', acKw: 320, maxDcKw: 480, maxV: 1500, mpptMin: 500, mpptMax: 1500, mpptCount: 6, stringsPerMppt: 5, maxIscPerMppt: 100, maxImpPerMppt: 80 },
  { id: 'huawei-110', zh: '组串 110kW（10 MPPT）', en: 'String 110kW (10 MPPT)', acKw: 110, maxDcKw: 165, maxV: 1100, mpptMin: 200, mpptMax: 1000, mpptCount: 10, stringsPerMppt: 2, maxIscPerMppt: 40, maxImpPerMppt: 30 },
  { id: 'central-3125', zh: '集中式 3125kW', en: 'Central 3125kW', acKw: 3125, maxDcKw: 3906, maxV: 1500, mpptMin: 600, mpptMax: 1500, mpptCount: 16, stringsPerMppt: 16, maxIscPerMppt: 250, maxImpPerMppt: 200 },
  { id: 'resi-10', zh: '户用 10kW（2 MPPT）', en: 'Residential 10kW (2 MPPT)', acKw: 10, maxDcKw: 15, maxV: 600, mpptMin: 80, mpptMax: 550, mpptCount: 2, stringsPerMppt: 1, maxIscPerMppt: 25, maxImpPerMppt: 20 },
] as const;

const MODULE_PRESETS = [
  { id: 'topcon-585', zh: 'TOPCon 585W', en: 'TOPCon 585W', pmp: 585, vmp: 43.0, imp: 13.6, isc: 14.4 },
  { id: '210-660', zh: '210-66 660W', en: '210-66 660W', pmp: 660, vmp: 38.0, imp: 17.4, isc: 18.5 },
  { id: 'perc-550', zh: 'PERC 550W', en: 'PERC 550W', pmp: 550, vmp: 41.9, imp: 13.1, isc: 14.0 },
] as const;

const DEFAULTS = {
  dcCapacityKw: 384,
  acRatedKw: 320,
  maxDcInputKw: 480,
  maxDcVoltage: 1500,
  mpptMinVoltage: 500,
  mpptMaxVoltage: 1500,
  mpptCount: 6,
  stringsPerMppt: 5,
  maxIscPerMppt: 100,
  maxImpPerMppt: 80,
  modulePmpW: 585,
  moduleVmp: 43.0,
  moduleImp: 13.6,
  moduleIsc: 14.4,
  modulesPerString: 24,
  bifacialGainPct: 5,
};

const COPY = {
  zh: {
    title: '逆变器选型校核',
    description:
      '按直流装机容量、逆变器额定/最大直流输入、MPPT 电压窗口与单路电流上限，校核容配比、直流输入功率裕度、组串电压窗口与 MPPT 并联电流，并给出单台逆变器建议接入组串数与是否需多台并联。',
    note: '组串电压按 STC 工作电压乘串联数估算（未计温度修正，精确设计请结合「组串数量计算」校核低温 Voc 与高温 Vmp）；双面增益按百分比放大 Isc/Imp 校核电流上限；最大直流输入功率为厂家规格，超配程度受当地限发与弃电策略约束。',
    inverterGroup: '逆变器规格',
    inverterPresets: '常见逆变器平台预设',
    moduleGroup: '组件与组串参数',
    modulePresets: '常见组件预设',
    dcCapacity: '直流装机容量（设计值）',
    pullCapacity: '从「场地布置容量估算」获取',
    acRated: '交流额定功率',
    maxDcInput: '最大直流输入功率',
    maxDcVoltage: '最大直流输入电压',
    mpptMin: 'MPPT 电压下限',
    mpptMax: 'MPPT 电压上限',
    mpptCount: 'MPPT 路数',
    stringsPerMppt: '每路接入组串数',
    maxIsc: '单路 MPPT 最大短路电流',
    maxImp: '单路 MPPT 最大工作电流',
    modulePmp: '组件标称功率',
    moduleVmp: '组件工作电压 Vmp',
    moduleImp: '组件工作电流 Imp',
    moduleIsc: '组件短路电流 Isc',
    modulesPerString: '每串组件数',
    bifacialGain: '双面增益（电流放大）',
    dcAcRatio: '实际容配比 DC/AC',
    dcMargin: '直流输入功率裕度（最大输入/装机）',
    totalStrings: '单台接入总组串数',
    stringVmp: '组串 STC 工作电压',
    mpptIsc: '单路并联 Isc（含双面增益）',
    mpptImp: '单路并联 Imp（含双面增益）',
    verdict: '选型校核结论',
    pass: '满足',
    fail: '不满足',
    okMsg: '容配比、直流输入功率、组串电压窗口与 MPPT 电流均在逆变器能力范围内，选型可直接采用。',
    dcOverMsg: (dc: string, max: string) => `直流装机 ${dc} kW 已超过逆变器最大直流输入 ${max} kW，须增加逆变器台数或降低单机装机。`,
    ratioMsg: (r: string) => `容配比 ${r} 偏高，午间限发/削峰损失显著，建议核实当地限发政策后决定是否接受超配。`,
    voltMsg: (v: string, lo: string, hi: string) => `组串 STC 工作电压 ${v} V 超出 MPPT 窗口（${lo}～${hi} V），请调整每串组件数。`,
    iscMsg: (a: string, lim: string) => `单路并联 Isc ${a} A 超过 MPPT 上限 ${lim} A，请减少每路并联串数。`,
    impMsg: (a: string, lim: string) => `单路并联 Imp ${a} A 超过 MPPT 上限 ${lim} A，请减少每路并联串数。`,
    unitsNeeded: '所需逆变器台数（按直流输入上限）',
    invalidMsg: '请输入有效正数：装机/额定/直流上限/电压/电流须大于 0，MPPT 窗口须满足下限 ≤ 上限 ≤ 最大输入电压，双面增益 0～50%。',
    kpiRatio: '容配比 DC/AC',
    kpiDcMargin: '直流输入裕度',
    kpiVerdict: '选型结论',
  },
  en: {
    title: 'Inverter Sizing Check',
    description:
      'Checks DC/AC ratio, DC input margin, string voltage window and per-MPPT currents against a candidate inverter — and flags how many units the DC capacity actually needs.',
    note: 'String voltage uses STC Vmp × modules per string (see String Sizing for temperature-corrected Voc/Vmp). Bifacial gain inflates Isc/Imp for current checks. DC/AC oversizing must respect local curtailment policy.',
    inverterGroup: 'Inverter specification',
    inverterPresets: 'Common inverter platforms',
    moduleGroup: 'Module & string parameters',
    modulePresets: 'Common module presets',
    dcCapacity: 'DC capacity (design)',
    pullCapacity: 'Pull from Site Layout Capacity',
    acRated: 'AC rated power',
    maxDcInput: 'Max DC input power',
    maxDcVoltage: 'Max DC input voltage',
    mpptMin: 'MPPT voltage lower limit',
    mpptMax: 'MPPT voltage upper limit',
    mpptCount: 'MPPT tracker count',
    stringsPerMppt: 'Strings per MPPT',
    maxIsc: 'Max Isc per MPPT',
    maxImp: 'Max Imp per MPPT',
    modulePmp: 'Module nameplate power',
    moduleVmp: 'Module Vmp',
    moduleImp: 'Module Imp',
    moduleIsc: 'Module Isc',
    modulesPerString: 'Modules per string',
    bifacialGain: 'Bifacial gain (current boost)',
    dcAcRatio: 'Actual DC/AC ratio',
    dcMargin: 'DC input margin (max input / installed)',
    totalStrings: 'Total strings per inverter',
    stringVmp: 'String STC operating voltage',
    mpptIsc: 'Parallel Isc per MPPT (incl. bifacial)',
    mpptImp: 'Parallel Imp per MPPT (incl. bifacial)',
    verdict: 'Sizing verdict',
    pass: 'OK',
    fail: 'Over range',
    okMsg: 'Ratio, DC input, string voltage window and MPPT currents are all within the inverter envelope — proceed.',
    dcOverMsg: (dc: string, max: string) => `DC capacity ${dc} kW exceeds the inverter max DC input ${max} kW — add units or reduce per-unit loading.`,
    ratioMsg: (r: string) => `DC/AC ratio ${r} is high — midday clipping losses will be significant; confirm it against local curtailment policy.`,
    voltMsg: (v: string, lo: string, hi: string) => `String STC voltage ${v} V is outside the MPPT window (${lo}–${hi} V) — adjust modules per string.`,
    iscMsg: (a: string, lim: string) => `Parallel Isc ${a} A exceeds the MPPT limit ${lim} A — reduce strings per MPPT.`,
    impMsg: (a: string, lim: string) => `Parallel Imp ${a} A exceeds the MPPT limit ${lim} A — reduce strings per MPPT.`,
    unitsNeeded: 'Inverters required (by DC input cap)',
    invalidMsg: 'Enter positive values: capacity/ratings/voltages/currents > 0, MPPT window satisfying min ≤ max ≤ max input voltage, bifacial gain 0–50%.',
    kpiRatio: 'DC/AC Ratio',
    kpiDcMargin: 'DC Input Margin',
    kpiVerdict: 'Verdict',
  },
};

export interface InverterSizingParams {
  dcCapacityKw: number;
  acRatedKw: number;
  maxDcInputKw: number;
  maxDcVoltage: number;
  mpptMinVoltage: number;
  mpptMaxVoltage: number;
  mpptCount: number;
  stringsPerMppt: number;
  maxIscPerMppt: number;
  maxImpPerMppt: number;
  modulePmpW: number;
  moduleVmp: number;
  moduleImp: number;
  moduleIsc: number;
  modulesPerString: number;
  bifacialGainPct: number;
}

/** 逆变器选型校核（纯函数） */
export function computeInverterSizing(p: InverterSizingParams) {
  const {
    dcCapacityKw, acRatedKw, maxDcInputKw, maxDcVoltage, mpptMinVoltage, mpptMaxVoltage,
    mpptCount, stringsPerMppt, maxIscPerMppt, maxImpPerMppt,
    modulePmpW, moduleVmp, moduleImp, moduleIsc, modulesPerString, bifacialGainPct,
  } = p;
  const valid =
    Number.isFinite(dcCapacityKw) && dcCapacityKw > 0 &&
    Number.isFinite(acRatedKw) && acRatedKw > 0 &&
    Number.isFinite(maxDcInputKw) && maxDcInputKw > 0 &&
    Number.isFinite(maxDcVoltage) && maxDcVoltage > 0 &&
    Number.isFinite(mpptMinVoltage) && mpptMinVoltage > 0 &&
    Number.isFinite(mpptMaxVoltage) && mpptMaxVoltage >= mpptMinVoltage &&
    mpptMaxVoltage <= maxDcVoltage &&
    Number.isFinite(mpptCount) && mpptCount >= 1 &&
    Number.isFinite(stringsPerMppt) && stringsPerMppt >= 1 &&
    Number.isFinite(maxIscPerMppt) && maxIscPerMppt > 0 &&
    Number.isFinite(maxImpPerMppt) && maxImpPerMppt > 0 &&
    Number.isFinite(modulePmpW) && modulePmpW > 0 &&
    Number.isFinite(moduleVmp) && moduleVmp > 0 &&
    Number.isFinite(moduleImp) && moduleImp > 0 &&
    Number.isFinite(moduleIsc) && moduleIsc > 0 &&
    Number.isFinite(modulesPerString) && modulesPerString >= 1 &&
    Number.isFinite(bifacialGainPct) && bifacialGainPct >= 0 && bifacialGainPct <= 50;
  if (!valid) return null;

  const nMod = Math.round(modulesPerString);
  const ratio = dcCapacityKw / acRatedKw;
  const dcMargin = maxDcInputKw / dcCapacityKw;
  const totalStrings = Math.round(mpptCount) * Math.round(stringsPerMppt);
  const stringVmp = nMod * moduleVmp;
  const gainFactor = 1 + bifacialGainPct / 100;
  const mpptIsc = moduleIsc * gainFactor * Math.round(stringsPerMppt);
  const mpptImp = moduleImp * gainFactor * Math.round(stringsPerMppt);
  const dcOk = dcCapacityKw <= maxDcInputKw;
  const voltOk = stringVmp >= mpptMinVoltage && stringVmp <= mpptMaxVoltage;
  const iscOk = mpptIsc <= maxIscPerMppt;
  const impOk = mpptImp <= maxImpPerMppt;
  const unitsNeeded = Math.max(1, Math.ceil(dcCapacityKw / maxDcInputKw));
  const ok = dcOk && voltOk && iscOk && impOk;

  return {
    ratio, dcMargin, totalStrings, stringVmp, mpptIsc, mpptImp,
    dcOk, voltOk, iscOk, impOk, ok, unitsNeeded,
  };
}

export default function InverterSizing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('inverter-sizing', DEFAULTS);
  const {
    dcCapacityKw, acRatedKw, maxDcInputKw, maxDcVoltage, mpptMinVoltage, mpptMaxVoltage,
    mpptCount, stringsPerMppt, maxIscPerMppt, maxImpPerMppt,
    modulePmpW, moduleVmp, moduleImp, moduleIsc, modulesPerString, bifacialGainPct,
  } = state;

  const applyInverterPreset = (preset: (typeof INVERTER_PRESETS)[number]) => {
    setState((prev) => ({
      ...prev,
      acRatedKw: preset.acKw,
      maxDcInputKw: preset.maxDcKw,
      maxDcVoltage: preset.maxV,
      mpptMinVoltage: preset.mpptMin,
      mpptMaxVoltage: preset.mpptMax,
      mpptCount: preset.mpptCount,
      stringsPerMppt: preset.stringsPerMppt,
      maxIscPerMppt: preset.maxIscPerMppt,
      maxImpPerMppt: preset.maxImpPerMppt,
    }));
  };

  const applyModulePreset = (preset: (typeof MODULE_PRESETS)[number]) => {
    setState((prev) => ({
      ...prev,
      modulePmpW: preset.pmp,
      moduleVmp: preset.vmp,
      moduleImp: preset.imp,
      moduleIsc: preset.isc,
    }));
  };

  const result = useMemo(
    () =>
      computeInverterSizing({
        dcCapacityKw, acRatedKw, maxDcInputKw, maxDcVoltage, mpptMinVoltage, mpptMaxVoltage,
        mpptCount, stringsPerMppt, maxIscPerMppt, maxImpPerMppt,
        modulePmpW, moduleVmp, moduleImp, moduleIsc, modulesPerString, bifacialGainPct,
      }),
    [dcCapacityKw, acRatedKw, maxDcInputKw, maxDcVoltage, mpptMinVoltage, mpptMaxVoltage, mpptCount, stringsPerMppt, maxIscPerMppt, maxImpPerMppt, modulePmpW, moduleVmp, moduleImp, moduleIsc, modulesPerString, bifacialGainPct],
  );

  const ratioTone = result
    ? result.ratio >= 1.0 && result.ratio <= 1.38
      ? 'good'
      : result.ratio <= 1.65 && result.ratio >= 0.85
        ? 'warn'
        : 'bad'
    : 'bad';

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiRatio, value: result.ratio.toFixed(2), tone: ratioTone },
        {
          label: copy.kpiDcMargin,
          value: result.dcMargin.toFixed(2),
          unit: '×',
          tone: result.dcMargin >= 1 ? 'good' : 'bad',
        },
        {
          label: copy.kpiVerdict,
          value: result.ok ? copy.pass : copy.fail,
          tone: result.ok ? 'good' : 'bad',
        },
      ]
    : [{ label: copy.kpiRatio, value: '—', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.inverterPresets}</div>
            <div className="preset-bar">
              {INVERTER_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-btn ${acRatedKw === preset.acKw && mpptCount === preset.mpptCount ? 'active' : ''}`}
                  onClick={() => applyInverterPreset(preset)}
                >
                  {locale === 'en' ? preset.en : preset.zh}
                </button>
              ))}
            </div>
            <div className="calc-group-label">{copy.inverterGroup}</div>
            <NumberField label={copy.dcCapacity} unit="kWp" value={dcCapacityKw} onChange={(v) => setField('dcCapacityKw', v)} step={10} min={1} />
            <PullValueButton
              label={copy.pullCapacity}
              value={values.plantCapacityKw}
              onPull={(v) => setField('dcCapacityKw', v)}
              formatValue={(v) => `${v.toFixed(0)} kWp`}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.acRated} unit="kW" value={acRatedKw} onChange={(v) => setField('acRatedKw', v)} step={5} min={1} />
              <NumberField label={copy.maxDcInput} unit="kW" value={maxDcInputKw} onChange={(v) => setField('maxDcInputKw', v)} step={10} min={1} />
            </div>
            <div className="calc-row-3col">
              <NumberField label={copy.maxDcVoltage} unit="V" value={maxDcVoltage} onChange={(v) => setField('maxDcVoltage', v)} step={10} min={50} />
              <NumberField label={copy.mpptMin} unit="V" value={mpptMinVoltage} onChange={(v) => setField('mpptMinVoltage', v)} step={10} min={20} />
              <NumberField label={copy.mpptMax} unit="V" value={mpptMaxVoltage} onChange={(v) => setField('mpptMaxVoltage', v)} step={10} min={50} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.mpptCount} value={mpptCount} onChange={(v) => setField('mpptCount', v)} step={1} min={1} />
              <NumberField label={copy.stringsPerMppt} value={stringsPerMppt} onChange={(v) => setField('stringsPerMppt', v)} step={1} min={1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.maxIsc} unit="A" value={maxIscPerMppt} onChange={(v) => setField('maxIscPerMppt', v)} step={1} min={1} />
              <NumberField label={copy.maxImp} unit="A" value={maxImpPerMppt} onChange={(v) => setField('maxImpPerMppt', v)} step={1} min={1} />
            </div>
            <div className="calc-group-label">{copy.modulePresets}</div>
            <div className="preset-bar">
              {MODULE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`preset-btn ${Math.abs(modulePmpW - preset.pmp) < 1 ? 'active' : ''}`}
                  onClick={() => applyModulePreset(preset)}
                >
                  {locale === 'en' ? preset.en : preset.zh}
                </button>
              ))}
            </div>
            <div className="calc-group-label">{copy.moduleGroup}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.modulePmp} unit="Wp" value={modulePmpW} onChange={(v) => setField('modulePmpW', v)} step={5} min={10} />
              <NumberField label={copy.modulesPerString} value={modulesPerString} onChange={(v) => setField('modulesPerString', v)} step={1} min={1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.moduleVmp} unit="V" value={moduleVmp} onChange={(v) => setField('moduleVmp', v)} step={0.1} min={1} />
              <NumberField label={copy.moduleImp} unit="A" value={moduleImp} onChange={(v) => setField('moduleImp', v)} step={0.1} min={0.1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.moduleIsc} unit="A" value={moduleIsc} onChange={(v) => setField('moduleIsc', v)} step={0.1} min={0.1} />
              <NumberField label={copy.bifacialGain} unit="%" value={bifacialGainPct} onChange={(v) => setField('bifacialGainPct', v)} step={1} min={0} max={50} />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.dcAcRatio} value={result.ratio.toFixed(2)} tone={ratioTone} />
              <ResultRow label={copy.dcMargin} value={result.dcMargin.toFixed(2)} unit="×" tone={result.dcOk ? 'good' : 'bad'} />
              <ResultRow label={copy.unitsNeeded} value={String(result.unitsNeeded)} unit={locale === 'en' ? 'unit(s)' : '台'} tone={result.unitsNeeded > 1 ? 'warn' : 'default'} />
              <ResultRow label={copy.totalStrings} value={String(result.totalStrings)} unit={locale === 'en' ? 'strings' : '串'} />
              <ResultRow label={copy.stringVmp} value={result.stringVmp.toFixed(0)} unit="V" tone={result.voltOk ? 'good' : 'bad'} />
              <ResultRow label={copy.mpptIsc} value={result.mpptIsc.toFixed(1)} unit="A" tone={result.iscOk ? 'good' : 'bad'} />
              <ResultRow label={copy.mpptImp} value={result.mpptImp.toFixed(1)} unit="A" tone={result.impOk ? 'good' : 'bad'} />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              {result.ok ? <ResultMessage tone="good">{copy.okMsg}</ResultMessage> : null}
              {!result.dcOk ? (
                <ResultMessage tone="bad">{copy.dcOverMsg(dcCapacityKw.toFixed(0), maxDcInputKw.toFixed(0))}</ResultMessage>
              ) : null}
              {result.dcOk && result.ratio > 1.38 ? (
                <ResultMessage tone="warn">{copy.ratioMsg(result.ratio.toFixed(2))}</ResultMessage>
              ) : null}
              {!result.voltOk ? (
                <ResultMessage tone="bad">{copy.voltMsg(result.stringVmp.toFixed(0), mpptMinVoltage.toFixed(0), mpptMaxVoltage.toFixed(0))}</ResultMessage>
              ) : null}
              {!result.iscOk ? (
                <ResultMessage tone="bad">{copy.iscMsg(result.mpptIsc.toFixed(1), maxIscPerMppt.toFixed(0))}</ResultMessage>
              ) : null}
              {!result.impOk ? (
                <ResultMessage tone="bad">{copy.impMsg(result.mpptImp.toFixed(1), maxImpPerMppt.toFixed(0))}</ResultMessage>
              ) : null}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
