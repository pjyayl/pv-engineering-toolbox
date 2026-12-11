import { useEffect, useMemo } from 'react';
import { CalcPage, CalcGrid, CalcKpiItem, ResultRow, ResultMessage } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import StringVoltageGauge from '../../components/visuals/StringVoltageGauge';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const MODULE_PRESETS = [
  { id: 'topcon585', zh: 'TOPCon 585W', en: 'TOPCon 585W', voc: 51.4, vocCoeff: -0.25, vmp: 43.0, vmpCoeff: -0.3, pmp: 585, isc: 14.4 },
  { id: '210-660', zh: '210-66 660W', en: '210-66 660W', voc: 45.6, vocCoeff: -0.25, vmp: 38.0, vmpCoeff: -0.3, pmp: 660, isc: 18.5 },
  { id: 'hjt700', zh: 'HJT 700W', en: 'HJT 700W', voc: 49.8, vocCoeff: -0.24, vmp: 42.1, vmpCoeff: -0.26, pmp: 700, isc: 17.5 },
  { id: 'perc550', zh: 'PERC 550W', en: 'PERC 550W', voc: 49.8, vocCoeff: -0.27, vmp: 41.9, vmpCoeff: -0.35, pmp: 550, isc: 14.0 },
] as const;

const INVERTER_PRESETS = [
  { id: '1500v', zh: '1500V 320kW', en: '1500V 320kW', maxV: 1500, mpptMin: 500, mpptMax: 1500, acKw: 320, mpptCount: 6, stringsPerMppt: 5, mpptMaxIsc: 100 },
  { id: '1100v', zh: '1100V 110kW', en: '1100V 110kW', maxV: 1100, mpptMin: 200, mpptMax: 1000, acKw: 110, mpptCount: 10, stringsPerMppt: 2, mpptMaxIsc: 40 },
  { id: '1000v', zh: '1000V 50kW', en: '1000V 50kW', maxV: 1000, mpptMin: 180, mpptMax: 850, acKw: 50, mpptCount: 4, stringsPerMppt: 2, mpptMaxIsc: 40 },
  { id: '600v', zh: '600V 10kW', en: '600V 10kW', maxV: 600, mpptMin: 80, mpptMax: 550, acKw: 10, mpptCount: 2, stringsPerMppt: 1, mpptMaxIsc: 25 },
] as const;

const DEFAULTS = {
  voc: 51.4,
  vocCoeff: -0.25,
  vmp: 43.0,
  vmpCoeff: -0.3,
  pmp: 585,
  isc: 14.4,
  tMin: -20,
  tMax: 70,
  inverterMaxV: 1500,
  mpptMin: 500,
  mpptMax: 1500,
  selectedCount: 24,
  mpptCount: 6,
  stringsPerMppt: 5,
  inverterAcKw: 320,
  mpptMaxIsc: 100,
  bifacialGainPct: 0,
};

