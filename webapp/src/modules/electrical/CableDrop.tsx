import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import CableDropChart from '../../components/visuals/CableDropChart';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const RESISTIVITY: Record<string, number> = { copper: 0.0184, aluminum: 0.029 };
const STANDARD_SECTIONS = [1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400];

interface CablePreset {
  id: string;
  labelZh: string;
  labelEn: string;
  system: 'dc' | 'ac' | 'ac1';
  material: 'copper' | 'aluminum';
  current: number;
  length: number;
  section: number;
  voltage: number;
  cosPhi: number;
  ampacityLimit: number;
  targetDropPct: string;
  derateFactor: number;
  parallelRuns: number;
}

const PRESETS: CablePreset[] = [
  {
    id: 'dc1500',
    labelZh: '1500V 组串直流',
    labelEn: '1500V DC String',
    system: 'dc',
    material: 'copper',
    current: 15,
    length: 80,
    section: 4,
    voltage: 1500,
    cosPhi: 1,
    ampacityLimit: 44,
    targetDropPct: '2',
    derateFactor: 0.9,
    parallelRuns: 1,
  },
  {
    id: 'dc1000',
    labelZh: '1000V 汇流直流',
    labelEn: '1000V DC Combiner',
    system: 'dc',
    material: 'copper',
    current: 120,
    length: 100,
    section: 50,
    voltage: 1000,
    cosPhi: 1,
    ampacityLimit: 170,
    targetDropPct: '2',
    derateFactor: 0.85,
    parallelRuns: 1,
  },
  {
    id: 'ac380',
    labelZh: '380V 三相交流',
    labelEn: '380V 3φ AC',
    system: 'ac',
    material: 'copper',
    current: 150,
    length: 60,
    section: 70,
    voltage: 380,
    cosPhi: 0.98,
    ampacityLimit: 210,
    targetDropPct: '3',
    derateFactor: 0.85,
    parallelRuns: 1,
  },
  {
    id: 'ac220',
    labelZh: '220V 户用单相',
    labelEn: '220V 1φ AC',
    system: 'ac1',
    material: 'copper',
    current: 32,
    length: 40,
    section: 6,
    voltage: 220,
    cosPhi: 0.95,
    ampacityLimit: 44,
    targetDropPct: '3',
    derateFactor: 0.9,
    parallelRuns: 1,
  },
];

const DERATE_PRESETS = [
  { id: '1.0', val: 1.0, zh: '1.0 (标准空气)', en: '1.0 (Free air)' },
  { id: '0.85', val: 0.85, zh: '0.85 (40°C/穿管)', en: '0.85 (40°C/Conduit)' },
  { id: '0.75', val: 0.75, zh: '0.75 (多根并列)', en: '0.75 (Grouped)' },
];

const DEFAULTS = {
  system: 'dc' as 'dc' | 'ac' | 'ac1',
  material: 'copper' as 'copper' | 'aluminum',
  current: 20,
  length: 80,
  section: 6,
  voltage: 600,
  cosPhi: 0.98,
  ampacityLimit: 44,
  derateFactor: 1.0,
  parallelRuns: 1,
  targetDropPct: '2',
  fullLoadHours: 1200,
  ikKa: 0,
  tSec: 0.1,
  thermalK: 143,
  activePreset: '',
};

