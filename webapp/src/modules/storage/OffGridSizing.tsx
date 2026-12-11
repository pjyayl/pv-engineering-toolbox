import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, PullValueButton } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const VOLTAGE_PRESETS = [12, 24, 48];
const MPPT_VOC_PRESETS = [100, 150, 250, 450];

const DEFAULTS = {
  dailyLoad: 5000,
  psh: 4.5,
  efficiency: 0.8,
  designMargin: 1.1,
  modulePower: 550,
  systemVoltage: 48,
  moduleVoc: 49.5,
  vocCoeff: -0.25,
  tMin: -20,
  seriesPerString: 2,
  mpptMaxVoc: 150,
};

const COPY = {
  zh: {
    title: '离网光伏方阵容量匹配计算',
    description:
      '根据日均用电量、日均峰值日照小时数（PSH）与系统效率估算离网方阵功率与建议组件数，并校核 MPPT 控制器额定电流、低温组串开路电压安全裕度与阴雨后回充恢复天数。',
    note: '系统综合效率应涵盖充放电损失、温度损失、组件衰减及灰尘遮挡等因素（典型 0.70～0.85）；推荐留取 1.1～1.2 倍方阵余量。低温 Voc 按温度系数法 Voc·[1+β·(Tmin−25)] 计算（与组串计算统一口径，不再用固定 1.15×）。',
    dailyLoad: '日均用电量',
    dailyLoadUnit: 'Wh/日',
    psh: '当地日均峰值日照小时数 PSH',
    pshUnit: 'h/日',
    pshWarn: '各地日均峰值日照小时数一般为 2.5～6.5 h/日，阴雨/冬季校核建议按最不利月取值',
    efficiency: '系统综合效率 η',
    efficiencyWarn: '离网系统综合效率典型取值 0.70～0.85，超出该范围请核实假设是否合理',
    designMargin: '设计余量系数',
    marginWarn: '离网方阵通常取 1.0～1.3 倍余量（常见 1.10）以加快阴雨后回充速度',
    modulePower: '单块组件标称功率',
    pullPower: '从「组件功率计算」获取',
    voltagePresets: 'MPPT 系统电压预设',
    systemVoltage: '蓄电池组直流电压',
    mpptVocGroup: 'MPPT 控制器开路电压极限校核',
    moduleVoc: '单块组件开路电压 Voc',
    vocCoeff: 'Voc 温度系数 β（负值）',
    tMinOff: '当地极端低温 Tmin',
    vocWarn: '常见 182/210 组件 Voc 一般为 37～52 V',
    seriesPerString: '每串组件串联数',
    seriesUnit: '块/串',
    mpptMaxVoc: '控制器允许最大输入 Voc',
    utilTitle: '离网方阵匹配与控制校核',
    utilEnergyLoad: '日负荷占配置发电比',
    utilVoc: '低温组串 Voc / 控制器上限',
    utilEff: '系统综合效率 η',
    kpiRequired: '所需方阵功率',
    kpiModules: '建议组件数',
    kpiMppt: 'MPPT 最小电流',
    requiredPower: '理论所需光伏方阵功率',
    requiredKw: '折合千瓦（kWp）',
    moduleCount: '建议配置组件数量（向上取整）',
    unitPcs: '块',
    installedPower: '实际配置光伏装机功率',
    expectedDailyGen: '实际日均预计发电量',
    dailySurplus: '日均电量盈余比例',
    rechargeDays: '补回 1 天亏空所需晴天数',
    dayUnit: '天',
    mpptCurrent: '建议 MPPT 控制器最小电流（含 1.25× 系数）',
    coldVoc: '低温极限组串开路电压（温度系数法）',
    vocOk: (v: number, lim: number) => `低温组串开路电压 ${v.toFixed(1)} V ≤ 控制器上限 ${lim} V，绝缘与耐压安全。`,
    vocOver: (v: number, lim: number) => `低温组串开路电压 ${v.toFixed(1)} V 超过控制器上限 ${lim} V，极易烧毁 MPPT，请减少串联块数或更换更高耐压控制器！`,
    invalidInput: '请输入有效参数：日用电量 ≥ 0、PSH > 0、效率在 (0, 1]、设计余量 ≥ 1、组件功率 > 0、系统电压 > 0、Voc > 0、串联数 ≥ 1、控制器耐压 > 0。',
  },
  en: {
    title: 'Off-grid Array Sizing',
    description:
      'Estimates off-grid PV array power, module count, daily surplus, cloudy-day recharge recovery days, minimum MPPT current rating, and cold-weather string Voc safety against MPPT input limits.',
    note: 'System overall efficiency should cover charge/discharge loss, temperature loss, degradation and soiling (typically 0.70–0.85). Cold Voc uses the temperature-coefficient method Voc·[1+β·(Tmin−25)] (same basis as String Sizing; no fixed 1.15× factor).',
    dailyLoad: 'Daily average load',
    dailyLoadUnit: 'Wh/day',
    psh: 'Local daily average peak sun hours PSH',
    pshUnit: 'h/day',
    pshWarn: 'Daily PSH is typically 2.5–6.5 h/day; use worst-month irradiance for critical off-grid loads',
    efficiency: 'System overall efficiency η',
    efficiencyWarn: 'Off-grid system overall efficiency is typically 0.70–0.85 — verify your assumption if outside this range',
    designMargin: 'Design margin factor',
    marginWarn: 'Off-grid arrays typically use a 1.0–1.3× margin (1.10 common) for faster recharge recovery',
    modulePower: 'Single module nameplate power',
    pullPower: 'Pull from "Module Power Calc"',
    voltagePresets: 'MPPT battery bus voltage presets',
    systemVoltage: 'Battery bank DC voltage',
    mpptVocGroup: 'MPPT Controller Max Voc Check',
    moduleVoc: 'Module open-circuit Voc',
    vocCoeff: 'Voc temp. coefficient β (negative)',
    tMinOff: 'Local extreme low Tmin',
    vocWarn: 'Typical 182/210 mm module Voc is 37–52 V',
    seriesPerString: 'Modules in series per string',
    seriesUnit: 'pcs/str',
    mpptMaxVoc: 'Controller max PV input Voc',
    utilTitle: 'Off-grid Sizing & MPPT Checks',
    utilEnergyLoad: 'Daily Load / Expected Yield',
    utilVoc: 'Cold String Voc / MPPT Limit',
    utilEff: 'System Efficiency η',
    kpiRequired: 'Required Array',
    kpiModules: 'Modules Needed',
    kpiMppt: 'Min MPPT Current',
    requiredPower: 'Required PV array power',
    requiredKw: 'Equivalent power (kWp)',
    moduleCount: 'Recommended module count (ceil)',
    unitPcs: 'pcs',
    installedPower: 'Actual installed PV power',
    expectedDailyGen: 'Expected daily energy yield',
    dailySurplus: 'Daily energy surplus over load',
    rechargeDays: 'Sunny days to recover 1 outage day',
    dayUnit: 'days',
    mpptCurrent: 'Min MPPT controller rating (1.25× safety)',
    coldVoc: 'Cold string Voc (temp.-coeff. method)',
    vocOk: (v: number, lim: number) => `Cold string Voc ${v.toFixed(1)} V ≤ MPPT limit ${lim} V — within controller voltage rating.`,
    vocOver: (v: number, lim: number) => `Cold string Voc ${v.toFixed(1)} V exceeds MPPT limit ${lim} V — risk of controller damage; reduce series count or upsize MPPT!`,
    invalidInput: 'Enter valid inputs: daily load ≥ 0, PSH > 0, efficiency in (0, 1], margin ≥ 1, module power > 0, voltages > 0, series ≥ 1.',
  },
};