const COPY = {
  zh: {
    title: '组串数量（串联组件数）计算',
    description:
      '按组件开路电压/工作电压的温度系数与当地极限温度，估算每一组串允许的最大、最小串联组件数量，并校核拟定串联数的耐压余量、MPPT 匹配度、容配比（DC/AC）与单路 MPPT 短路电流。',
    note: '组件电气参数与温度系数以厂家铭牌/技术规格书为准；当地设计温度（历史极值）应参照气象资料或当地设计规范；双面组件需注意背面增益对 Isc 的放大（工程常按 1.1～1.2 倍或查规格书 BNPI 参数）。单串功率已同步供其他计算参考。',
    modulePresets: '常见组件参数预设',
    inverterPresets: '常见逆变器平台预设',
    moduleGroup: '组件电气与温度参数',
    tempGroup: '设计极限温度',
    inverterGroup: '逆变器直流参数与拟定串长',
    capacityGroup: '逆变器 MPPT 接入与容配比校核',
    voc: '组件开路电压 Voc(STC)',
    vocCoeff: 'Voc 温度系数',
    vocCoeffHelp: '通常为负值（如 -0.25），切勿漏掉负号',
    vmp: '组件工作电压 Vmp(STC)',
    vmpCoeff: 'Vmp 温度系数',
    vmpCoeffHelp: '通常为负值（如 -0.30）',
    pmp: '单块组件标称功率 Pmp',
    isc: '组件短路电流 Isc(STC)',
    pullPower: '从「组件功率计算（CTM法）」获取',
    tMin: '当地极限最低温度',
    tMax: '组件工作最高温度（含温升）',
    tMaxHelp: '可用「组件温度与运行功率模型」由 Tamb/POA/风速算出 Tcell 后填入',
    inverterMaxV: '逆变器最大直流输入电压',
    mpptMin: '逆变器 MPPT 电压下限',
    mpptMax: '逆变器 MPPT 电压上限',
    selectedCount: '拟定串联组件数 N',
    useMidpoint: '设为可行中值',
    mpptCount: '逆变器 MPPT 路数',
    stringsPerMppt: '单路 MPPT 接入组串数',
    inverterAcKw: '逆变器额定交流功率',
    mpptMaxIsc: '单路 MPPT 最大允许短路电流 Isc,max',
    vocAtLow: '单片低温开路电压 Voc(Tmin)',
    vmpAtHigh: '单片高温工作电压 Vmp(Tmax)',
    maxByInverter: '按逆变器耐压上限的最大串联数',
    maxByMpptUpper: '按 MPPT 电压上限的最大串联数',
    maxCount: '建议最大串联数',
    minCount: '建议最小串联数',
    stringVocLow: '拟定组串低温 Voc(Tmin)',
    stringVmpHigh: '拟定组串高温 Vmp(Tmax)',
    stringVmpStc: '拟定组串 STC 工作电压',
    stringPower: '单串 STC 装机功率',
    maxVHeadroom: '耐压安全余量（相对 Vdc,max）',
    mpptMargin: 'MPPT 下限余量（高温 Vmp）',
    selectedCheck: '拟定串联数校核',
    totalStrings: '单台逆变器总接入组串数',
    totalDcKw: '单台逆变器直流总装机容量',
    dcAcRatio: '直流/交流容配比 (DC/AC)',
    mpptIscActual: '单路 MPPT 并联短路电流（含双面增益）',
    bifacialGain: '双面电流增益（Isc 放大）',
    bifacialGainHelp: '双面组件背面增益会放大 Isc，按当地反照率与离地高度取 0～30%，单面组件填 0',
    iscCheck: 'MPPT 短路电流校核 (Isc ≤ Isc,max)',
    kpiRange: '可行串联范围',
    kpiDcAc: '容配比 DC/AC',
    kpiPower: '单串功率',
    gaugeMppt: (a: number, b: number) => `MPPT 区间 ${a}–${b} V`,
    gaugeVmpHot: '高温 Vmp',
    gaugeVocCold: '低温 Voc',
    gaugeMax: (v: number) => `直流耐压上限 ${v} V`,
    pass: '合格',
    fail: '越限',
    unitModules: '片',
    unitStrings: '串',
    badMsg: '最小串联数大于最大串联数，当前参数组合下无可行串联数量，请检查输入或更换逆变器/组件型号。',
    selectedBadMsg: (n: number, min: number, max: number) =>
      `拟定串联数 ${n} 片超出可行范围（${min}～${max} 片/串），存在过压或脱出 MPPT 风险，请调整。`,
    iscBadMsg: (actual: number, lim: number) =>
      `单路 MPPT 并联短路电流 ${actual.toFixed(1)} A 超过逆变器允许上限 ${lim.toFixed(1)} A，请减少每路 MPPT 并联串数。`,
    goodMsg: (min: number, max: number) => `可行串联数量范围为 ${min} ～ ${max} 片/串，且当前串联数与 MPPT 电流均满足要求。`,
    invalidMsg: '输入参数无效：Voc ≥ Vmp > 0、Voc/Vmp 温度系数必须为负值（漏填负号将按无效拦截）、最低温 ≤ 最高温、Vdc,max ≥ MPPTmax ≥ MPPTmin > 0、MPPT 路数/串数/交流功率/Isc 须大于 0。',
  },
  en: {
    title: 'String Sizing (Modules per String)',
    description:
      'Estimates feasible min/max modules per string from Voc/Vmp temperature coefficients and extreme site temperatures, and checks voltage headroom, MPPT window margin, DC/AC ratio, and MPPT short-circuit current.',
    note: 'Module parameters should follow the manufacturer datasheet. For bifacial modules, account for rear irradiance Isc boost when checking MPPT Isc,max. Single-string power is synced for downstream tools.',
    modulePresets: 'Common module presets',
    inverterPresets: 'Inverter platform presets',
    moduleGroup: 'Module Electrical & Temp Params',
    tempGroup: 'Design Extreme Temperatures',
    inverterGroup: 'Inverter DC Limits & Target String',
    capacityGroup: 'Inverter MPPT & DC/AC Matching',
    voc: 'Module open-circuit voltage Voc(STC)',
    vocCoeff: 'Voc temperature coefficient',
    vocCoeffHelp: 'Usually negative (e.g. -0.25); keep the minus sign',
    vmp: 'Module operating voltage Vmp(STC)',
    vmpCoeff: 'Vmp temperature coefficient',
    vmpCoeffHelp: 'Usually negative (e.g. -0.30)',
    pmp: 'Module nameplate power Pmp',
    isc: 'Module short-circuit current Isc(STC)',
    pullPower: 'Pull from "Module Power Calc (CTM)"',
    tMin: 'Local extreme low temperature',
    tMax: 'Module max cell/backsheet temperature',
    tMaxHelp: 'Compute Tcell with "Module Temperature & Operating Power" from Tamb/POA/wind, then enter it here',
    inverterMaxV: 'Inverter max DC input voltage',
    mpptMin: 'Inverter MPPT voltage lower limit',
    mpptMax: 'Inverter MPPT voltage upper limit',
    selectedCount: 'Target modules per string N',
    useMidpoint: 'Set to feasible midpoint',
    mpptCount: 'Inverter MPPT count',
    stringsPerMppt: 'Strings per MPPT',
    inverterAcKw: 'Inverter rated AC power',
    mpptMaxIsc: 'Max short-circuit current per MPPT',
    vocAtLow: 'Module Voc at low temp Voc(Tmin)',
    vmpAtHigh: 'Module Vmp at high temp Vmp(Tmax)',
    maxByInverter: 'Max string length by inverter Vdc,max',
    maxByMpptUpper: 'Max string length by MPPT upper limit',
    maxCount: 'Recommended max modules per string',
    minCount: 'Recommended min modules per string',
    stringVocLow: 'Target string Voc(Tmin)',
    stringVmpHigh: 'Target string Vmp(Tmax)',
    stringVmpStc: 'Target string Vmp(STC)',
    stringPower: 'Single-string STC power',
    maxVHeadroom: 'Overvoltage headroom vs Vdc,max',
    mpptMargin: 'MPPT lower-limit margin at Tmax',
    selectedCheck: 'Target string count check',
    totalStrings: 'Total strings per inverter',
    totalDcKw: 'Total inverter DC capacity',
    dcAcRatio: 'DC / AC sizing ratio',
    mpptIscActual: 'Combined Isc per MPPT (incl. bifacial)',
    bifacialGain: 'Bifacial current gain (Isc boost)',
    bifacialGainHelp: 'Rear-side gain inflates Isc; use 0–30% by local albedo/height, 0 for monofacial modules',
    iscCheck: 'MPPT Isc check (Isc ≤ Isc,max)',
    kpiRange: 'Feasible Range',
    kpiDcAc: 'DC/AC Ratio',
    kpiPower: 'String Power',
    gaugeMppt: (a: number, b: number) => `MPPT Window ${a}–${b} V`,
    gaugeVmpHot: 'Vmp(Tmax)',
    gaugeVocCold: 'Voc(Tmin)',
    gaugeMax: (v: number) => `Max Limit ${v} V`,
    pass: 'Pass',
    fail: 'Out of range',
    unitModules: 'modules',
    unitStrings: 'strings',
    badMsg:
      'The minimum string length exceeds the maximum — no feasible string length under the current inputs. Check your inputs or choose a different inverter/module.',
    selectedBadMsg: (n: number, min: number, max: number) =>
      `Target string length (${n}) is outside the feasible range (${min}–${max} modules/string), risking overvoltage or MPPT dropout.`,
    iscBadMsg: (actual: number, lim: number) =>
      `Combined MPPT Isc (${actual.toFixed(1)} A) exceeds inverter MPPT Isc,max (${lim.toFixed(1)} A) — reduce parallel strings per MPPT.`,
    goodMsg: (min: number, max: number) => `Feasible string length range: ${min} – ${max} modules/string; target length and MPPT Isc both pass.`,
    invalidMsg: 'Invalid inputs: require Voc ≥ Vmp > 0, Voc/Vmp temperature coefficients must be NEGATIVE (a missing minus sign is rejected), Tmin ≤ Tmax, Vdc,max ≥ MPPTmax ≥ MPPTmin > 0, and positive MPPT/AC/Isc values.',
  },
};