const COPY = {
  zh: {
    thermalGroup: '短路热稳定（可选）',
    ikKa: '预期短路电流 Ik',
    tSec: '保护动作时间 t',
    thermalK: '热稳定系数 k',
    thermalKHelp: 'PVC 铜 115 / 铝 76；XLPE 铜 143 / 铝 94；裸导体铜 176 / 铝 116',
    sMinThermal: '最小热稳定截面',
    thermalOk: '热稳定判定',
    thermalPass: '满足',
    thermalFail: '截面不足',
    thermalRecMsg: (s: string, runs: string) => `热稳定截面不足：按 Ik、t 与热稳定系数 k 反算，建议至少采用 ${runs} 根并联 × ≥${s} mm² 的电缆（或缩短保护动作时间）。`,
    title: '电缆压降与载流量校核',
    description:
      '估算直流二线制、单相交流或三相交流线路的电压降百分比、线损功率、年损耗电量与目标压降下的最大允许敷设长度 L_max，支持并列拼数与载流量环境修正系数校核（交流按纯电阻简化）。',
    note: '电缆基础载流量请依据产品技术参数表填入，并通过修正系数 k_derate（环境温度、敷设方式、并列根数修正乘积）折算；光伏直流侧一般建议压降 ≤2%，交流并网侧 ≤3%～5%，具体限值以设计规范或招标要求为准。',
    presetsLabel: '常用光伏回路预设',
    system: '线路类型',
    systemDc: '直流二线制（光伏组串/汇流）',
    systemAc: '三相交流（简化，忽略电抗）',
    systemAc1: '单相交流二线制（户用/辅助回路）',
    material: '导体材质',
    materialCopper: '铜芯（ρ≈0.0184 Ω·mm²/m）',
    materialAluminum: '铝芯（ρ≈0.0290 Ω·mm²/m）',
    current: '线路电流 I',
    length: '电缆单程长度 L',
    section: '单根电缆截面 S',
    parallelRuns: '每相/极并联根数',
    parallelUnit: '根',
    voltage: '系统电压 U',
    voltageWarn: '常见光伏交直流系统电压为 100～1500 V，请核实输入',
    cosPhi: '功率因数 cosφ',
    cosPhiWarn: '交流功率因数通常为 0.80～1.00，请核实取值',
    ampacityLimit: '单根电缆额定载流量（样本值）',
    deratePresetLabel: '载流量修正系数 k_derate 快捷预设',
    derateFactor: '载流量综合修正系数 k_derate',
    derateWarn: '综合温度与并列敷设修正系数通常在 0.50～1.00 之间',
    targetDropPct: '目标压降上限',
    targetDrop15: '1.5%（严苛直流/长距离）',
    targetDrop2: '2.0%（光伏直流常规推荐）',
    targetDrop3: '3.0%（光伏交流常规推荐）',
    targetDrop5: '5.0%（通用配电上限）',
    fullLoadHours: '年等效满发小时数',
    fullLoadHoursUnit: 'h/年',
    fullLoadHoursWarn: '常规光伏年等效利用小时数多在 600～2400 h/年之间',
    dU: '线路电压降 ΔU',
    dUPercent: '电压降百分比 ΔU%',
    effectiveAmpacity: '修正后总允许载流量',
    maxLength: '当前截面最大允许长度 L_max',
    powerLoss: '线路有功损耗 P_loss',
    powerLossPct: '线路功率损耗率',
    annualLoss: '估算年损耗电量',
    annualLossUnit: 'kWh/年',
    minSection: '满足目标压降最小单根理论截面',
    recommendedSection: '推荐标准电缆截面（按压降）',
    parallelHint: (maxS: number) => `> ${maxS} mm²（建议增加并联根数）`,
    parallelShort: (maxS: number) => `>${maxS}`,
    ampacityOk: '载流量校核',
    pass: '满足',
    fail: '不满足',
    kpiDrop: '电压降 ΔU%',
    kpiRecSection: '推荐标准截面',
    kpiMaxLen: '最大允许长度',
    chartTitle: '相邻单根标准截面压降对比',
    chartTarget: '目标',
    chartLimit: '上限',
    invalidMsg:
      '请检查输入：截面、电压、载流量、修正系数须 > 0，并联根数须为 ≥ 1 整数，电流、长度与小时数须 ≥ 0，交流功率因数须在 (0, 1] 之间。',
    failMsg: (eff: string) => `线路电流已超过修正后允许载流量（${eff} A），请加大截面、增加并联根数或改善敷设散热条件。`,
    dropWarnMsg: (pct: string, target: string) => `当前电压降 ${pct}% 已超过目标上限 ${target}%，建议参照推荐标准截面进行选型或缩短路径。`,
    dropBadMsg: (pct: string) => `当前电压降 ${pct}% 已超过 5% 常规上限，压降与线损过大，请加大电缆截面。`,
    parallelMsg: '按目标压降所需的单根截面已超过 400 mm²，建议增加“每相/极并联根数”或提高系统电压等级。',
  },
  en: {
    thermalGroup: 'Short-circuit thermal (optional)',
    ikKa: 'Prospective fault current Ik',
    tSec: 'Clearing time t',
    thermalK: 'Thermal constant k',
    thermalKHelp: 'PVC Cu 115 / Al 76; XLPE Cu 143 / Al 94; bare Cu 176 / Al 116',
    sMinThermal: 'Minimum thermal section',
    thermalOk: 'Thermal check',
    thermalPass: 'Pass',
    thermalFail: 'Section too small',
    thermalRecMsg: (s: string, runs: string) =>
      `Thermal section insufficient: per Ik, t and k, use at least ${runs} parallel run(s) × ≥${s} mm² (or reduce the clearing time).`,
    title: 'Cable Voltage Drop & Ampacity Check',
    description:
      'Estimates voltage drop %, power loss, annual energy loss and max allowable cable length L_max for DC two-wire, 1-phase AC or 3-phase AC circuits, with parallel run count and ampacity derating factor.',
    note: 'Enter datasheet cable ampacity and apply k_derate (combined ambient temp, installation & grouping factor). Typical PV targets are ≤2% drop on DC and ≤3%–5% on AC; verify against project codes.',
    presetsLabel: 'Common PV circuit presets',
    system: 'Circuit type',
    systemDc: 'DC two-wire (PV string / combiner)',
    systemAc: 'Three-phase AC (simplified, ignores reactance)',
    systemAc1: 'Single-phase two-wire AC (residential / auxiliary)',
    material: 'Conductor material',
    materialCopper: 'Copper (ρ≈0.0184 Ω·mm²/m)',
    materialAluminum: 'Aluminum (ρ≈0.0290 Ω·mm²/m)',
    current: 'Circuit current I',
    length: 'Cable one-way length L',
    section: 'Single cable cross-section S',
    parallelRuns: 'Parallel cables per pole/phase',
    parallelUnit: 'runs',
    voltage: 'System voltage U',
    voltageWarn: 'Typical PV AC/DC system voltage is 100–1500 V — verify input',
    cosPhi: 'Power factor cosφ',
    cosPhiWarn: 'AC power factor is typically between 0.80 and 1.00 — verify this value',
    ampacityLimit: 'Single cable datasheet ampacity',
    deratePresetLabel: 'Ampacity derating k_derate presets',
    derateFactor: 'Combined derating factor k_derate',
    derateWarn: 'Combined temp & grouping derating factor is typically 0.50–1.00',
    targetDropPct: 'Target voltage drop limit',
    targetDrop15: '1.5% (strict DC / long run)',
    targetDrop2: '2.0% (typical PV DC target)',
    targetDrop3: '3.0% (typical PV AC target)',
    targetDrop5: '5.0% (general distribution limit)',
    fullLoadHours: 'Equivalent full-load hours',
    fullLoadHoursUnit: 'h/yr',
    fullLoadHoursWarn: 'Typical PV equivalent full-load hours range from 600 to 2400 h/yr',
    dU: 'Voltage drop ΔU',
    dUPercent: 'Voltage drop percentage ΔU%',
    effectiveAmpacity: 'Derated total ampacity',
    maxLength: 'Max allowable run length L_max',
    powerLoss: 'Line power loss P_loss',
    powerLossPct: 'Line power loss ratio',
    annualLoss: 'Est. annual energy loss',
    annualLossUnit: 'kWh/yr',
    minSection: 'Min theoretical section per run (for ΔU%)',
    recommendedSection: 'Recommended standard section (for ΔU%)',
    parallelHint: (maxS: number) => `> ${maxS} mm² (increase parallel runs)`,
    parallelShort: (maxS: number) => `>${maxS}`,
    ampacityOk: 'Ampacity check',
    pass: 'Pass',
    fail: 'Fail',
    kpiDrop: 'Voltage Drop',
    kpiRecSection: 'Rec. Section',
    kpiMaxLen: 'Max Run L_max',
    chartTitle: 'ΔU% across adjacent single-run sections',
    chartTarget: 'Target',
    chartLimit: 'Limit',
    invalidMsg:
      'Invalid inputs: section, voltage, ampacity & derating must be > 0; parallel runs integer ≥ 1; current, length & hours ≥ 0; AC cosφ in (0, 1].',
    failMsg: (eff: string) =>
      `Circuit current exceeds derated ampacity (${eff} A) — increase cross-section, add parallel runs, or improve cooling.`,
    dropWarnMsg: (pct: string, target: string) =>
      `Voltage drop (${pct}%) exceeds the ${target}% target — consider the recommended standard cross-section or shorter route.`,
    dropBadMsg: (pct: string) => `Voltage drop (${pct}%) exceeds the 5% upper limit — upgrade the cable cross-section.`,
    parallelMsg: 'Required single-run cross-section exceeds 400 mm² — increase parallel runs or use a higher voltage level.',
  },
};

