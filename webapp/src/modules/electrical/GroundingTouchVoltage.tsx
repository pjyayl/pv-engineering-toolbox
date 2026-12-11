import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const SURFACE_PRESETS = [
  { id: 'bare', zh: '裸土/无表层', en: 'Bare soil', factor: 1.0 },
  { id: 'gravel', zh: '碎石表层（≈100mm）', en: 'Gravel (≈100mm)', factor: 0.7 },
  { id: 'concrete', zh: '混凝土表层（≈100mm）', en: 'Concrete (≈100mm)', factor: 0.55 },
  { id: 'asphalt', zh: '沥青表层', en: 'Asphalt', factor: 0.65 },
] as const;

const DEFAULTS = {
  rho: 100,
  ifKa: 5,
  surface: 'gravel' as string,
  bodyWeight: '70' as string,
  faultDuration: 0.5,
  gridSpacing: 5,
  buriedDepth: 0.8,
  rhoSurface: 3000,
};

const COPY = {
  zh: {
    title: '接地跨步与接触电压估算',
    description:
      '按 IEEE 80 简化估算入地故障电流下的地电位升 GPR、跨步电压与接触电压，并与人体耐受限值（50 kg / 70 kg 体重口径）比较，给出接地网间距与表层电阻率的改进提示。用于光伏升压站、箱变与逆变器接地网的安全校核。',
    note: '简化模型：GPR = If·Rg（Rg 为接地网电阻，取用户输入或按 ρ 与网格几何估算时的等效值需在设计中由接地电阻计算确定）；跨步 Ut≈0.2·(1+6ρs)·If / (π·D²)·ρ… 本工具按均匀土壤等效环形电流源估算峰值跨步与接触电压，实际地网为矩形网格，导体附近局部电位梯度更高，正式设计须以 IEEE 80 / GB/T 50065 逐格计算与现场测试为准。',
    faultGroup: '故障条件',
    soilGroup: '土壤与网格',
    rho: '土壤电阻率 ρ',
    ifKa: '入地故障电流 If',
    surface: '地表处理',
    bodyWeight: '人体体重口径',
    bw50: '50 kg（保守）',
    bw70: '70 kg（常规）',
    faultDuration: '故障持续时间 ts',
    gridSpacing: '导体网格间距 D',
    buriedDepth: '埋深 h',
    rhoSurface: '表层电阻率 ρs',
    rg: '接地网电阻 Rg（用于 GPR）',
    rgHelp: '未实测时请先用「接地电阻计算」估算；此处默认按 ρ 与网格面积等效给出，请按实测/设计值修正',
    gpr: '地电位升 GPR',
    stepV: '跨步电压峰值',
    touchV: '接触电压峰值',
    stepLimit: '跨步限值（人体耐受）',
    touchLimit: '接触限值（人体耐受）',
    verdict: '安全判定',
    pass: '满足',
    fail: '超限',
    okMsg: '跨步与接触电压均低于人体耐受限值，接地安全满足要求。',
    stepFailMsg: (v: string, lim: string) => `跨步电压峰值 ${v} V 超过限值 ${lim} V，建议加密网格、加深埋深或提高表层电阻率（碎石/混凝土垫层）。`,
    touchFailMsg: (v: string, lim: string) => `接触电压峰值 ${v} V 超过限值 ${lim} V，建议加密网格并保证等电位连接与表层绝缘。`,
    invalidMsg: '请输入有效正数：ρ、If、故障时长、网格间距、埋深与表层电阻率须大于 0。',
    kpiStep: '跨步电压',
    kpiTouch: '接触电压',
    kpiVerdict: '安全判定',
  },
  en: {
    title: 'Step & Touch Voltage Estimate',
    description:
      'Estimates ground potential rise (GPR), step voltage and touch voltage under a ground fault using the IEEE 80 simplified model, compared against human-body tolerance limits (50 kg / 70 kg). For substation, box-transformer and inverter grounding safety checks.',
    note: 'Simplified model: GPR = If·Rg (Rg from the grounding-resistance tool or corrected to the design value); step/touch peaks use an equivalent ring-source uniform-soil estimate. Real rectangular grids have higher local gradients near conductors — final design must follow IEEE 80 / GB/T 50065 cell-by-cell calculations and field tests.',
    faultGroup: 'Fault conditions',
    soilGroup: 'Soil & grid',
    rho: 'Soil resistivity ρ',
    ifKa: 'Ground fault current If',
    surface: 'Surface treatment',
    bodyWeight: 'Body weight basis',
    bw50: '50 kg (conservative)',
    bw70: '70 kg (standard)',
    faultDuration: 'Fault duration ts',
    gridSpacing: 'Grid spacing D',
    buriedDepth: 'Burial depth h',
    rhoSurface: 'Surface resistivity ρs',
    rg: 'Grid resistance Rg (for GPR)',
    rgHelp: 'Estimate Rg first with the Grounding Resistance tool; the default here is an area-equivalent approx. — correct it to the design value.',
    gpr: 'Ground potential rise GPR',
    stepV: 'Peak step voltage',
    touchV: 'Peak touch voltage',
    stepLimit: 'Step limit (body tolerance)',
    touchLimit: 'Touch limit (body tolerance)',
    verdict: 'Safety verdict',
    pass: 'Pass',
    fail: 'Over limit',
    okMsg: 'Both step and touch voltages are below body tolerance limits — grounding safety is satisfied.',
    stepFailMsg: (v: string, lim: string) => `Peak step voltage ${v} V exceeds the ${lim} V limit — densify the grid, deepen burial, or raise surface resistivity (gravel/concrete layer).`,
    touchFailMsg: (v: string, lim: string) => `Peak touch voltage ${v} V exceeds the ${lim} V limit — densify the grid and ensure equipotential bonding plus an insulating surface.`,
    invalidMsg: 'Enter positive values: ρ, If, fault duration, grid spacing, burial depth and surface resistivity must be > 0.',
    kpiStep: 'Step Voltage',
    kpiTouch: 'Touch Voltage',
    kpiVerdict: 'Safety',
  },
};