export default function StringSizing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values, setValue } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('string-sizing', DEFAULTS);
  const {
    voc,
    vocCoeff,
    vmp,
    vmpCoeff,
    pmp,
    isc,
    tMin,
    tMax,
    inverterMaxV,
    mpptMin,
    mpptMax,
    selectedCount,
    mpptCount,
    stringsPerMppt,
    inverterAcKw,
    mpptMaxIsc,
    bifacialGainPct,
  } = state;

  const applyModulePreset = (p: (typeof MODULE_PRESETS)[number]) => {
    setState((prev) => ({
      ...prev,
      voc: p.voc,
      vocCoeff: p.vocCoeff,
      vmp: p.vmp,
      vmpCoeff: p.vmpCoeff,
      pmp: p.pmp,
      isc: p.isc,
    }));
  };

  const applyInverterPreset = (p: (typeof INVERTER_PRESETS)[number]) => {
    setState((prev) => ({
      ...prev,
      inverterMaxV: p.maxV,
      mpptMin: p.mpptMin,
      mpptMax: p.mpptMax,
      inverterAcKw: p.acKw,
      mpptCount: p.mpptCount,
      stringsPerMppt: p.stringsPerMppt,
      mpptMaxIsc: p.mpptMaxIsc,
    }));
  };

  const result = useMemo(() => {
    // 温度系数必须为负：漏填负号会把低温 Voc 算小、最大串联数高估，直接放大过压风险，必须在校验层拦截（不能只靠黄色提示）
    const basicFinite =
      Number.isFinite(voc) &&
      voc > 0 &&
      Number.isFinite(vocCoeff) &&
      vocCoeff < 0 &&
      Number.isFinite(vmp) &&
      vmp > 0 &&
      voc >= vmp &&
      Number.isFinite(vmpCoeff) &&
      vmpCoeff < 0 &&
      Number.isFinite(pmp) &&
      pmp > 0 &&
      Number.isFinite(isc) &&
      isc > 0 &&
      Number.isFinite(tMin) &&
      Number.isFinite(tMax) &&
      tMin <= tMax &&
      Number.isFinite(inverterMaxV) &&
      inverterMaxV > 0 &&
      Number.isFinite(mpptMin) &&
      mpptMin > 0 &&
      Number.isFinite(mpptMax) &&
      mpptMax >= mpptMin &&
      inverterMaxV >= mpptMax &&
      Number.isFinite(selectedCount) &&
      selectedCount >= 1 &&
      Number.isFinite(mpptCount) &&
      mpptCount >= 1 &&
      Number.isFinite(stringsPerMppt) &&
      stringsPerMppt >= 1 &&
      Number.isFinite(inverterAcKw) &&
      inverterAcKw > 0 &&
      Number.isFinite(mpptMaxIsc) &&
      mpptMaxIsc > 0 &&
      Number.isFinite(bifacialGainPct) &&
      bifacialGainPct >= 0 &&
      bifacialGainPct <= 50;

    if (!basicFinite) return null;

    const vocAtLow = voc * (1 + (vocCoeff / 100) * (tMin - 25));
    const vmpAtHigh = vmp * (1 + (vmpCoeff / 100) * (tMax - 25));
    const vmpAtLow = vmp * (1 + (vmpCoeff / 100) * (tMin - 25));
    if (vocAtLow <= 0 || vmpAtHigh <= 0 || vmpAtLow <= 0) return null;

    const maxByInverter = Math.floor(inverterMaxV / vocAtLow);
    const maxByMpptUpper = Math.floor(mpptMax / vmpAtLow);
    const maxCount = Math.min(maxByInverter, maxByMpptUpper);
    const minCount = Math.ceil(mpptMin / vmpAtHigh);
    const feasible = minCount <= maxCount && maxCount >= 1;
    const midpoint = feasible ? Math.round((minCount + maxCount) / 2) : Math.max(1, maxCount);

    const n = Math.round(selectedCount);
    const stringVocLow = n * vocAtLow;
    const stringVmpHigh = n * vmpAtHigh;
    const stringVmpStc = n * vmp;
    const stringPowerKw = (n * pmp) / 1000;
    const maxVHeadroomPct = ((inverterMaxV - stringVocLow) / inverterMaxV) * 100;
    const mpptMarginPct = ((stringVmpHigh - mpptMin) / mpptMin) * 100;
    const selectedOk = feasible && n >= minCount && n <= maxCount;

    const totalStrings = Math.round(mpptCount) * Math.round(stringsPerMppt);
    const totalDcKw = stringPowerKw * totalStrings;
    const dcAcRatio = totalDcKw / inverterAcKw;
    const mpptIscActual = isc * (1 + bifacialGainPct / 100) * Math.round(stringsPerMppt);
    const iscOk = mpptIscActual <= mpptMaxIsc;

    return {
      vocAtLow,
      vmpAtHigh,
      maxByInverter,
      maxByMpptUpper,
      maxCount,
      minCount,
      feasible,
      midpoint,
      n,
      stringVocLow,
      stringVmpHigh,
      stringVmpStc,
      stringPowerKw,
      maxVHeadroomPct,
      mpptMarginPct,
      selectedOk,
      totalStrings,
      totalDcKw,
      dcAcRatio,
      mpptIscActual,
      iscOk,
    };
  }, [voc, vocCoeff, vmp, vmpCoeff, pmp, isc, tMin, tMax, inverterMaxV, mpptMin, mpptMax, selectedCount, mpptCount, stringsPerMppt, inverterAcKw, mpptMaxIsc, bifacialGainPct]);

  useEffect(() => {
    setValue('stringPowerKw', result && Number.isFinite(result.stringPowerKw) ? result.stringPowerKw : null);
  }, [result, setValue]);

  const dcAcTone = result
    ? result.dcAcRatio >= 1.0 && result.dcAcRatio <= 1.38
      ? 'good'
      : result.dcAcRatio <= 1.65 && result.dcAcRatio >= 0.85
        ? 'warn'
        : 'bad'
    : 'bad';

  const kpis: CalcKpiItem[] = [
    {
      label: copy.kpiRange,
      value: result ? (result.feasible ? `${result.minCount}–${result.maxCount}` : '0') : '—',
      unit: result && result.feasible ? copy.unitModules : undefined,
      tone: result ? (result.feasible ? 'good' : 'bad') : 'bad',
    },
    {
      label: copy.kpiDcAc,
      value: result ? result.dcAcRatio.toFixed(2) : '—',
      tone: dcAcTone,
    },
    {
      label: copy.kpiPower,
      value: result ? result.stringPowerKw.toFixed(2) : '—',
      unit: result ? 'kWp' : undefined,
    },
  ];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      {result ? (
        <div className="calc-diagram-wrap">
          <StringVoltageGauge
            inverterMaxV={inverterMaxV}
            mpptMin={mpptMin}
            mpptMax={mpptMax}
            vocColdV={result.stringVocLow}
            vmpHotV={result.stringVmpHigh}
            labels={{
              mpptWindow: copy.gaugeMppt(mpptMin, mpptMax),
              vmpHot: copy.gaugeVmpHot,
              vocCold: copy.gaugeVocCold,
              maxLimit: copy.gaugeMax(inverterMaxV),
            }}
          />
        </div>
      ) : null}
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.modulePresets}</div>
            <div className="preset-bar">
              {MODULE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${Math.abs(voc - p.voc) < 0.05 && Math.abs(pmp - p.pmp) < 1 ? 'active' : ''}`}
                  onClick={() => applyModulePreset(p)}
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>

            <div className="calc-group-label">{copy.moduleGroup}</div>
            <NumberField label={copy.voc} unit="V" value={voc} onChange={(v) => setField('voc', v)} step={0.1} min={1} />
            <NumberField
              label={copy.vocCoeff}
              unit="%/°C"
              value={vocCoeff}
              onChange={(v) => setField('vocCoeff', v)}
              step={0.01}
              help={copy.vocCoeffHelp}
              rangeHint={{
                min: -0.5,
                max: -0.1,
                message:
                  locale === 'en'
                    ? 'Voc temperature coefficient should be negative (typically -0.20 to -0.35 %/°C)'
                    : 'Voc 温度系数通常为负值（-0.20～-0.35 %/°C），若为正值请检查符号',
              }}
            />
            <NumberField label={copy.vmp} unit="V" value={vmp} onChange={(v) => setField('vmp', v)} step={0.1} min={1} />
            <NumberField
              label={copy.vmpCoeff}
              unit="%/°C"
              value={vmpCoeff}
              onChange={(v) => setField('vmpCoeff', v)}
              step={0.01}
              help={copy.vmpCoeffHelp}
              rangeHint={{
                min: -0.6,
                max: -0.1,
                message:
                  locale === 'en'
                    ? 'Vmp temperature coefficient should be negative (typically -0.25 to -0.45 %/°C)'
                    : 'Vmp 温度系数通常为负值（-0.25～-0.45 %/°C），若为正值请检查符号',
              }}
            />
            <NumberField label={copy.pmp} unit="Wp" value={pmp} onChange={(v) => setField('pmp', v)} step={5} min={10} />
            <PullValueButton
              label={copy.pullPower}
              value={values.modulePowerW}
              onPull={(v) => setField('pmp', v)}
              formatValue={(v) => `${v.toFixed(1)} W`}
            />
            <NumberField
              label={copy.isc}
              unit="A"
              value={isc}
              onChange={(v) => setField('isc', v)}
              step={0.1}
              min={1}
              rangeHint={{ min: 5, max: 25, message: locale === 'en' ? 'Module Isc is typically 5–25 A' : '组件短路电流 Isc 通常在 5～25 A 之间' }}
            />

            <div className="calc-group-label">{copy.tempGroup}</div>
            <NumberField
              label={copy.tMin}
              unit="°C"
              value={tMin}
              onChange={(v) => setField('tMin', v)}
              step={1}
              rangeHint={{ min: -45, max: 25, message: locale === 'en' ? 'Extreme low ambient temperature is typically -45 to 25 °C' : '极限低温通常在 -45～25 °C 之间' }}
            />
            <NumberField
              label={copy.tMax}
              unit="°C"
              value={tMax}
              onChange={(v) => setField('tMax', v)}
              step={1}
              help={copy.tMaxHelp}
              rangeHint={{ min: 35, max: 85, message: locale === 'en' ? 'Extreme high cell temperature is typically 35–85 °C' : '组件最高工作温度通常在 35～85 °C 之间' }}
            />

            <div className="calc-group-label">{copy.inverterPresets}</div>
            <div className="preset-bar">
              {INVERTER_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn ${inverterMaxV === p.maxV && mpptMin === p.mpptMin && inverterAcKw === p.acKw ? 'active' : ''}`}
                  onClick={() => applyInverterPreset(p)}
                >
                  {locale === 'en' ? p.en : p.zh}
                </button>
              ))}
            </div>

            <div className="calc-group-label">{copy.inverterGroup}</div>
            <NumberField label={copy.inverterMaxV} unit="V" value={inverterMaxV} onChange={(v) => setField('inverterMaxV', v)} step={10} min={50} />
            <NumberField label={copy.mpptMin} unit="V" value={mpptMin} onChange={(v) => setField('mpptMin', v)} step={10} min={20} />
            <NumberField label={copy.mpptMax} unit="V" value={mpptMax} onChange={(v) => setField('mpptMax', v)} step={10} min={50} />
            <NumberField
              label={copy.selectedCount}
              unit={copy.unitModules}
              value={selectedCount}
              onChange={(v) => setField('selectedCount', v)}
              step={1}
              min={1}
            />
            {result && result.feasible && selectedCount !== result.midpoint ? (
              <button type="button" className="calc-action-btn" onClick={() => setField('selectedCount', result.midpoint)}>
                {copy.useMidpoint} ({result.midpoint})
              </button>
            ) : null}

            <div className="calc-group-label">{copy.capacityGroup}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.mpptCount} value={mpptCount} onChange={(v) => setField('mpptCount', v)} step={1} min={1} />
              <NumberField label={copy.stringsPerMppt} value={stringsPerMppt} onChange={(v) => setField('stringsPerMppt', v)} step={1} min={1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.inverterAcKw} unit="kW" value={inverterAcKw} onChange={(v) => setField('inverterAcKw', v)} step={5} min={1} />
              <NumberField label={copy.mpptMaxIsc} unit="A" value={mpptMaxIsc} onChange={(v) => setField('mpptMaxIsc', v)} step={1} min={5} />
            </div>
            <NumberField
              label={copy.bifacialGain}
              unit="%"
              value={bifacialGainPct}
              onChange={(v) => setField('bifacialGainPct', v)}
              step={1}
              min={0}
              max={50}
              help={copy.bifacialGainHelp}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.vocAtLow} value={result.vocAtLow.toFixed(2)} unit="V" />
              <ResultRow label={copy.vmpAtHigh} value={result.vmpAtHigh.toFixed(2)} unit="V" />
              <ResultRow label={copy.maxByInverter} value={String(result.maxByInverter)} unit={copy.unitModules} />
              <ResultRow label={copy.maxByMpptUpper} value={String(result.maxByMpptUpper)} unit={copy.unitModules} />
              <ResultRow label={copy.maxCount} value={String(result.maxCount)} unit={copy.unitModules} tone={result.feasible ? 'good' : 'bad'} />
              <ResultRow label={copy.minCount} value={String(result.minCount)} unit={copy.unitModules} tone={result.feasible ? 'good' : 'bad'} />

              <div className="calc-group-label">
                {copy.selectedCheck} ({result.n} {copy.unitModules})
              </div>
              <ResultRow
                label={copy.stringVocLow}
                value={result.stringVocLow.toFixed(1)}
                unit="V"
                tone={result.stringVocLow <= inverterMaxV ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.maxVHeadroom}
                value={result.maxVHeadroomPct.toFixed(1)}
                unit="%"
                tone={result.maxVHeadroomPct >= 5 ? 'good' : result.maxVHeadroomPct >= 0 ? 'warn' : 'bad'}
              />
              <ResultRow
                label={copy.stringVmpHigh}
                value={result.stringVmpHigh.toFixed(1)}
                unit="V"
                tone={result.stringVmpHigh >= mpptMin ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.mpptMargin}
                value={result.mpptMarginPct.toFixed(1)}
                unit="%"
                tone={result.mpptMarginPct >= 5 ? 'good' : result.mpptMarginPct >= 0 ? 'warn' : 'bad'}
              />
              <ResultRow label={copy.stringVmpStc} value={result.stringVmpStc.toFixed(1)} unit="V" />
              <ResultRow label={copy.stringPower} value={result.stringPowerKw.toFixed(2)} unit="kWp" />
              <ResultRow label={copy.selectedCheck} value={result.selectedOk ? copy.pass : copy.fail} tone={result.selectedOk ? 'good' : 'bad'} />

              <div className="calc-group-label">{copy.capacityGroup}</div>
              <ResultRow label={copy.totalStrings} value={String(result.totalStrings)} unit={copy.unitStrings} />
              <ResultRow label={copy.totalDcKw} value={result.totalDcKw.toFixed(2)} unit="kWp" />
              <ResultRow label={copy.dcAcRatio} value={result.dcAcRatio.toFixed(2)} tone={dcAcTone} />
              <ResultRow label={copy.mpptIscActual} value={result.mpptIscActual.toFixed(1)} unit="A" tone={result.iscOk ? 'good' : 'bad'} />
              <ResultRow label={copy.iscCheck} value={result.iscOk ? copy.pass : copy.fail} tone={result.iscOk ? 'good' : 'bad'} />

              {!result.feasible ? (
                <ResultMessage tone="bad">{copy.badMsg}</ResultMessage>
              ) : !result.selectedOk ? (
                <ResultMessage tone="warn">{copy.selectedBadMsg(result.n, result.minCount, result.maxCount)}</ResultMessage>
              ) : !result.iscOk ? (
                <ResultMessage tone="bad">{copy.iscBadMsg(result.mpptIscActual, mpptMaxIsc)}</ResultMessage>
              ) : (
                <ResultMessage tone="good">{copy.goodMsg(result.minCount, result.maxCount)}</ResultMessage>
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