export interface CableDropParams {
  system: 'dc' | 'ac' | 'ac1';
  material: 'copper' | 'aluminum';
  current: number;
  length: number;
  section: number;
  voltage: number;
  cosPhi: number;
  ampacityLimit: number;
  derateFactor: number;
  parallelRuns: number;
  targetDropPct: string;
  fullLoadHours: number;
  ikKa: number;
  tSec: number;
  thermalK: number;
}

/**
 * 电缆压降 / 载流量 / 热稳定校核（纯函数）。
 * 注意：IEC 体系综合修正系数 k_derate 恒 ≤ 1（温度、敷设、并列只减不增），
 * 上界按 1.0 校验，避免 >1 时把不安全截面放行。
 */
export function computeCableDrop(p: CableDropParams) {
  const { system, material, current, length, section, voltage, cosPhi, ampacityLimit, derateFactor, parallelRuns, targetDropPct, fullLoadHours, ikKa, tSec, thermalK } = p;

  const targetPct = parseFloat(targetDropPct);
  const valid =
    Number.isFinite(current) &&
    Number.isFinite(length) &&
    Number.isFinite(section) &&
    Number.isFinite(voltage) &&
    Number.isFinite(ampacityLimit) &&
    Number.isFinite(derateFactor) &&
    Number.isFinite(parallelRuns) &&
    Number.isFinite(fullLoadHours) &&
    Number.isFinite(targetPct) &&
    current >= 0 &&
    length >= 0 &&
    section > 0 &&
    voltage > 0 &&
    ampacityLimit > 0 &&
    derateFactor > 0 &&
    derateFactor <= 1 &&
    Number.isInteger(parallelRuns) &&
    parallelRuns >= 1 &&
    fullLoadHours >= 0 &&
    targetPct > 0 &&
    Number.isFinite(tSec) &&
    tSec > 0 &&
    Number.isFinite(thermalK) &&
    thermalK > 0 &&
    Number.isFinite(ikKa) &&
    ikKa >= 0 &&
    (system === 'dc' || (Number.isFinite(cosPhi) && cosPhi > 0 && cosPhi <= 1));

  if (!valid) {
    return { valid: false as const };
  }

  const rho = RESISTIVITY[material] ?? RESISTIVITY.copper;
  const dropFactor = system === 'dc' ? 2 : system === 'ac1' ? 2 * cosPhi : Math.sqrt(3) * cosPhi;
  const effectiveSection = section * parallelRuns;
  const effectiveAmpacity = ampacityLimit * derateFactor * parallelRuns;

  const dU = (dropFactor * current * length * rho) / effectiveSection;
  const dUPercent = (dU / voltage) * 100;

  const lineCount = system === 'ac' ? 3 : 2;
  const powerLossW = lineCount * current * current * ((rho * length) / effectiveSection);
  const systemPowerW =
    system === 'dc' ? voltage * current : system === 'ac1' ? voltage * current * cosPhi : Math.sqrt(3) * voltage * current * cosPhi;
  const powerLossPct = systemPowerW > 0 ? (powerLossW / systemPowerW) * 100 : 0;
  const annualLossKwh = (powerLossW * fullLoadHours) / 1000;

  const allowedDU = voltage * (targetPct / 100);
  const minSectionPerRun = allowedDU > 0 ? (dropFactor * current * length * rho) / (allowedDU * parallelRuns) : 0;
  const recommendedSection =
    minSectionPerRun === 0 ? STANDARD_SECTIONS[0] : (STANDARD_SECTIONS.find((s) => s >= minSectionPerRun) ?? null);
  const maxLengthM = current > 0 ? (allowedDU * effectiveSection) / (dropFactor * current * rho) : null;
  const ampacityOk = current <= effectiveAmpacity;
  const sMinThermal = ikKa > 0 ? (ikKa * 1000 * Math.sqrt(tSec)) / thermalK : null;
  const thermalOk = sMinThermal === null ? null : effectiveSection >= sMinThermal;
  // 热稳定不满足时给出建议截面（同级并联数下第一个满足 sEff ≥ S_min 的标准截面）
  const thermalRecSection =
    sMinThermal === null || thermalOk
      ? null
      : (STANDARD_SECTIONS.find((s) => s * parallelRuns >= sMinThermal) ?? null);

  const idx = STANDARD_SECTIONS.findIndex((s) => s >= section);
  const center = idx >= 0 ? idx : STANDARD_SECTIONS.length - 1;
  const start = Math.max(0, Math.min(STANDARD_SECTIONS.length - 5, center - 2));
  const slice = STANDARD_SECTIONS.slice(start, start + 5);
  const candidateSections = slice.some((s) => Math.abs(s - section) < 0.01)
    ? slice
    : [...slice.slice(0, 4), section].sort((a, b) => a - b);
  const candidates = candidateSections.map((s) => ({
    section: s,
    dropPct: ((dropFactor * current * length * rho) / (s * parallelRuns) / voltage) * 100,
    active: Math.abs(s - section) < 0.01,
  }));

  return {
    valid: true as const,
    dU,
    dUPercent,
    effectiveAmpacity,
    maxLengthM,
    powerLossW,
    powerLossPct,
    annualLossKwh,
    minSectionPerRun,
    recommendedSection,
    ampacityOk,
    targetPct,
    candidates,
    sMinThermal,
    thermalOk,
    thermalRecSection,
  };
}

