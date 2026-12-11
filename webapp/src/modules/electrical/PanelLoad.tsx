import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useSharedValues } from '../../state/sharedValues';
import { useCalcState } from '../../hooks/useCalcState';

const STANDARD_BREAKERS = [
  6, 10, 16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3200, 4000,
];

const CU_XLPE_AMPACITY = [
  { s: 2.5, amp: 24 },
  { s: 4, amp: 32 },
  { s: 6, amp: 41 },
  { s: 10, amp: 57 },
  { s: 16, amp: 76 },
  { s: 25, amp: 101 },
  { s: 35, amp: 125 },
  { s: 50, amp: 151 },
  { s: 70, amp: 192 },
  { s: 95, amp: 232 },
  { s: 120, amp: 269 },
  { s: 150, amp: 309 },
  { s: 185, amp: 353 },
  { s: 240, amp: 415 },
  { s: 300, amp: 477 },
];

interface CircuitItem {
  nameZh: string;
  nameEn: string;
  powerKw: number;
  kx: number;
  cosPhi: number;
}

interface CircuitPreset {
  id: string;
  labelZh: string;
  labelEn: string;
  nameZh: string;
  nameEn: string;
  powerKw: number;
  kx: number;
  cosPhi: number;
}

const CIRCUIT_PRESETS: CircuitPreset[] = [
  { id: 'inv', labelZh: '+ 逆变器汇流馈线', labelEn: '+ Inverter Feeder', nameZh: '逆变器馈线', nameEn: 'Inverter Feeder', powerKw: 50, kx: 1.0, cosPhi: 0.98 },
  { id: 'trk', labelZh: '+ 跟踪支架驱动', labelEn: '+ Tracker Drive', nameZh: '跟踪支架电源', nameEn: 'Tracker Drive', powerKw: 15, kx: 0.7, cosPhi: 0.85 },
  { id: 'aux', labelZh: '+ 照明/测控辅电', labelEn: '+ Aux / Monitoring', nameZh: '辅控与照明', nameEn: 'Aux & Lighting', powerKw: 10, kx: 0.8, cosPhi: 0.9 },
  { id: 'hvac', labelZh: '+ 暖通空调负荷', labelEn: '+ HVAC Cooling', nameZh: '暖通空调', nameEn: 'HVAC Cooling', powerKw: 20, kx: 0.85, cosPhi: 0.85 },
];

const DEFAULTS = {
  calcMode: 'single' as 'single' | 'multi',
  capacity: 100,
  demandFactor: 0.8,
  cosPhi: 0.9,
  coincidenceFactor: 0.9,
  circuits: [
    { nameZh: '逆变器汇流馈线', nameEn: 'Inverter Feeder', powerKw: 80, kx: 1.0, cosPhi: 0.98 },
    { nameZh: '箱变辅控与照明', nameEn: 'Aux & Lighting', powerKw: 20, kx: 0.8, cosPhi: 0.9 },
  ] as CircuitItem[],
  phase: 'three' as 'three' | 'single',
  voltage: 380,
  // 载流量表为「空气中、环境 30 ℃、单回路」基准值，工程上按敷设方式与环境温度修正
  ampacityK: 0.9,
  // 安装点预期短路电流（kA），填 0 表示未提供，仅给出经验等级提示
  ikKa: 0,
  marginFactor: 1.25,
};

