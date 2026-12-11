import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DOD_PRESETS: Record<string, number> = { lead: 0.5, lithium: 0.8, custom: -1 };
const VOLTAGE_PRESETS = [12, 24, 48, 51.2, 96];
const BLOCK_PRESETS = [
  { id: '12-100', v: 12, ah: 100, label: '12V 100Ah' },
  { id: '12-200', v: 12, ah: 200, label: '12V 200Ah' },
  { id: '48-100', v: 48, ah: 100, label: '48V 100Ah' },
  { id: '51-100', v: 51.2, ah: 100, label: '51.2V 100Ah' },
  { id: '51-280', v: 51.2, ah: 280, label: '51.2V 280Ah' },
  { id: 'cell-280', v: 3.2, ah: 280, label: '3.2V 280Ah' },
] as const;

const DEFAULTS = {
  dailyLoad: 5000,
  autonomyDays: 3,
  batteryType: 'lithium',
  customDod: 0.8,
  systemVoltage: 48,
  efficiency: 0.9,
  tempDerating: 100,
  peakLoadW: 2000,
  blockVoltage: 51.2,
  blockAh: 100,
};

const COPY = {
  zh: {
    title: '离网蓄电池容量与成组配置',
    description:
      '按日均用电量、自给天数、放电深度（DOD）、低温/老化保持率与直流电压估算所需蓄电池容量（Ah / kWh），自动生成单体/模组串并联方案（S×P）、估算重量及最大放电倍率（C-Rate）校核。',
    note: '实际选型还需考虑低温容量修正（磷酸铁锂低温通常取 75%～85% 可用系数）及末期衰减；铅酸电池持续放电倍率不宜超过 0.5C，磷酸铁锂常规电芯建议 ≤ 1.0C（持续 ≤ 0.5C）。估算重量按磷酸铁锂 ~105 Wh/kg、铅酸 ~35 Wh/kg 参考。',
    dailyLoad: '日均用电量',
    dailyLoadUnit: 'Wh/日',
    autonomyDays: '自给天数（无日照备用天数）',
    dayUnit: '天',
    autonomyWarn: '常规离网项目自给天数一般取 1～7 天，过长将显著推高储能造价',
    batteryType: '电池类型（决定放电深度 DOD）',
    batteryTypeLead: '铅酸电池（DOD≈50%）',
    batteryTypeLithium: '磷酸铁锂电池（DOD≈80%）',
    batteryTypeCustom: '自定义 DOD',
    customDod: '自定义放电深度 DOD',
    voltagePresets: '常用直流母线电压预设',
    systemVoltage: '系统直流电压',
    efficiency: '线路/变流综合效率 η',
    efficiencyWarn: '线路/变流综合效率典型取值 0.85～0.95，超出该范围请核实假设是否合理',
    tempDerating: '低温/老化可用容量系数',
    tempWarn: '常温新电芯取 100%，寒冷地区或考虑末期衰减常取 75%～90%',
    peakLoad: '峰值负载功率（用于校核放电倍率）',
    blockGroup: '单体/电池模组串并联配置（S×P）',
    blockVoltage: '单块电池/电芯标称电压',
    blockAh: '单块电池/电芯额定容量',
    utilTitle: '电池运行安全与利用率指标',
    utilCRate: '峰值倍率 / 化学体系限值',
    utilDod: '设计放电深度 DOD',
    utilTemp: '低温可用容量保持率',
    kpiAh: '额定容量 (Ah)',
    kpiKwh: '额定能量 (kWh)',
    kpiCRate: '峰值放电倍率',
    dod: '放电深度 DOD',
    usableKwh: '需用有效储能量（含自给天数）',
    capacityAh: '所需蓄电池额定容量（Ah）',
    capacityKwh: '所需蓄电池额定能量（kWh）',
    packConfig: '推荐成组方案（串联 S × 并联 P）',
    blockUnit: '块/节',
    actualBankKwh: '成组后实际总配置能量',
    safeContPower: '建议安全持续充放电功率',
    estWeight: '估算电池组总重量（参考）',
    maxCurrent: '峰值放电电流（直流侧）',
    cRate: '峰值放电倍率',
    cRateZeroCapWarn: '日均用电量为 0 时计算容量为 0 Ah，但存在峰值负载功率，请校核日均用电量或按峰值功率选型。',
    voltageMismatchMsg: (pack: string, sys: string) =>
      `成组电压 ${pack} V 与母线电压 ${sys} V 不匹配（偏差超过 2%），已按成组电压折算并联数以免欠容；请改用与母线电压匹配的电池规格。`,
    packVoltage: '成组后实际电压',
    cRateOk: (c: number) => `峰值放电倍率为 ${c.toFixed(2)}C，处于安全持续放电区间。`,
    cRateWarnLead: (c: number) => `铅酸电池峰值放电倍率 ${c.toFixed(2)}C > 0.5C，电压跌落与寿命衰减显著，建议增大容量或提高系统电压。`,
    cRateWarnLfp: (c: number) => `磷酸铁锂峰值放电倍率 ${c.toFixed(2)}C > 1.0C，需确认电芯及 BMS 支持高倍率放电，或适当扩容。`,
    invalidInput: '请输入有效正数参数：日用电量 ≥ 0、自给天数 > 0、DOD 在 (0, 1]、电压 > 0、效率在 (0, 1]、温度系数在 (0, 100]、峰值功率 ≥ 0、单块电压与容量 > 0。',
  },
  en: {
    title: 'Off-grid Battery Capacity & Pack Config',
    description:
      'Estimates nominal battery bank capacity (Ah / kWh) from daily load, autonomy days, DOD, temperature derating, and DC voltage; computes series-parallel pack configuration (S×P), weight, safe power, and peak C-rate check.',
    note: 'Account for cold-weather capacity derating (typically 75%–85%) and cycle life fade. Continuous discharge should stay ≤ 0.5C for lead-acid and ≤ 1.0C for standard LiFePO4 (≤ 0.5C continuous). Pack weight uses ~105 Wh/kg (LFP) or ~35 Wh/kg (lead-acid).',
    dailyLoad: 'Daily average load',
    dailyLoadUnit: 'Wh/day',
    autonomyDays: 'Autonomy days (backup without sun)',
    dayUnit: 'days',
    autonomyWarn: 'Typical off-grid autonomy is 1–7 days; higher values increase battery cost steeply',
    batteryType: 'Battery chemistry (sets DOD)',
    batteryTypeLead: 'Lead-acid battery (DOD ≈ 50%)',
    batteryTypeLithium: 'LiFePO4 battery (DOD ≈ 80%)',
    batteryTypeCustom: 'Custom DOD',
    customDod: 'Custom depth of discharge DOD',
    voltagePresets: 'Common DC bus voltage presets',
    systemVoltage: 'System DC voltage',
    efficiency: 'Line/conversion overall efficiency η',
    efficiencyWarn: 'Line/conversion overall efficiency is typically 0.85–0.95 — verify your assumption if outside this range',
    tempDerating: 'Temperature / aging retention factor',
    tempWarn: 'Use 100% at ambient; cold climates or EOL margin typically use 75%–90%',
    peakLoad: 'Peak load power (for C-rate check)',
    blockGroup: 'Cell / Module Series-Parallel Config (S×P)',
    blockVoltage: 'Single block/cell voltage',
    blockAh: 'Single block/cell capacity',
    utilTitle: 'Battery Safety & Utilization',
    utilCRate: 'Peak C-Rate / Chemistry Limit',
    utilDod: 'Design DOD',
    utilTemp: 'Temperature Retention',
    kpiAh: 'Nominal Capacity',
    kpiKwh: 'Nominal Energy',
    kpiCRate: 'Peak C-Rate',
    dod: 'Depth of discharge DOD',
    usableKwh: 'Required usable storage energy',
    capacityAh: 'Required nominal capacity (Ah)',
    capacityKwh: 'Required nominal energy (kWh)',
    packConfig: 'Recommended pack config (S × P)',
    blockUnit: 'units',
    actualBankKwh: 'Actual configured bank energy',
    safeContPower: 'Safe continuous charge/discharge power',
    estWeight: 'Estimated battery bank weight',
    maxCurrent: 'Peak DC discharge current',
    cRate: 'Peak discharge C-rate',
    cRateZeroCapWarn: 'Computed capacity is 0 Ah (daily load = 0) while peak load > 0; check daily load or size by peak power.',
    voltageMismatchMsg: (pack: string, sys: string) =>
      `Pack voltage ${pack} V does not match the ${sys} V bus (deviation > 2%); parallel count has been rescaled to the pack voltage to avoid under-sizing. Choose a block matched to the bus voltage.`,
    packVoltage: 'Actual pack voltage',
    cRateOk: (c: number) => `Peak discharge rate is ${c.toFixed(2)}C — within normal continuous discharge limits.`,
    cRateWarnLead: (c: number) => `Lead-acid peak rate ${c.toFixed(2)}C exceeds 0.5C — significant voltage sag & cycle loss; increase bank size or voltage.`,
    cRateWarnLfp: (c: number) => `Peak rate ${c.toFixed(2)}C exceeds 1.0C — verify cell & BMS high-rate spec or upsize the bank.`,
    invalidInput: 'Enter valid inputs: daily load ≥ 0, autonomy > 0, DOD in (0, 1], voltages > 0, efficiency in (0, 1], derating in (0, 100], peak load ≥ 0, block Ah > 0.',
  },
};