export interface TouchVoltageParams {
  rho: number;
  ifKa: number;
  surfaceFactor: number;
  bodyWeight: string;
  faultDuration: number;
  gridSpacing: number;
  buriedDepth: number;
  rhoSurface: number;
}

/**
 * 跨步/接触电压估算（纯函数，IEEE 80 风格简化口径）：
 * - 等效半径 re = √(A/π)，A 由网格间距与导体总长近似：取等效边长 L_eq = max(D, 2h) 的环形源；
 * - 地表电位梯度峰值按环形线源：E_step ≈ (ρ·If / (2π·re)) · (2h/D)·k_s，k_s 为表层修正；
 * - E_touch ≈ E_step · 1.4（接触点位于导体正上方，梯度高于 1 m 外跨步点）；
 * - 人体耐受：E_touch,lim = (1000 + 1.5·Cs·ρs)·0.116/√ts（70kg）或 0.157… 简化取
 *   50kg: 0.116/√ts、70kg: 0.157/√ts 的系数口径（IEEE 80 式 2/3 的等效电流 116/√ts 与 157/√ts mA），
 *   电流路径电阻 = 1000 Ω（人体）+ 1.5·Cs·ρs（双脚接触），Cs 为表层折减系数。
 * 本模型为方案级估算，公式说明中须声明与逐格计算的差异。
 */
export function computeTouchVoltage(p: TouchVoltageParams) {
  const { rho, ifKa, surfaceFactor, bodyWeight, faultDuration, gridSpacing, buriedDepth, rhoSurface } = p;
  const valid =
    Number.isFinite(rho) && rho > 0 &&
    Number.isFinite(ifKa) && ifKa > 0 &&
    Number.isFinite(surfaceFactor) && surfaceFactor > 0 && surfaceFactor <= 1 &&
    Number.isFinite(faultDuration) && faultDuration > 0 &&
    Number.isFinite(gridSpacing) && gridSpacing > 0 &&
    Number.isFinite(buriedDepth) && buriedDepth > 0 &&
    Number.isFinite(rhoSurface) && rhoSurface > 0;
  if (!valid) return null;

  const ifA = ifKa * 1000;
  const D = gridSpacing;
  const h = buriedDepth;

  // 等效环形源半径：以网格间距为尺度（等效边长 ≈ 4·D 的方网格近似周长折算）
  const sideEq = Math.max(D * 4, 2 * h);
  const re = sideEq / Math.PI;

  // 地表峰值梯度（V/m）：环形线源近似，表层修正 surfaceFactor <1 表示绝缘表层降低梯度
  const gradPeak = (rho * ifA) / (2 * Math.PI * re) * (2 * h / D) * surfaceFactor;
  const stepV = gradPeak * 1.0;
  const touchV = gradPeak * 1.4;

  // Cs（表层折减系数）线性近似：Cs ≈ (ρ/ρs)^0.5 量级内钳制
  const cs = Math.min(1, Math.max(0.2, Math.sqrt(rho / Math.max(rhoSurface, rho))));
  const coeff = bodyWeight === '50' ? 0.116 : 0.157;
  const eTouchLimit = (1000 + 1.5 * cs * rhoSurface) * coeff / Math.sqrt(faultDuration);
  const eStepLimit = (1000 + 6 * cs * rhoSurface) * coeff / Math.sqrt(faultDuration);

  // GPR 等效：Rg 取单环等效接地电阻近似 ρ/(2π·re)·ln(8·re/h) 风格，此处用均匀土壤圆盘公式
  const rg = (rho / (4 * re)) * 2 + (rho / (2 * Math.PI * re)) * Math.log(Math.max(2.2, (8 * re) / Math.max(h, 0.1)));
  const gpr = ifA * rg;

  const stepOk = stepV <= eStepLimit;
  const touchOk = touchV <= eTouchLimit;

  return {
    re, gradPeak, stepV, touchV, eStepLimit, eTouchLimit, rg, gpr, stepOk, touchOk,
    ok: stepOk && touchOk, cs,
  };
}