const COPY = {
  zh: {
    title: '配电箱计算负荷（需要系数法）',
    description:
      '支持“单一汇总负荷”与“多支路累加（含同时系数 K_Σ）”两种模式，按需要系数法计算有功/无功/视在负荷及计算电流 Ie，匹配标准断路器额定电流 In、建议分断能力 Icu 与满足 GB 50054 (Ib ≤ In ≤ Iz) 的铜芯电缆规格。',
    note: '需要系数、同时系数与功率因数应按实际设备类型及运行工况取值；依据 GB 50054-2011 §6.3.2 过负荷保护配合原则，电缆允许载流量 Iz 须满足 Ib ≤ In ≤ Iz，最终选型请结合压降校核与敷设修正系数复核。',
    modeLabel: '负荷计算模式',
    modeSingle: '单一汇总负荷',
    modeMulti: '多支路累加聚合',
    presetsLabel: '一键添加典型光伏配电支路',
    circuitTitle: (n: number, name: string) => `支路 ${n} · ${name}`,
    circuitCustomZh: '自定义支路',
    circuitPower: '装机功率 Pe',
    circuitKx: '需要系数 Kx',
    circuitCos: '功率因数 cosφ',
    addCircuit: '+ 添加空白支路',
    removeCircuit: '删除',
    coincidenceFactor: '总同时系数 K_Σ',
    coincidenceWarn: '多组不同类型负荷同时系数常取 0.80～1.00',
    capacity: '设备总装机容量 Pe',
    pullPlantCapacity: '从场地估算带入装机容量',
    demandFactor: '需要系数 Kx',
    demandFactorWarn: '需要系数常用经验取值 0.6～0.9，具体应按实际设备类型及运行工况取值',
    cosPhi: '功率因数 cosφ',
    cosPhiWarn: '常规动力设备功率因数常用经验取值 0.8～0.95，超出该范围请核实取值',
    phase: '供电方式',
    phaseThree: '三相（U 为线电压）',
    phaseSingle: '单相（U 为相电压）',
    voltage: '电压 U',
    voltageThreeWarn: '三相低压配电常见线电压为 380～400 V（光伏逆变器亦有 540/800 V）',
    voltageSingleWarn: '单相配电常见相电压为 220～240 V',
    marginFactor: '断路器选型裕量系数',
    marginWarn: '常规选型裕量系数多在 1.15～1.35 之间（常取 1.25）',
    totalPe: '总装机容量合计 ΣPe',
    eqCosPhi: '综合等效功率因数 cosφ_eq',
    Pjs: '计算有功负荷 Pjs',
    Qjs: '计算无功负荷 Qjs',
    Sjs: '计算视在功率 Sjs',
    current: '计算电流 Ie',
    breakerCalc: '理论脱扣电流（含裕量）',
    stdBreaker: '建议标准断路器额定电流 In',
    breakerIcu: '建议分断能力 Icu 参考',
    cableMatch: '满足 Iz ≥ In 的铜芯 XLPE 电缆参考',
    coordCheck: '保护配合校核 (Ib ≤ In ≤ Iz)',
    coordPass: (ib: string, inA: number, iz: number) => `满足 (${ib} ≤ ${inA} ≤ ${iz} A)`,
    coordSplit: (ib: string, iz: number) => `需分路/多拼 (${ib} A / Iz≈${iz} A)`,
    breakerLoadPct: '断路器负载率 (Ie / In)',
    breakerMcb: '微型断路器 MCB',
    breakerMccb: '塑壳断路器 MCCB',
    breakerAcb: '框架断路器 ACB',
    breakerCustom: '> 4000 A（建议分路）',
    kpiCurrent: '计算电流 Ie',
    kpiBreaker: '建议断路器 In',
    kpiLoadPct: '断路器负载率',
    chartTitle: '负荷系数与断路器负载校核',
    chartBreakerLabel: '断路器负载率 (Ie / In)',
    chartKxLabel: '综合需要/折算系数',
    chartCosLabel: '等效功率因数 cosφ',
    invalidMsg: '请检查输入参数：容量与需要系数须 ≥ 0，功率因数须在 (0, 1] 之间，同时系数须在 (0, 1] 之间，电压须 > 0，裕量系数须 ≥ 1。',
    splitMsg: '计算所需断路器额定电流已超过 4000 A，建议拆分为多台并联进线柜或分段母线供电。',
  },
  en: {
    title: 'Panel Board Load (Demand Factor Method)',
    description:
      'Supports Single Aggregated Load and Multi-Circuit Aggregation (with coincidence factor K_Σ), computing active/reactive/apparent loads, design current Ie, standard breaker In, suggested breaking capacity Icu, and Cu XLPE cable size satisfying GB 50054 (Ib ≤ In ≤ Iz).',
    note: 'Demand, coincidence and power factors should reflect actual equipment duty cycles. Per GB 50054 / IEC 60364 overload coordination, cable ampacity Iz must satisfy Ib ≤ In ≤ Iz — verify final size with voltage drop and derating factors.',
    modeLabel: 'Load calculation mode',
    modeSingle: 'Single Aggregated Load',
    modeMulti: 'Multi-Circuit Aggregation',
    presetsLabel: 'Quick-add typical PV panel circuits',
    circuitTitle: (n: number, name: string) => `Circuit ${n} · ${name}`,
    circuitCustomZh: 'Custom Circuit',
    circuitPower: 'Capacity Pe',
    circuitKx: 'Demand Kx',
    circuitCos: 'cosφ',
    addCircuit: '+ Add circuit row',
    removeCircuit: 'Remove',
    coincidenceFactor: 'Coincidence factor K_Σ',
    coincidenceWarn: 'Group coincidence factor is typically 0.80–1.00',
    capacity: 'Total installed capacity Pe',
    pullPlantCapacity: 'Pull plant capacity from Layout',
    demandFactor: 'Demand factor Kx',
    demandFactorWarn: 'Demand factor is typically 0.6–0.9 by experience — verify against actual equipment type and operating condition',
    cosPhi: 'Power factor cosφ',
    cosPhiWarn: 'Common power equipment power factor is typically 0.8–0.95 — verify this value if outside that range',
    phase: 'Supply type',
    phaseThree: 'Three-phase (U is line voltage)',
    phaseSingle: 'Single-phase (U is phase voltage)',
    voltage: 'Voltage U',
    voltageThreeWarn: 'Common three-phase LV line voltage is 380–400 V (or 540/800 V for PV inverters)',
    voltageSingleWarn: 'Common single-phase voltage is 220–240 V',
    marginFactor: 'Breaker sizing margin factor',
    marginWarn: 'Typical breaker sizing margin factor is 1.15–1.35 (commonly 1.25)',
    totalPe: 'Total installed capacity ΣPe',
    eqCosPhi: 'Equivalent power factor cosφ_eq',
    Pjs: 'Calculated active load Pjs',
    Qjs: 'Calculated reactive load Qjs',
    Sjs: 'Calculated apparent power Sjs',
    current: 'Calculated current Ie',
    breakerCalc: 'Required trip current (incl. margin)',
    stdBreaker: 'Recommended standard breaker In',
    breakerIcu: 'Suggested breaking capacity Icu',
    cableMatch: 'Cu XLPE cable match (Iz ≥ In)',
    coordCheck: 'Coordination check (Ib ≤ In ≤ Iz)',
    coordPass: (ib: string, inA: number, iz: number) => `Pass (${ib} ≤ ${inA} ≤ ${iz} A)`,
    coordSplit: (ib: string, iz: number) => `Split feeders (${ib} A / Iz≈${iz} A)`,
    breakerLoadPct: 'Breaker loading ratio (Ie / In)',
    breakerMcb: 'MCB',
    breakerMccb: 'MCCB',
    breakerAcb: 'ACB',
    breakerCustom: '> 4000 A (split feeders)',
    kpiCurrent: 'Current Ie',
    kpiBreaker: 'Breaker In',
    kpiLoadPct: 'Breaker Load',
    chartTitle: 'Breaker Loading & Load Factors',
    chartBreakerLabel: 'Breaker Load (Ie / In)',
    chartKxLabel: 'Effective Demand Factor',
    chartCosLabel: 'Equivalent cosφ',
    invalidMsg: 'Invalid inputs: capacity & Kx ≥ 0, cosφ in (0, 1], coincidence factor in (0, 1], voltage > 0, and margin ≥ 1.',
    splitMsg: 'Required breaker rating exceeds 4000 A — split into multiple parallel feeders or bus sections.',
  },
};