export interface BatteryCapacityParams {
  dailyLoad: number;
  autonomyDays: number;
  batteryType: string;
  customDod: number;
  systemVoltage: number;
  efficiency: number;
  tempDerating: number;
  peakLoadW: number;
  blockVoltage: number;
  blockAh: number;
}

/** 离网蓄电池容量（纯函数）：C_Ah = E·N / (DoD · U · η · T) */
export function computeBatteryCapacity(params: BatteryCapacityParams) {
  const { dailyLoad, autonomyDays, batteryType, customDod, systemVoltage, efficiency, tempDerating, peakLoadW, blockVoltage, blockAh } = params;
    const dod = batteryType === 'custom' ? customDod : (DOD_PRESETS[batteryType] ?? 0.8);
    const valid =
      Number.isFinite(dailyLoad) &&
      dailyLoad >= 0 &&
      Number.isFinite(autonomyDays) &&
      autonomyDays > 0 &&
      Number.isFinite(dod) &&
      dod > 0 &&
      dod <= 1 &&
      Number.isFinite(systemVoltage) &&
      systemVoltage > 0 &&
      Number.isFinite(efficiency) &&
      efficiency > 0 &&
      efficiency <= 1 &&
      Number.isFinite(tempDerating) &&
      tempDerating > 0 &&
      tempDerating <= 100 &&
      Number.isFinite(peakLoadW) &&
      peakLoadW >= 0 &&
      Number.isFinite(blockVoltage) &&
      blockVoltage > 0 &&
      Number.isFinite(blockAh) &&
      blockAh > 0;
    if (!valid) return null;

    const tempFactor = tempDerating / 100;
    const usableKwh = (dailyLoad * autonomyDays) / (efficiency * 1000);
    const capacityAh = (dailyLoad * autonomyDays) / (dod * systemVoltage * efficiency * tempFactor);
    const capacityKwh = (capacityAh * systemVoltage) / 1000;
    const maxCurrentA = peakLoadW / (systemVoltage * efficiency);
    const cRate = capacityAh > 0 ? maxCurrentA / capacityAh : peakLoadW > 0 ? null : 0;
    const cLimit = batteryType === 'lead' ? 0.5 : 1.0;
    const cRateExceeded = cRate !== null && cRate > cLimit;

    const seriesCount = Math.max(1, Math.round(systemVoltage / blockVoltage));
    const packVoltage = seriesCount * blockVoltage;
    // 成组电压与母线电压偏差超过 2% 时，按母线电压的容量口径会欠容，须警告并按成组电压折算所需并联数
    const voltageMismatchPct = systemVoltage > 0 ? Math.abs(packVoltage - systemVoltage) / systemVoltage * 100 : 0;
    const voltageMismatch = voltageMismatchPct > 2;
    const effectiveCapacityAh = voltageMismatch && packVoltage > 0 ? capacityAh * (systemVoltage / packVoltage) : capacityAh;
    const parallelCount = effectiveCapacityAh > 0 ? Math.max(1, Math.ceil(effectiveCapacityAh / blockAh)) : 0;
    const totalBlocks = seriesCount * parallelCount;
    const actualBankKwh = (seriesCount * blockVoltage * parallelCount * blockAh) / 1000;
    const kgPerKwh = batteryType === 'lead' ? 28.5 : 9.5;
    const estWeightKg = actualBankKwh * kgPerKwh;
    const safeContPowerKw = actualBankKwh * (batteryType === 'lead' ? 0.2 : 0.5);

    return {
      dod,
      usableKwh,
      capacityAh,
      capacityKwh,
      maxCurrentA,
      cRate,
      cLimit,
      cRateExceeded,
      seriesCount,
      parallelCount,
      totalBlocks,
      actualBankKwh,
      estWeightKg,
      safeContPowerKw,
      packVoltage,
      voltageMismatch,
      voltageMismatchPct,
    };
}