export default function CableDrop() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, setState, reset } = useCalcState('cable-drop', DEFAULTS);
  const {
    system,
    material,
    current,
    length,
    section,
    voltage,
    cosPhi,
    ampacityLimit,
    derateFactor,
    parallelRuns,
    targetDropPct,
    fullLoadHours,
    ikKa,
    tSec,
    thermalK,
    activePreset,
  } = state;

  const applyPreset = (p: CablePreset) => {
    setState((prev) => ({
      ...prev,
      activePreset: p.id,
      system: p.system,
      material: p.material,
      current: p.current,
      length: p.length,
      section: p.section,
      voltage: p.voltage,
      cosPhi: p.cosPhi,
      ampacityLimit: p.ampacityLimit,
      targetDropPct: p.targetDropPct,
      derateFactor: p.derateFactor,
      parallelRuns: p.parallelRuns,
    }));
  };

  const result = useMemo(
    () =>
      computeCableDrop({
        system,
        material,
        current,
        length,
        section,
        voltage,
        cosPhi,
        ampacityLimit,
        derateFactor,
        parallelRuns,
        targetDropPct,
        fullLoadHours,
        ikKa,
        tSec,
        thermalK,
      }),
    [system, material, current, length, section, voltage, cosPhi, ampacityLimit, derateFactor, parallelRuns, targetDropPct, fullLoadHours, ikKa, tSec, thermalK],
  );

  const dropTone: 'default' | 'good' | 'warn' | 'bad' = !result.valid
    ? 'default'
    : result.dUPercent <= result.targetPct
      ? 'good'
      : result.dUPercent <= 5
        ? 'warn'
        : 'bad';

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiDrop, value: result.dUPercent.toFixed(2), unit: '%', tone: dropTone },
        {
          label: copy.kpiRecSection,
          value:
            result.recommendedSection !== null
              ? parallelRuns > 1
                ? `${parallelRuns}×${result.recommendedSection}`
                : String(result.recommendedSection)
              : copy.parallelShort(STANDARD_SECTIONS[STANDARD_SECTIONS.length - 1]),
          unit: result.recommendedSection !== null ? 'mm²' : undefined,
          tone: result.recommendedSection !== null ? 'good' : 'warn',
        },
        {
          label: copy.kpiMaxLen,
          value: result.maxLengthM !== null ? result.maxLengthM.toFixed(1) : '∞',
          unit: result.maxLengthM !== null ? 'm' : undefined,
          tone: result.maxLengthM === null || length <= result.maxLengthM ? 'good' : 'warn',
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
            <div className="calc-group-label">{copy.presetsLabel}</div>
            <div className="preset-bar">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`preset-btn${activePreset === p.id ? ' active' : ''}`}
                  onClick={() => applyPreset(p)}
                >
                  {locale === 'zh' ? p.labelZh : p.labelEn}
                </button>
              ))}
            </div>
            <SelectField
              label={copy.system}
              value={system}
              onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', system: v as 'dc' | 'ac' | 'ac1' }))}
              options={[
                { value: 'dc', label: copy.systemDc },
                { value: 'ac', label: copy.systemAc },
                { value: 'ac1', label: copy.systemAc1 },
              ]}
            />
            <SelectField
              label={copy.material}
              value={material}
              onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', material: v as 'copper' | 'aluminum' }))}
              options={[
                { value: 'copper', label: copy.materialCopper },
                { value: 'aluminum', label: copy.materialAluminum },
              ]}
            />
            <NumberField
              label={copy.current}
              unit="A"
              value={current}
              onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', current: v }))}
              step={0.5}
              min={0}
            />
            <NumberField
              label={copy.length}
              unit="m"
              value={length}
              onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', length: v }))}
              step={1}
              min={0}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.section}
                unit="mm²"
                value={section}
                onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', section: v }))}
                step={0.5}
                min={0.5}
              />
              <NumberField
                label={copy.parallelRuns}
                unit={copy.parallelUnit}
                value={parallelRuns}
                onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', parallelRuns: v }))}
                step={1}
                min={1}
              />
            </div>
            <NumberField
              label={copy.voltage}
              unit="V"
              value={voltage}
              onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', voltage: v }))}
              step={1}
              min={1}
              rangeHint={{ min: 100, max: 1500, message: copy.voltageWarn }}
            />
            {system !== 'dc' ? (
              <NumberField
                label={copy.cosPhi}
                value={cosPhi}
                onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', cosPhi: v }))}
                step={0.01}
                min={0.1}
                max={1}
                rangeHint={{ min: 0.8, max: 1, message: copy.cosPhiWarn }}
              />
            ) : null}
            <NumberField
              label={copy.ampacityLimit}
              unit="A"
              value={ampacityLimit}
              onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', ampacityLimit: v }))}
              step={1}
              min={0.1}
            />
            <div className="calc-group-label">{copy.deratePresetLabel}</div>
            <div className="preset-bar">
              {DERATE_PRESETS.map((dp) => (
                <button
                  key={dp.id}
                  type="button"
                  className={`preset-btn${Math.abs(derateFactor - dp.val) < 0.005 ? ' active' : ''}`}
                  onClick={() => setField('derateFactor', dp.val)}
                >
                  {locale === 'zh' ? dp.zh : dp.en}
                </button>
              ))}
            </div>
            <NumberField
              label={copy.derateFactor}
              value={derateFactor}
              onChange={(v) => setField('derateFactor', v)}
              step={0.05}
              min={0.2}
              max={1}
              rangeHint={{ min: 0.5, max: 1.0, message: copy.derateWarn }}
            />
            <SelectField
              label={copy.targetDropPct}
              value={targetDropPct}
              onChange={(v) => setState((prev) => ({ ...prev, activePreset: '', targetDropPct: v }))}
              options={[
                { value: '1.5', label: copy.targetDrop15 },
                { value: '2', label: copy.targetDrop2 },
                { value: '3', label: copy.targetDrop3 },
                { value: '5', label: copy.targetDrop5 },
              ]}
            />
            <NumberField
              label={copy.fullLoadHours}
              unit={copy.fullLoadHoursUnit}
              value={fullLoadHours}
              onChange={(v) => setField('fullLoadHours', v)}
              step={50}
              min={0}
              rangeHint={{ min: 600, max: 2400, message: copy.fullLoadHoursWarn }}
            />
            <div className="calc-group-label">{copy.thermalGroup}</div>
            <div className="calc-row-3col">
              <NumberField
                label={copy.ikKa}
                unit="kA"
                value={ikKa}
                onChange={(v) => setField('ikKa', v)}
                step={0.5}
                min={0}
              />
              <NumberField
                label={copy.tSec}
                unit="s"
                value={tSec}
                onChange={(v) => setField('tSec', v)}
                step={0.05}
                min={0.005}
              />
              <NumberField
                label={copy.thermalK}
                help={copy.thermalKHelp}
                value={thermalK}
                onChange={(v) => setField('thermalK', v)}
                step={1}
                min={50}
              />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.dU} value="—" unit="V" />
              <ResultRow label={copy.dUPercent} value="—" unit="%" />
              <ResultRow label={copy.recommendedSection} value="—" unit="mm²" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : (
            <>
              <div className="calc-diagram-wrap">
                <CableDropChart
                  dropPct={result.dUPercent}
                  targetPct={result.targetPct}
                  maxCodePct={5}
                  candidates={result.candidates}
                  labels={{ title: copy.chartTitle, target: copy.chartTarget, codeLimit: copy.chartLimit }}
                />
              </div>
              <ResultRow label={copy.dU} value={result.dU.toFixed(2)} unit="V" />
              <ResultRow label={copy.dUPercent} value={result.dUPercent.toFixed(2)} unit="%" tone={dropTone} />
              <ResultRow
                label={copy.maxLength}
                value={result.maxLengthM !== null ? result.maxLengthM.toFixed(1) : '∞'}
                unit={result.maxLengthM !== null ? 'm' : undefined}
                tone={result.maxLengthM === null || length <= result.maxLengthM ? 'good' : 'warn'}
              />
              <ResultRow label={copy.powerLoss} value={result.powerLossW.toFixed(1)} unit="W" />
              <ResultRow label={copy.powerLossPct} value={result.powerLossPct.toFixed(2)} unit="%" />
              <ResultRow label={copy.annualLoss} value={result.annualLossKwh.toFixed(1)} unit={copy.annualLossUnit} />
              <ResultRow label={copy.minSection} value={result.minSectionPerRun.toFixed(2)} unit="mm²" />
              <ResultRow
                label={copy.recommendedSection}
                value={
                  result.recommendedSection !== null
                    ? parallelRuns > 1
                      ? `${parallelRuns} × ${result.recommendedSection}`
                      : String(result.recommendedSection)
                    : copy.parallelHint(STANDARD_SECTIONS[STANDARD_SECTIONS.length - 1])
                }
                unit={result.recommendedSection !== null ? 'mm²' : undefined}
                tone={result.recommendedSection !== null ? 'good' : 'warn'}
              />
              {result.sMinThermal !== null ? (
                <ResultRow label={copy.sMinThermal} value={result.sMinThermal.toFixed(2)} unit="mm²" />
              ) : null}
              {result.thermalOk !== null ? (
                <ResultRow
                  label={copy.thermalOk}
                  value={result.thermalOk ? copy.thermalPass : copy.thermalFail}
                  tone={result.thermalOk ? 'good' : 'bad'}
                />
              ) : null}
              {result.thermalOk === false && result.thermalRecSection !== null ? (
                <ResultMessage tone="warn">{copy.thermalRecMsg(String(result.thermalRecSection), String(parallelRuns))}</ResultMessage>
              ) : null}
              <ResultRow label={copy.effectiveAmpacity} value={result.effectiveAmpacity.toFixed(1)} unit="A" />
              <ResultRow
                label={copy.ampacityOk}
                value={result.ampacityOk ? copy.pass : copy.fail}
                tone={result.ampacityOk ? 'good' : 'bad'}
              />
              {!result.ampacityOk ? <ResultMessage tone="bad">{copy.failMsg(result.effectiveAmpacity.toFixed(1))}</ResultMessage> : null}
              {result.dUPercent > 5 ? (
                <ResultMessage tone="bad">{copy.dropBadMsg(result.dUPercent.toFixed(2))}</ResultMessage>
              ) : result.dUPercent > result.targetPct ? (
                <ResultMessage tone="warn">{copy.dropWarnMsg(result.dUPercent.toFixed(2), targetDropPct)}</ResultMessage>
              ) : null}
              {result.recommendedSection === null ? <ResultMessage tone="warn">{copy.parallelMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