export default function OffGridSizing() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, reset } = useCalcState('offgrid-sizing', DEFAULTS);
  const { dailyLoad, psh, efficiency, designMargin, modulePower, systemVoltage, moduleVoc, vocCoeff, tMin, seriesPerString, mpptMaxVoc } = state;

  const result = useMemo(() => {
    const valid =
      Number.isFinite(dailyLoad) &&
      dailyLoad >= 0 &&
      Number.isFinite(psh) &&
      psh > 0 &&
      Number.isFinite(efficiency) &&
      efficiency > 0 &&
      efficiency <= 1 &&
      Number.isFinite(designMargin) &&
      designMargin >= 1 &&
      designMargin <= 3 &&
      Number.isFinite(modulePower) &&
      modulePower > 0 &&
      Number.isFinite(systemVoltage) &&
      systemVoltage > 0 &&
      Number.isFinite(moduleVoc) &&
      moduleVoc > 0 &&
      Number.isFinite(vocCoeff) &&
      vocCoeff < 0 &&
      Number.isFinite(tMin) &&
      Number.isFinite(seriesPerString) &&
      seriesPerString >= 1 &&
      Number.isFinite(mpptMaxVoc) &&
      mpptMaxVoc > 0;
    if (!valid) return null;

    const requiredPower = (dailyLoad / (psh * efficiency)) * designMargin; // W
    const moduleCount = dailyLoad === 0 ? 0 : Math.ceil(requiredPower / modulePower);
    const installedPower = moduleCount * modulePower;
    const expectedDailyGen = installedPower * psh * efficiency;
    const dailySurplusWh = expectedDailyGen - dailyLoad;
    const dailySurplusPct = dailyLoad > 0 ? (dailySurplusWh / dailyLoad) * 100 : 0;
    const rechargeDays = dailyLoad > 0 && dailySurplusWh > 0 ? dailyLoad / dailySurplusWh : null;
    const mpptCurrentMin = (installedPower / systemVoltage) * 1.25;

    const seriesCount = Math.round(seriesPerString);
    const coldStringVoc = moduleVoc * (1 + (vocCoeff / 100) * (tMin - 25)) * seriesCount;
    const vocUtilPct = (coldStringVoc / mpptMaxVoc) * 100;
    const vocExceeded = coldStringVoc > mpptMaxVoc;
    const loadCoveragePct = expectedDailyGen > 0 ? (dailyLoad / expectedDailyGen) * 100 : 0;

    return {
      requiredPower,
      moduleCount,
      installedPower,
      expectedDailyGen,
      dailySurplusPct,
      rechargeDays,
      mpptCurrentMin,
      coldStringVoc,
      vocUtilPct,
      vocExceeded,
      loadCoveragePct,
    };
  }, [dailyLoad, psh, efficiency, designMargin, modulePower, systemVoltage, moduleVoc, vocCoeff, tMin, seriesPerString, mpptMaxVoc]);

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiRequired, value: result.requiredPower.toFixed(0), unit: 'W', tone: 'good' },
        { label: copy.kpiModules, value: String(result.moduleCount), unit: copy.unitPcs, tone: 'good' },
        { label: copy.kpiMppt, value: result.mpptCurrentMin.toFixed(1), unit: 'A', tone: result.vocExceeded ? 'bad' : 'good' },
      ]
    : [{ label: copy.kpiRequired, value: '—', unit: 'W', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      {result ? (
        <div className="calc-diagram-wrap">
          <UtilizationBarGroup
            title={copy.utilTitle}
            items={[
              {
                label: copy.utilEnergyLoad,
                ratioPct: result.loadCoveragePct,
                detail: `${result.loadCoveragePct.toFixed(0)}%`,
                limitPct: 100,
              },
              {
                label: copy.utilVoc,
                ratioPct: result.vocUtilPct,
                detail: `${result.coldStringVoc.toFixed(1)} / ${mpptMaxVoc} V`,
                limitPct: 100,
              },
              {
                label: copy.utilEff,
                ratioPct: efficiency * 100,
                detail: `${(efficiency * 100).toFixed(0)}%`,
              },
            ]}
          />
        </div>
      ) : null}
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <NumberField
              label={copy.dailyLoad}
              unit={copy.dailyLoadUnit}
              value={dailyLoad}
              onChange={(v) => setField('dailyLoad', v)}
              step={50}
              min={0}
            />
            <NumberField
              label={copy.psh}
              unit={copy.pshUnit}
              value={psh}
              onChange={(v) => setField('psh', v)}
              step={0.1}
              min={0.1}
              rangeHint={{ min: 2.5, max: 6.5, message: copy.pshWarn }}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.efficiency}
                value={efficiency}
                onChange={(v) => setField('efficiency', v)}
                step={0.01}
                min={0.3}
                max={1}
                rangeHint={{ min: 0.7, max: 0.85, message: copy.efficiencyWarn }}
              />
              <NumberField
                label={copy.designMargin}
                value={designMargin}
                onChange={(v) => setField('designMargin', v)}
                step={0.05}
                min={1}
                max={3}
                rangeHint={{ min: 1.0, max: 1.3, message: copy.marginWarn }}
              />
            </div>
            <NumberField
              label={copy.modulePower}
              unit="Wp"
              value={modulePower}
              onChange={(v) => setField('modulePower', v)}
              step={5}
              min={10}
            />
            <PullValueButton
              label={copy.pullPower}
              value={values.modulePowerW}
              onPull={(v) => setField('modulePower', v)}
              formatValue={(v) => `${v.toFixed(1)} W`}
            />
            <div className="calc-group-label">{copy.voltagePresets}</div>
            <div className="preset-bar">
              {VOLTAGE_PRESETS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`preset-btn ${systemVoltage === v ? 'active' : ''}`}
                  onClick={() => setField('systemVoltage', v)}
                >
                  {v} V
                </button>
              ))}
            </div>
            <NumberField
              label={copy.systemVoltage}
              unit="V"
              value={systemVoltage}
              onChange={(v) => setField('systemVoltage', v)}
              step={1}
              min={1}
            />
            <div className="calc-group-label">{copy.mpptVocGroup}</div>
            <div className="preset-bar">
              {MPPT_VOC_PRESETS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className={`preset-btn ${mpptMaxVoc === v ? 'active' : ''}`}
                  onClick={() => setField('mpptMaxVoc', v)}
                >
                  MPPT {v}V
                </button>
              ))}
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.moduleVoc}
                unit="V"
                value={moduleVoc}
                onChange={(v) => setField('moduleVoc', v)}
                step={0.5}
                min={1}
                rangeHint={{ min: 20, max: 60, message: copy.vocWarn }}
              />
              <NumberField
                label={copy.seriesPerString}
                unit={copy.seriesUnit}
                value={seriesPerString}
                onChange={(v) => setField('seriesPerString', v)}
                step={1}
                min={1}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.vocCoeff} unit="%/°C" value={vocCoeff} onChange={(v) => setField('vocCoeff', v)} step={0.01} />
              <NumberField label={copy.tMinOff} unit="°C" value={tMin} onChange={(v) => setField('tMin', v)} step={1} />
            </div>
            <NumberField
              label={copy.mpptMaxVoc}
              unit="V"
              value={mpptMaxVoc}
              onChange={(v) => setField('mpptMaxVoc', v)}
              step={10}
              min={1}
            />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.requiredPower} value={result.requiredPower.toFixed(1)} unit="W" tone="good" />
              <ResultRow label={copy.requiredKw} value={(result.requiredPower / 1000).toFixed(2)} unit="kWp" />
              <ResultRow label={copy.moduleCount} value={String(result.moduleCount)} unit={copy.unitPcs} tone="good" />
              <ResultRow label={copy.installedPower} value={result.installedPower.toLocaleString()} unit="Wp" />
              <ResultRow label={copy.expectedDailyGen} value={result.expectedDailyGen.toFixed(0)} unit={copy.dailyLoadUnit} />
              <ResultRow label={copy.dailySurplus} value={`+${result.dailySurplusPct.toFixed(1)}`} unit="%" />
              <ResultRow
                label={copy.rechargeDays}
                value={result.rechargeDays !== null ? result.rechargeDays.toFixed(1) : '—'}
                unit={result.rechargeDays !== null ? copy.dayUnit : undefined}
              />
              <ResultRow label={copy.mpptCurrent} value={result.mpptCurrentMin.toFixed(1)} unit="A" tone="good" />
              <ResultRow
                label={copy.coldVoc}
                value={result.coldStringVoc.toFixed(1)}
                unit="V"
                tone={result.vocExceeded ? 'bad' : 'good'}
              />
              <ResultMessage tone={result.vocExceeded ? 'bad' : 'good'}>
                {result.vocExceeded
                  ? copy.vocOver(result.coldStringVoc, mpptMaxVoc)
                  : copy.vocOk(result.coldStringVoc, mpptMaxVoc)}
              </ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.requiredPower} value="—" unit="W" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}