export default function BatteryCapacity() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, setState, reset } = useCalcState('battery-capacity', DEFAULTS);
  const { dailyLoad, autonomyDays, batteryType, customDod, systemVoltage, efficiency, tempDerating, peakLoadW, blockVoltage, blockAh } = state;

  const result = useMemo(
    () =>
      computeBatteryCapacity({
        dailyLoad,
        autonomyDays,
        batteryType,
        customDod,
        systemVoltage,
        efficiency,
        tempDerating,
        peakLoadW,
        blockVoltage,
        blockAh,
      }),
    [dailyLoad, autonomyDays, batteryType, customDod, systemVoltage, efficiency, tempDerating, peakLoadW, blockVoltage, blockAh],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiAh, value: result.capacityAh.toFixed(1), unit: 'Ah', tone: 'good' },
        { label: copy.kpiKwh, value: result.capacityKwh.toFixed(2), unit: 'kWh', tone: 'good' },
        {
          label: copy.kpiCRate,
          value: result.cRate === null ? '—' : result.cRate.toFixed(2),
          unit: result.cRate === null ? undefined : 'C',
          tone: result.cRate === null || result.cRateExceeded ? 'warn' : 'good',
        },
      ]
    : [{ label: copy.kpiAh, value: '—', unit: 'Ah', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      {result ? (
        <div className="calc-diagram-wrap">
          <UtilizationBarGroup
            title={copy.utilTitle}
            items={[
              {
                label: copy.utilCRate,
                ratioPct: result.cRate === null ? 100 : (result.cRate / result.cLimit) * 100,
                detail: result.cRate === null ? '—' : `${result.cRate.toFixed(2)}C / ${result.cLimit}C`,
                limitPct: 100,
              },
              {
                label: copy.utilDod,
                ratioPct: result.dod * 100,
                detail: `${(result.dod * 100).toFixed(0)}%`,
                limitPct: 85,
              },
              {
                label: copy.utilTemp,
                ratioPct: tempDerating,
                detail: `${tempDerating.toFixed(0)}%`,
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
              label={copy.autonomyDays}
              unit={copy.dayUnit}
              value={autonomyDays}
              onChange={(v) => setField('autonomyDays', v)}
              step={0.5}
              min={0.5}
              rangeHint={{ min: 1, max: 7, message: copy.autonomyWarn }}
            />
            <SelectField
              label={copy.batteryType}
              value={batteryType}
              onChange={(v) => setField('batteryType', v)}
              options={[
                { value: 'lead', label: copy.batteryTypeLead },
                { value: 'lithium', label: copy.batteryTypeLithium },
                { value: 'custom', label: copy.batteryTypeCustom },
              ]}
            />
            {batteryType === 'custom' ? (
              <NumberField
                label={copy.customDod}
                value={customDod}
                onChange={(v) => setField('customDod', v)}
                step={0.05}
                min={0.1}
                max={1}
              />
            ) : null}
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
            <div className="calc-row-2col">
              <NumberField
                label={copy.efficiency}
                value={efficiency}
                onChange={(v) => setField('efficiency', v)}
                step={0.01}
                min={0.5}
                max={1}
                rangeHint={{ min: 0.85, max: 0.95, message: copy.efficiencyWarn }}
              />
              <NumberField
                label={copy.tempDerating}
                unit="%"
                value={tempDerating}
                onChange={(v) => setField('tempDerating', v)}
                step={5}
                min={50}
                max={100}
                rangeHint={{ min: 70, max: 100, message: copy.tempWarn }}
              />
            </div>
            <NumberField
              label={copy.peakLoad}
              unit="W"
              value={peakLoadW}
              onChange={(v) => setField('peakLoadW', v)}
              step={100}
              min={0}
            />
            <div className="calc-group-label">{copy.blockGroup}</div>
            <div className="preset-bar">
              {BLOCK_PRESETS.map((b) => {
                const isActive = Math.abs(blockVoltage - b.v) < 0.01 && blockAh === b.ah;
                return (
                  <button
                    key={b.id}
                    type="button"
                    className={`preset-btn ${isActive ? 'active' : ''}`}
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        blockVoltage: b.v,
                        blockAh: b.ah,
                      }))
                    }
                  >
                    {b.label}
                  </button>
                );
              })}
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.blockVoltage}
                unit="V"
                value={blockVoltage}
                onChange={(v) => setField('blockVoltage', v)}
                step={0.1}
                min={1}
              />
              <NumberField
                label={copy.blockAh}
                unit="Ah"
                value={blockAh}
                onChange={(v) => setField('blockAh', v)}
                step={10}
                min={1}
              />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.dod} value={(result.dod * 100).toFixed(0)} unit="%" />
              <ResultRow label={copy.usableKwh} value={result.usableKwh.toFixed(2)} unit="kWh" />
              <ResultRow label={copy.capacityAh} value={result.capacityAh.toFixed(1)} unit="Ah" tone="good" />
              <ResultRow label={copy.capacityKwh} value={result.capacityKwh.toFixed(2)} unit="kWh" tone="good" />
              <ResultRow
                label={copy.packConfig}
                value={`${result.seriesCount}S × ${result.parallelCount}P = ${result.totalBlocks}`}
                unit={copy.blockUnit}
                tone="good"
              />
              <ResultRow label={copy.actualBankKwh} value={result.actualBankKwh.toFixed(2)} unit="kWh" />
              <ResultRow label={copy.safeContPower} value={result.safeContPowerKw.toFixed(2)} unit="kW" />
              <ResultRow label={copy.packVoltage} value={result.packVoltage.toFixed(1)} unit="V" tone={result.voltageMismatch ? 'warn' : 'default'} />
              <ResultRow label={copy.estWeight} value={result.estWeightKg.toFixed(0)} unit="kg" />
              {result.voltageMismatch ? (
                <ResultMessage tone="warn">
                  {copy.voltageMismatchMsg(result.packVoltage.toFixed(1), systemVoltage.toFixed(1))}
                </ResultMessage>
              ) : null}
              <ResultRow label={copy.maxCurrent} value={result.maxCurrentA.toFixed(1)} unit="A" />
              <ResultRow
                label={copy.cRate}
                value={result.cRate === null ? '—' : result.cRate.toFixed(2)}
                unit={result.cRate === null ? undefined : 'C'}
                tone={result.cRate === null || result.cRateExceeded ? 'warn' : 'good'}
              />
              <ResultMessage tone={result.cRate === null || result.cRateExceeded ? 'warn' : 'good'}>
                {result.cRate === null
                  ? copy.cRateZeroCapWarn
                  : result.cRateExceeded
                    ? batteryType === 'lead'
                      ? copy.cRateWarnLead(result.cRate)
                      : copy.cRateWarnLfp(result.cRate)
                    : copy.cRateOk(result.cRate)}
              </ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.capacityAh} value="—" unit="Ah" tone="bad" />
              <ResultMessage tone="bad">{copy.invalidInput}</ResultMessage>
            </>
          )
        }
      />
    </CalcPage>
  );
}