function matchCableRef(reqAmpacity: number, k = 1): { text: string; izAmp: number } {
  const iz = (base: number) => Math.round(base * k);
  if (reqAmpacity <= 0) {
    return { text: `2.5 mm² (Iz ≈ ${iz(24)} A)`, izAmp: iz(24) };
  }
  const single = CU_XLPE_AMPACITY.find((c) => iz(c.amp) >= reqAmpacity);
  if (single) {
    return { text: `${single.s} mm² (Iz ≈ ${iz(single.amp)} A)`, izAmp: iz(single.amp) };
  }
  for (let n = 2; n <= 12; n++) {
    const perRun = reqAmpacity / n;
    const match = CU_XLPE_AMPACITY.find((c) => iz(c.amp) >= perRun && c.s >= 95);
    if (match) {
      const izTotal = n * iz(match.amp);
      return { text: `${n} × ${match.s} mm² (Iz ≈ ${izTotal} A)`, izAmp: izTotal };
    }
  }
  const maxTotal = 12 * iz(477);
  return { text: `> 12 × 300 mm²`, izAmp: maxTotal };
}

export default function PanelLoad() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { values } = useSharedValues();
  const { state, setField, setState, reset } = useCalcState('panel-load', DEFAULTS);
  const { calcMode, capacity, demandFactor, cosPhi, coincidenceFactor, circuits, phase, voltage, marginFactor, ampacityK, ikKa } = state;

  const addCircuitPreset = (p: CircuitPreset) => {
    setState((prev) => ({
      ...prev,
      circuits: [...prev.circuits, { nameZh: p.nameZh, nameEn: p.nameEn, powerKw: p.powerKw, kx: p.kx, cosPhi: p.cosPhi }],
    }));
  };

  const addEmptyCircuit = () => {
    setState((prev) => ({
      ...prev,
      circuits: [...prev.circuits, { nameZh: '自定义支路', nameEn: 'Custom Circuit', powerKw: 10, kx: 0.8, cosPhi: 0.9 }],
    }));
  };

  const updateCircuit = (idx: number, key: 'powerKw' | 'kx' | 'cosPhi', val: number) => {
    setState((prev) => ({
      ...prev,
      circuits: prev.circuits.map((c, i) => (i === idx ? { ...c, [key]: val } : c)),
    }));
  };

  const removeCircuit = (idx: number) => {
    setState((prev) => ({
      ...prev,
      circuits: prev.circuits.length <= 1 ? prev.circuits : prev.circuits.filter((_, i) => i !== idx),
    }));
  };

  const result = useMemo(() => {
    // K 与 Ik 也必须校验：K≤0 会算出负 Iz、Ik<0 会显示"≥ 负数 kA"，都不能直达计算
    const commonValid =
      Number.isFinite(voltage) && Number.isFinite(marginFactor) &&
      Number.isFinite(ampacityK) && Number.isFinite(ikKa) &&
      voltage > 0 && marginFactor >= 1 && ampacityK > 0 && ampacityK <= 1.2 && ikKa >= 0;

    if (!commonValid) {
      return { valid: false as const };
    }

    let totalPe = 0;
    let Pjs = 0;
    let Qjs = 0;
    let Sjs = 0;
    let eqCosPhi = cosPhi;
    let effKx = demandFactor;

    if (calcMode === 'single') {
      const singleValid =
        Number.isFinite(capacity) &&
        Number.isFinite(demandFactor) &&
        Number.isFinite(cosPhi) &&
        capacity >= 0 &&
        demandFactor >= 0 &&
        demandFactor <= 1 &&
        cosPhi > 0 &&
        cosPhi <= 1;
      if (!singleValid) return { valid: false as const };

      totalPe = capacity;
      Pjs = capacity * demandFactor;
      Sjs = Pjs / cosPhi;
      Qjs = Pjs * Math.tan(Math.acos(cosPhi));
      eqCosPhi = cosPhi;
      effKx = demandFactor;
    } else {
      const multiValid =
        Number.isFinite(coincidenceFactor) &&
        coincidenceFactor > 0 &&
        coincidenceFactor <= 1 &&
        circuits.length > 0 &&
        circuits.every(
          (c) =>
            Number.isFinite(c.powerKw) &&
            Number.isFinite(c.kx) &&
            Number.isFinite(c.cosPhi) &&
            c.powerKw >= 0 &&
            c.kx >= 0 &&
            c.kx <= 1 &&
            c.cosPhi > 0 &&
            c.cosPhi <= 1,
        );
      if (!multiValid) return { valid: false as const };

      totalPe = circuits.reduce((sum, c) => sum + c.powerKw, 0);
      const sumP = circuits.reduce((sum, c) => sum + c.powerKw * c.kx, 0);
      const sumQ = circuits.reduce((sum, c) => sum + c.powerKw * c.kx * Math.tan(Math.acos(c.cosPhi)), 0);
      Pjs = sumP * coincidenceFactor;
      Qjs = sumQ * coincidenceFactor;
      Sjs = Math.hypot(Pjs, Qjs);
      eqCosPhi = Sjs > 0 ? Pjs / Sjs : 1;
      effKx = totalPe > 0 ? Pjs / totalPe : 0;
    }

    const current = phase === 'three' ? (Sjs * 1000) / (Math.sqrt(3) * voltage) : (Sjs * 1000) / voltage;
    const breakerCalc = current * marginFactor;
    const stdBreaker = breakerCalc === 0 ? STANDARD_BREAKERS[0] : (STANDARD_BREAKERS.find((b) => b >= breakerCalc) ?? null);
    const breakerLoadPct = stdBreaker ? (current / stdBreaker) * 100 : null;
    const breakerType =
      stdBreaker === null ? copy.breakerCustom : stdBreaker <= 63 ? copy.breakerMcb : stdBreaker <= 800 ? copy.breakerMccb : copy.breakerAcb;
    const icuNote = locale === 'en' ? ' (empirical — verify against Ik at the installation point)' : '（经验值，需按安装点短路电流复核）';
    const icuHint = ikKa > 0
      ? locale === 'en'
        ? `≥ ${(ikKa * 1.1).toFixed(1)} kA (site Ik ${ikKa} kA × 1.1)`
        : `≥ ${(ikKa * 1.1).toFixed(1)} kA（按安装点预期短路电流 ${ikKa} kA × 1.1）`
      : stdBreaker === null
        ? `≥ 65–85 kA${icuNote}`
        : stdBreaker <= 63
          ? `6–10 kA${icuNote}`
          : stdBreaker <= 250
            ? `25–36 kA${icuNote}`
            : stdBreaker <= 800
              ? `36–50 kA${icuNote}`
              : `50–85 kA${icuNote}`;
    // 电缆按负载电流（计入降容）选型，再校验 Ib ≤ In ≤ Iz。
    // 不能以断路器额定反查电缆再与自身比较 —— 那样自从构造上恒为真，永远显示“配合通过”。
    const cableRef = matchCableRef(current, ampacityK);
    const coordOk = stdBreaker !== null && current <= stdBreaker && stdBreaker <= cableRef.izAmp;

    return {
      valid: true as const,
      totalPe,
      eqCosPhi,
      effKx,
      Pjs,
      Sjs,
      Qjs,
      current,
      breakerCalc,
      stdBreaker,
      breakerLoadPct,
      breakerType,
      icuHint,
      cableRef,
      coordOk,
    };
  }, [calcMode, capacity, demandFactor, cosPhi, coincidenceFactor, circuits, phase, voltage, marginFactor, ampacityK, ikKa, copy]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiCurrent, value: result.current.toFixed(2), unit: 'A', tone: 'good' },
        {
          label: copy.kpiBreaker,
          value: result.stdBreaker !== null ? String(result.stdBreaker) : '>4000',
          unit: 'A',
          tone: result.stdBreaker !== null ? 'good' : 'warn',
        },
        {
          label: copy.kpiLoadPct,
          value: result.breakerLoadPct !== null ? result.breakerLoadPct.toFixed(1) : '—',
          unit: result.breakerLoadPct !== null ? '%' : undefined,
          tone: result.breakerLoadPct !== null && result.breakerLoadPct <= 85 ? 'good' : 'warn',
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
            <div className="calc-group-label">{copy.modeLabel}</div>
            <div className="segmented-control mb-sm">
              <button
                type="button"
                className={`segmented-btn${calcMode === 'single' ? ' active' : ''}`}
                onClick={() => setField('calcMode', 'single')}
              >
                {copy.modeSingle}
              </button>
              <button
                type="button"
                className={`segmented-btn${calcMode === 'multi' ? ' active' : ''}`}
                onClick={() => setField('calcMode', 'multi')}
              >
                {copy.modeMulti}
              </button>
            </div>
            {calcMode === 'single' ? (
              <>
                <NumberField
                  label={copy.capacity}
                  unit="kW"
                  value={capacity}
                  onChange={(v) => setField('capacity', v)}
                  step={1}
                  min={0}
                />
                <PullValueButton
                  label={copy.pullPlantCapacity}
                  value={values.plantCapacityKw}
                  onPull={(v) => setField('capacity', v)}
                  formatValue={(v) => `${v.toFixed(1)} kWp`}
                />
                <NumberField
                  label={copy.demandFactor}
                  value={demandFactor}
                  onChange={(v) => setField('demandFactor', v)}
                  step={0.05}
                  min={0}
                  max={1}
                  rangeHint={{ min: 0.6, max: 0.9, message: copy.demandFactorWarn }}
                />
                <NumberField
                  label={copy.cosPhi}
                  value={cosPhi}
                  onChange={(v) => setField('cosPhi', v)}
                  step={0.01}
                  min={0.1}
                  max={1}
                  rangeHint={{ min: 0.8, max: 0.95, message: copy.cosPhiWarn }}
                />
              </>
            ) : (
              <>
                <div className="calc-group-label">{copy.presetsLabel}</div>
                <div className="preset-bar">
                  {CIRCUIT_PRESETS.map((p) => (
                    <button key={p.id} type="button" className="preset-btn" onClick={() => addCircuitPreset(p)}>
                      {locale === 'zh' ? p.labelZh : p.labelEn}
                    </button>
                  ))}
                </div>
                {circuits.map((c, idx) => (
                  <div key={idx} className="bom-card">
                    <div className="calc-sublabel">
                      {copy.circuitTitle(idx + 1, locale === 'zh' ? c.nameZh : c.nameEn)}
                    </div>
                    <div className="bom-row">
                      <NumberField
                        label={copy.circuitPower}
                        unit="kW"
                        value={c.powerKw}
                        onChange={(v) => updateCircuit(idx, 'powerKw', v)}
                        step={1}
                        min={0}
                      />
                      <NumberField
                        label={copy.circuitKx}
                        value={c.kx}
                        onChange={(v) => updateCircuit(idx, 'kx', v)}
                        step={0.05}
                        min={0}
                        max={1}
                      />
                      <NumberField
                        label={copy.circuitCos}
                        value={c.cosPhi}
                        onChange={(v) => updateCircuit(idx, 'cosPhi', v)}
                        step={0.01}
                        min={0.1}
                        max={1}
                      />
                      {circuits.length > 1 ? (
                        <button type="button" className="calc-remove-btn" onClick={() => removeCircuit(idx)}>
                          {copy.removeCircuit}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))}
                <button type="button" className="calc-action-btn" onClick={addEmptyCircuit}>
                  {copy.addCircuit}
                </button>
                <NumberField
                  label={copy.coincidenceFactor}
                  value={coincidenceFactor}
                  onChange={(v) => setField('coincidenceFactor', v)}
                  step={0.05}
                  min={0.1}
                  max={1}
                  rangeHint={{ min: 0.8, max: 1.0, message: copy.coincidenceWarn }}
                />
              </>
            )}
            <SelectField
              label={copy.phase}
              value={phase}
              onChange={(v) => {
                const next = v as 'three' | 'single';
                setState((prev) => ({
                  ...prev,
                  phase: next,
                  voltage: next === 'single' && prev.voltage === 380 ? 220 : next === 'three' && prev.voltage === 220 ? 380 : prev.voltage,
                }));
              }}
              options={[
                { value: 'three', label: copy.phaseThree },
                { value: 'single', label: copy.phaseSingle },
              ]}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.voltage}
                unit="V"
                value={voltage}
                onChange={(v) => setField('voltage', v)}
                step={1}
                min={1}
                rangeHint={
                  phase === 'three'
                    ? { min: 340, max: 880, message: copy.voltageThreeWarn }
                    : { min: 190, max: 260, message: copy.voltageSingleWarn }
                }
              />
              <NumberField
                label={copy.marginFactor}
                value={marginFactor}
                onChange={(v) => setField('marginFactor', v)}
                step={0.05}
                min={1}
                rangeHint={{ min: 1.15, max: 1.35, message: copy.marginWarn }}
              />
              <NumberField
                label={locale === 'en' ? 'Ampacity correction K' : '载流量修正系数 K'}
                value={ampacityK}
                onChange={(v) => setField('ampacityK', v)}
                step={0.05}
                min={0.5}
                max={1.2}
                help={
                  locale === 'en'
                    ? 'IEC 60364 table values are for air, 30 °C, single circuit. Tray/in-tray grouping and 40–50 °C ambient give K ≈ 0.8–0.9'
                    : 'IEC 60364 表值为「空气中、30 ℃、单回路」；桥架/穿管成束与 40～50 ℃ 环境温度下 K 约 0.8～0.9'
                }
                rangeHint={{ min: 0.7, max: 1.0, message: locale === 'en' ? 'K is typically 0.7–1.0' : '修正系数通常 0.7～1.0' }}
              />
              <NumberField
                label={locale === 'en' ? 'Prospective short-circuit current Ik' : '安装点预期短路电流 Ik'}
                unit="kA"
                value={ikKa}
                onChange={(v) => setField('ikKa', v)}
                step={1}
                min={0}
                help={
                  locale === 'en'
                    ? '0 = not provided (only an empirical Icu tier is shown). Enter the value from the grid study to get an explicit Icu requirement'
                    : '填 0 表示未提供（只给经验 Icu 等级）；按短路计算书填入后可给出明确的 Icu 要求'
                }
                rangeHint={{ min: 0, max: 65, message: locale === 'en' ? 'Typical 6–65 kA' : '常规 6～65 kA' }}
              />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.Pjs} value="—" unit="kW" />
              <ResultRow label={copy.Sjs} value="—" unit="kVA" />
              <ResultRow label={copy.current} value="—" unit="A" />
              <ResultRow label={copy.stdBreaker} value="—" unit="A" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : (
            <>
              <div className="calc-diagram-wrap">
                <UtilizationBarGroup
                  title={copy.chartTitle}
                  items={[
                    ...(result.breakerLoadPct !== null && result.stdBreaker !== null
                      ? [
                          {
                            label: copy.chartBreakerLabel,
                            ratioPct: result.breakerLoadPct,
                            detail: `${result.current.toFixed(1)} / ${result.stdBreaker} A (${result.breakerLoadPct.toFixed(1)}%)`,
                            limitPct: 100,
                          },
                        ]
                      : []),
                    {
                      label: copy.chartKxLabel,
                      ratioPct: result.effKx * 100,
                      detail: `${(result.effKx * 100).toFixed(0)}%`,
                      limitPct: 100,
                    },
                    {
                      label: copy.chartCosLabel,
                      ratioPct: result.eqCosPhi * 100,
                      detail: result.eqCosPhi.toFixed(2),
                      limitPct: 100,
                    },
                  ]}
                />
              </div>
              {calcMode === 'multi' ? (
                <>
                  <ResultRow label={copy.totalPe} value={result.totalPe.toFixed(2)} unit="kW" />
                  <ResultRow label={copy.eqCosPhi} value={result.eqCosPhi.toFixed(3)} />
                </>
              ) : null}
              <ResultRow label={copy.Pjs} value={result.Pjs.toFixed(2)} unit="kW" />
              <ResultRow label={copy.Qjs} value={result.Qjs.toFixed(2)} unit="kvar" />
              <ResultRow label={copy.Sjs} value={result.Sjs.toFixed(2)} unit="kVA" />
              <ResultRow label={copy.current} value={result.current.toFixed(2)} unit="A" tone="good" />
              <ResultRow label={copy.breakerCalc} value={result.breakerCalc.toFixed(1)} unit="A" />
              <ResultRow
                label={copy.stdBreaker}
                value={result.stdBreaker !== null ? `${result.stdBreaker} A (${result.breakerType})` : result.breakerType}
                tone={result.stdBreaker !== null ? 'good' : 'warn'}
              />
              {result.breakerLoadPct !== null ? (
                <ResultRow label={copy.breakerLoadPct} value={result.breakerLoadPct.toFixed(1)} unit="%" />
              ) : null}
              <ResultRow label={copy.breakerIcu} value={result.icuHint} />
              <ResultRow label={copy.cableMatch} value={result.cableRef.text} />
              <ResultRow
                label={copy.coordCheck}
                value={
                  result.stdBreaker !== null && result.coordOk
                    ? copy.coordPass(result.current.toFixed(1), result.stdBreaker, result.cableRef.izAmp)
                    : copy.coordSplit(result.current.toFixed(1), result.cableRef.izAmp)
                }
                tone={result.coordOk ? 'good' : 'warn'}
              />
              {result.stdBreaker === null ? <ResultMessage tone="warn">{copy.splitMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