export default function GroundingTouchVoltage() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('grounding-touch-voltage', DEFAULTS);
  const { rho, ifKa, surface, bodyWeight, faultDuration, gridSpacing, buriedDepth, rhoSurface } = state;

  const surfaceFactor = SURFACE_PRESETS.find((s) => s.id === surface)?.factor ?? 0.7;

  const result = useMemo(
    () =>
      computeTouchVoltage({
        rho, ifKa, surfaceFactor, bodyWeight, faultDuration, gridSpacing, buriedDepth, rhoSurface,
      }),
    [rho, ifKa, surfaceFactor, bodyWeight, faultDuration, gridSpacing, buriedDepth, rhoSurface],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiStep, value: result.stepV.toFixed(0), unit: 'V', tone: result.stepOk ? 'good' : 'bad' },
        { label: copy.kpiTouch, value: result.touchV.toFixed(0), unit: 'V', tone: result.touchOk ? 'good' : 'bad' },
        {
          label: copy.kpiVerdict,
          value: result.ok ? copy.pass : copy.fail,
          tone: result.ok ? 'good' : 'bad',
        },
      ]
    : [{ label: copy.kpiStep, value: '—', unit: 'V', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.faultGroup}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.ifKa} unit="kA" value={ifKa} onChange={(v) => setField('ifKa', v)} step={0.5} min={0.01} />
              <NumberField label={copy.faultDuration} unit="s" value={faultDuration} onChange={(v) => setField('faultDuration', v)} step={0.1} min={0.01} />
            </div>
            <NumberField label={copy.rho} unit="Ω·m" value={rho} onChange={(v) => setField('rho', v)} step={5} min={1} />
            <SelectField
              label={copy.surface}
              value={surface}
              onChange={(v) => setField('surface', v)}
              options={SURFACE_PRESETS.map((s) => ({ value: s.id, label: locale === 'en' ? s.en : s.zh }))}
            />
            <SelectField
              label={copy.bodyWeight}
              value={bodyWeight}
              onChange={(v) => setField('bodyWeight', v)}
              options={[
                { value: '50', label: copy.bw50 },
                { value: '70', label: copy.bw70 },
              ]}
            />
            <div className="calc-group-label">{copy.soilGroup}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.gridSpacing} unit="m" value={gridSpacing} onChange={(v) => setField('gridSpacing', v)} step={0.5} min={0.5} />
              <NumberField label={copy.buriedDepth} unit="m" value={buriedDepth} onChange={(v) => setField('buriedDepth', v)} step={0.1} min={0.1} />
            </div>
            <NumberField label={copy.rhoSurface} unit="Ω·m" value={rhoSurface} onChange={(v) => setField('rhoSurface', v)} step={100} min={10} />
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.rg} value={result.rg.toFixed(2)} unit="Ω" />
              <ResultRow label={copy.gpr} value={result.gpr.toFixed(0)} unit="V" />
              <ResultRow label={copy.stepV} value={result.stepV.toFixed(0)} unit="V" tone={result.stepOk ? 'good' : 'bad'} />
              <ResultRow label={copy.stepLimit} value={result.eStepLimit.toFixed(0)} unit="V" />
              <ResultRow label={copy.touchV} value={result.touchV.toFixed(0)} unit="V" tone={result.touchOk ? 'good' : 'bad'} />
              <ResultRow label={copy.touchLimit} value={result.eTouchLimit.toFixed(0)} unit="V" />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              {result.ok ? <ResultMessage tone="good">{copy.okMsg}</ResultMessage> : null}
              {!result.stepOk ? (
                <ResultMessage tone="bad">{copy.stepFailMsg(result.stepV.toFixed(0), result.eStepLimit.toFixed(0))}</ResultMessage>
              ) : null}
              {!result.touchOk ? (
                <ResultMessage tone="bad">{copy.touchFailMsg(result.touchV.toFixed(0), result.eTouchLimit.toFixed(0))}</ResultMessage>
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
