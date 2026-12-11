import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import UtilizationBarGroup from '../../components/visuals/UtilizationBarGroup';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

// 利用系数 η 随垂直接地极数量增加而下降（GB/T 50065 / DL/T 621 经验值，
// 间距 ≥ 2L 时：单根 1.0，2 根 0.85，4 根约 0.72，10 根约 0.56，20 根约 0.48）
const ETA_BY_COUNT: Array<[number, number]> = [
  [1, 1.0],
  [2, 0.85],
  [3, 0.78],
  [4, 0.72],
  [5, 0.68],
  [6, 0.65],
  [8, 0.6],
  [10, 0.56],
  [12, 0.52],
  [16, 0.5],
  [20, 0.48],
];

function etaByCount(n: number): number {
  let eta = 0.45;
  for (const [k, v] of ETA_BY_COUNT) {
    if (n >= k) eta = v;
  }
  return eta;
}

const DEFAULTS = {
  topology: 'vertical' as 'vertical' | 'composite',
  rho: 100,
  seasonPsi: 1.3,
  rodLength: 2.5,
  rodDiameter: 50,
  rodCount: 4,
  utilization: 0.65,
  gridArea: 100,
  gridStripLength: 60,
  compositeEta: 0.85,
  targetMode: '4',
  customTarget: 4,
};

const COPY = {
  zh: {
    title: '接地电阻计算',
    description:
      '支持“纯垂直接地极”与“垂直+水平复合接地网”两种模式，按 GB/T 50065 / DL/T 621 简化公式估算单极与装置总接地电阻，校核目标限值并输出达标极数与接地钢材用量估算。',
    note: '垂直接地极利用系数 η 常用 0.5～0.8（间距宜 ≥ 2L）；复合接地网水平部分按 R_h ≈ ρ/(4√(A/π)) + ρ/L_h 估算，复合屏蔽利用系数 η_comp 常取 0.80～0.90。正式设计请结合实测土壤电阻率及规范复核。',
    topologyLabel: '接地装置布置模式',
    modeVertical: '纯垂直接地极',
    modeComposite: '垂直+水平复合接地网',
    rho: '土壤电阻率 ρ',
    rhoWarn: '常见土壤电阻率范围为 10～1000 Ω·m，高阻岩石地区建议采取换土或降阻剂措施',
    rodLength: '垂直接地极长度 L',
    rodLengthWarn: '常规垂直接地极长度为 1.5～4.0 m',
    rodDiameter: '垂直接地极直径 d',
    rodDiameterWarn: '常用镀锌钢管或铜包钢直径一般为 16～80 mm',
    rodCount: '垂直接地极数量 n',
    rodUnit: '根',
    utilization: '垂直接地极利用系数 η',
    utilizationHelp: '常用经验取值 0.5～0.8（间距宜 ≥ 2L）',
    gridArea: '水平接地网包围面积 A',
    gridStripLength: '水平接地扁钢总长度 L_h',
    compositeEta: '复合网互屏蔽系数 η_comp',
    compositeEtaWarn: '垂直与水平接地体并联时的互屏蔽系数常取 0.75～0.95',
    targetPreset: '目标接地电阻限值',
    target4: '≤ 4 Ω（逆变器/箱变/常规工作接地）',
    target10: '≤ 10 Ω（光伏支架/防雷保护接地）',
    target1: '≤ 1 Ω（110kV及以上升压站/总等电位）',
    targetCustom: '自定义限值',
    targetCustomLabel: '自定义目标电阻限值',
    single: '单根垂直接地极电阻 R₁',
    verticalTotal: '垂直接地极并联电阻 R_v',
    horizontalR: '水平接地网估算电阻 R_h',
    total: '接地装置总电阻 R',
    targetCheck: '限值校核与裕度',
    pass: '满足',
    fail: '超限',
    passText: (margin: string) => `满足（裕度 ${margin}%）`,
    failText: (excess: string) => `超限（超出 ${excess}%）`,
    requiredRods: '达标所需最少垂直极估算',
    meshHint: '等效方形水平接地网参考边长',
    bomVertical: '垂直接地极总长度 (n×L)',
    bomHorizontal: '水平接地扁钢长度 L_h',
    bomTotal: '接地钢材总长度估算',
    kpiTotal: '装置总电阻 R',
    kpiStatus: '限值校核',
    kpiBom: '接地体总长',
    chartTitle: '接地限值与分项电阻校核',
    chartResLabel: '接地总电阻 / 目标限值',
    chartRodLabel: '需最少根数 / 实际根数',
    chartHorizLabel: '水平网 R_h / 目标限值',
    chartVertLabel: '垂直极 R_v / 目标限值',
    invalidMsg:
      '请检查输入：土壤电阻率、长度、直径、网格面积/长度与目标限值须 > 0，接地极数量须为 ≥ 1 整数，利用系数须在 (0, 1] 之间，季节系数 ψ 须 ≥ 1（<1 会非保守地放大电阻率低估风险），且需满足 8L/d > e（L > 0.34d）。',
    passMsg: '当前接地装置估算总电阻满足所选目标限值，施工时垂直接地极间距建议不小于 2 倍极长。',
    failMsg: (req: number, side: string) =>
      `当前方案未达到目标电阻要求：需约 ${req} 根垂直接地极并联（或配合边长约 ${side} m×${side} m 的水平闭合接地网与降阻措施）。`,
    highRodWarn: '所需垂直接地极数量较多，建议切换至“垂直+水平复合接地网”模式采用扁钢网格降阻。',
  },
  en: {
    title: 'Grounding Resistance Calculation',
    description:
      'Supports vertical ground rods only or composite vertical + horizontal grounding grids per GB/T 50065 / DL/T 621 simplified equations, verifying target limits and estimating grounding steel BOM length.',
    note: 'Vertical rod utilization η is typically 0.5–0.8 (spacing ≥ 2L). Composite horizontal grid uses R_h ≈ ρ/(4√(A/π)) + ρ/L_h with shielding factor η_comp ≈ 0.80–0.90. Verify final design with measured soil resistivity.',
    topologyLabel: 'Grounding grid topology',
    modeVertical: 'Vertical Rods Only',
    modeComposite: 'Composite Rods + Horizontal Grid',
    rho: 'Soil resistivity ρ',
    rhoWarn: 'Typical soil resistivity is 10–1000 Ω·m — consider soil treatment or backfill in rocky high-resistivity terrain',
    rodLength: 'Vertical rod length L',
    rodLengthWarn: 'Standard vertical ground rod length is typically 1.5–4.0 m',
    rodDiameter: 'Vertical rod diameter d',
    rodDiameterWarn: 'Typical ground rod outer diameter is 16–80 mm',
    rodCount: 'Number of vertical rods n',
    rodUnit: 'rods',
    utilization: 'Vertical rod utilization η',
    utilizationHelp: 'Typically 0.5–0.8 (spacing ≥ 2L recommended)',
    gridArea: 'Horizontal grid area A',
    gridStripLength: 'Horizontal strip total length L_h',
    compositeEta: 'Composite shielding factor η_comp',
    compositeEtaWarn: 'Mutual shielding factor between vertical rods and horizontal grid is typically 0.75–0.95',
    targetPreset: 'Target resistance limit',
    target4: '≤ 4 Ω (Inverter / transformer / general LV)',
    target10: '≤ 10 Ω (PV array frame / lightning protection)',
    target1: '≤ 1 Ω (≥110 kV substation / main grid)',
    targetCustom: 'Custom limit',
    targetCustomLabel: 'Custom target resistance limit',
    single: 'Single rod resistance R₁',
    verticalTotal: 'Parallel vertical rods R_v',
    horizontalR: 'Horizontal grid resistance R_h',
    total: 'Total grounding system resistance R',
    targetCheck: 'Limit check & margin',
    pass: 'Pass',
    fail: 'Fail',
    passText: (margin: string) => `Pass (${margin}% margin)`,
    failText: (excess: string) => `Fail (+${excess}% over limit)`,
    requiredRods: 'Est. min vertical rods for target',
    meshHint: 'Equivalent square horizontal grid side',
    bomVertical: 'Vertical rod total length (n×L)',
    bomHorizontal: 'Horizontal strip length L_h',
    bomTotal: 'Total grounding conductor BOM',
    kpiTotal: 'Total R',
    kpiStatus: 'Limit Check',
    kpiBom: 'Total Conductor',
    chartTitle: 'Resistance Limit & Component Check',
    chartResLabel: 'System R / Target Limit',
    chartRodLabel: 'Required Rods / Installed Rods',
    chartHorizLabel: 'Horizontal R_h / Target',
    chartVertLabel: 'Vertical R_v / Target',
    invalidMsg:
      'Invalid inputs: resistivity, dimensions, grid area/strip & target must be > 0; rod count integer ≥ 1; η in (0, 1]; season factor ψ ≥ 1; and 8L/d > e (L > 0.34d).',
    passMsg: 'Estimated grounding resistance meets the target limit. Maintain vertical rod spacing ≥ 2× rod length during installation.',
    failMsg: (req: number, side: string) =>
      `Target limit not met: approx. ${req} parallel vertical rods are required (or use a ~${side} m × ${side} m horizontal grounding mesh with soil enhancement).`,
    highRodWarn: 'Large vertical rod count required — switch to Composite Rods + Horizontal Grid mode to evaluate a flat-steel mesh.',
  },
};

export default function GroundingResistance() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('grounding-resistance', DEFAULTS);
  const {
    topology,
    rho,
    rodLength,
    rodDiameter,
    rodCount,
    utilization,
    seasonPsi,
    gridArea,
    gridStripLength,
    compositeEta,
    targetMode,
    customTarget,
  } = state;

  const result = useMemo(() => {
    const target = targetMode === 'custom' ? customTarget : parseFloat(targetMode);
    const dMeters = rodDiameter / 1000;
    const compositeValid =
      topology === 'vertical' ||
      (Number.isFinite(gridArea) &&
        Number.isFinite(gridStripLength) &&
        Number.isFinite(compositeEta) &&
        gridArea > 0 &&
        gridStripLength > 0 &&
        compositeEta > 0 &&
        compositeEta <= 1);

    const valid =
      compositeValid &&
      Number.isFinite(rho) &&
      Number.isFinite(rodLength) &&
      Number.isFinite(rodDiameter) &&
      Number.isFinite(rodCount) &&
      Number.isFinite(utilization) &&
      Number.isFinite(target) &&
      rho > 0 &&
      rodLength > 0 &&
      rodDiameter > 0 &&
      Number.isInteger(rodCount) &&
      rodCount >= 1 &&
      utilization > 0 &&
      utilization <= 1 &&
      Number.isFinite(seasonPsi) &&
      seasonPsi >= 1 &&
      target > 0 &&
      (8 * rodLength) / dMeters > Math.E;

    if (!valid) {
      return { valid: false as const };
    }

    // 季节系数修正：设计用 ρ_design = ψ·ρ（GB/T 50065 / DL/T 621 要求按最不利季节取值）
    const rhoDesign = rho * seasonPsi;
    const single = (rhoDesign / (2 * Math.PI * rodLength)) * (Math.log((8 * rodLength) / dMeters) - 1);
    // 利用系数随极数增加而下降，取"输入值"与"分档值"的较小者，避免高估并联效果
    const etaEff = Math.min(utilization, etaByCount(rodCount));
    const verticalTotal = single / (rodCount * etaEff);

    let horizontalR: number | null = null;
    let total = verticalTotal;
    // 所需极数必须与实际并联模型用同一个 η 口径（ηEff = min(用户η, 分档η)），
    // 否则用户设 η=0.5 时"达标根数"会少报，与页面实际电阻对不上。
    const etaReqAt = (n: number) => Math.min(utilization, etaByCount(n));
    let requiredRods = 1;
    while (requiredRods < 400 && single / (requiredRods * etaReqAt(requiredRods)) > target) {
      requiredRods += 1;
    }

    if (topology === 'composite') {
      const rEq = Math.sqrt(gridArea / Math.PI);
      horizontalR = rhoDesign / (4 * rEq) + rhoDesign / gridStripLength;
      total = (horizontalR * verticalTotal) / ((horizontalR + verticalTotal) * compositeEta);

      if (horizontalR / compositeEta <= target) {
        requiredRods = 0;
      } else {
        const denom = horizontalR - target * compositeEta;
        const rvReq = denom > 0 ? (target * compositeEta * horizontalR) / denom : 0;
        requiredRods = rvReq > 0 ? Math.max(1, Math.ceil(single / (rvReq * etaEff))) : 9999;
      }
    }

    const pass = total <= target;
    const diffPct = ((target - total) / target) * 100;
    const estMeshSide = (0.443 * rhoDesign) / target;
    const verticalSteelM = rodCount * rodLength;
    const horizontalSteelM = topology === 'composite' ? gridStripLength : 0;
    const totalMaterialM = verticalSteelM + horizontalSteelM;

    return {
      valid: true as const,
      single,
      rhoDesign,
      etaEff,
      verticalTotal,
      horizontalR,
      total,
      target,
      pass,
      diffPct,
      requiredRods,
      estMeshSide,
      verticalSteelM,
      horizontalSteelM,
      totalMaterialM,
    };
  }, [topology, rho, seasonPsi, rodLength, rodDiameter, rodCount, utilization, gridArea, gridStripLength, compositeEta, targetMode, customTarget]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        { label: copy.kpiTotal, value: result.total.toFixed(3), unit: 'Ω', tone: result.pass ? 'good' : 'bad' },
        { label: copy.kpiStatus, value: result.pass ? copy.pass : copy.fail, tone: result.pass ? 'good' : 'bad' },
        { label: copy.kpiBom, value: result.totalMaterialM.toFixed(1), unit: 'm' },
      ]
    : undefined;

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.topologyLabel}</div>
            <div className="segmented-control mb-sm">
              <button
                type="button"
                className={`segmented-btn${topology === 'vertical' ? ' active' : ''}`}
                onClick={() => setField('topology', 'vertical')}
              >
                {copy.modeVertical}
              </button>
              <button
                type="button"
                className={`segmented-btn${topology === 'composite' ? ' active' : ''}`}
                onClick={() => setField('topology', 'composite')}
              >
                {copy.modeComposite}
              </button>
            </div>
            <NumberField
              label={copy.rho}
              unit="Ω·m"
              value={rho}
              onChange={(v) => setField('rho', v)}
              step={5}
              min={1}
              rangeHint={{ min: 10, max: 1000, message: copy.rhoWarn }}
            />
            <NumberField
              label={locale === 'en' ? 'Soil resistivity season factor ψ' : '土壤电阻率季节系数 ψ'}
              value={seasonPsi}
              onChange={(v) => setField('seasonPsi', v)}
              step={0.05}
              min={1}
              max={3}
              help={
                locale === 'en'
                  ? 'ρ_design = ψ·ρ. Vertical rods 1.0–1.4; horizontal strips may reach 3.0 in dry/frozen seasons'
                  : '设计值 ρ_design = ψ·ρ；垂直接地体常取 1.0～1.4，水平接地体按当地气象可达 3.0'
              }
              rangeHint={{ min: 1, max: 2, message: locale === 'en' ? 'Season factor ψ is typically 1.0–2.0' : '季节系数通常取 1.0～2.0' }}
            />
            <div className="calc-row-2col">
              <NumberField
                label={copy.rodLength}
                unit="m"
                value={rodLength}
                onChange={(v) => setField('rodLength', v)}
                step={0.1}
                min={0.3}
                rangeHint={{ min: 1.5, max: 4.0, message: copy.rodLengthWarn }}
              />
              <NumberField
                label={copy.rodDiameter}
                unit="mm"
                value={rodDiameter}
                onChange={(v) => setField('rodDiameter', v)}
                step={1}
                min={5}
                rangeHint={{ min: 16, max: 80, message: copy.rodDiameterWarn }}
              />
            </div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.rodCount}
                unit={copy.rodUnit}
                value={rodCount}
                onChange={(v) => setField('rodCount', v)}
                step={1}
                min={1}
              />
              <NumberField
                label={copy.utilization}
                value={utilization}
                onChange={(v) => setField('utilization', v)}
                step={0.05}
                min={0.1}
                max={1}
                help={copy.utilizationHelp}
                rangeHint={{ min: 0.5, max: 0.8, message: copy.utilizationHelp }}
              />
            </div>
            {topology === 'composite' ? (
              <>
                <div className="calc-row-2col">
                  <NumberField
                    label={copy.gridArea}
                    unit="m²"
                    value={gridArea}
                    onChange={(v) => setField('gridArea', v)}
                    step={10}
                    min={1}
                  />
                  <NumberField
                    label={copy.gridStripLength}
                    unit="m"
                    value={gridStripLength}
                    onChange={(v) => setField('gridStripLength', v)}
                    step={5}
                    min={1}
                  />
                </div>
                <NumberField
                  label={copy.compositeEta}
                  value={compositeEta}
                  onChange={(v) => setField('compositeEta', v)}
                  step={0.05}
                  min={0.2}
                  max={1}
                  rangeHint={{ min: 0.75, max: 0.95, message: copy.compositeEtaWarn }}
                />
              </>
            ) : null}
            <SelectField
              label={copy.targetPreset}
              value={targetMode}
              onChange={(v) => setField('targetMode', v)}
              options={[
                { value: '4', label: copy.target4 },
                { value: '10', label: copy.target10 },
                { value: '1', label: copy.target1 },
                { value: 'custom', label: copy.targetCustom },
              ]}
            />
            {targetMode === 'custom' ? (
              <NumberField
                label={copy.targetCustomLabel}
                unit="Ω"
                value={customTarget}
                onChange={(v) => setField('customTarget', v)}
                step={0.5}
                min={0.1}
              />
            ) : null}
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.single} value="—" unit="Ω" />
              <ResultRow label={copy.total} value="—" unit="Ω" />
              <ResultRow label={copy.targetCheck} value="—" />
              <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
            </>
          ) : (
            <>
              <div className="calc-diagram-wrap">
                <UtilizationBarGroup
                  title={copy.chartTitle}
                  items={[
                    {
                      label: copy.chartResLabel,
                      ratioPct: (result.total / result.target) * 100,
                      detail: `${result.total.toFixed(2)} / ${result.target} Ω`,
                      limitPct: 100,
                    },
                    ...(topology === 'composite' && result.horizontalR !== null
                      ? [
                          {
                            label: copy.chartHorizLabel,
                            ratioPct: (result.horizontalR / result.target) * 100,
                            detail: `${result.horizontalR.toFixed(2)} / ${result.target} Ω`,
                            limitPct: 100,
                          },
                          {
                            label: copy.chartVertLabel,
                            ratioPct: (result.verticalTotal / result.target) * 100,
                            detail: `${result.verticalTotal.toFixed(2)} / ${result.target} Ω`,
                            limitPct: 100,
                          },
                        ]
                      : [
                          {
                            label: copy.chartRodLabel,
                            ratioPct: (result.requiredRods / rodCount) * 100,
                            detail: `${result.requiredRods} / ${rodCount} ${copy.rodUnit}`,
                            limitPct: 100,
                          },
                        ]),
                  ]}
                />
              </div>
              <ResultRow
                label={locale === 'en' ? 'Design soil resistivity ρ·ψ' : '设计用土壤电阻率 ρ·ψ'}
                value={result.rhoDesign.toFixed(1)}
                unit="Ω·m"
              />
              <ResultRow
                label={locale === 'en' ? 'Effective utilization factor η_eff' : '实际利用系数 η_eff'}
                value={result.etaEff.toFixed(2)}
              />
              <ResultRow label={copy.single} value={result.single.toFixed(3)} unit="Ω" />
              <ResultRow label={copy.verticalTotal} value={result.verticalTotal.toFixed(3)} unit="Ω" />
              {result.horizontalR !== null ? (
                <ResultRow label={copy.horizontalR} value={result.horizontalR.toFixed(3)} unit="Ω" />
              ) : null}
              <ResultRow label={copy.total} value={result.total.toFixed(3)} unit="Ω" tone={result.pass ? 'good' : 'bad'} />
              <ResultRow
                label={copy.targetCheck}
                value={
                  result.pass
                    ? copy.passText(result.diffPct.toFixed(1))
                    : copy.failText(Math.abs(result.diffPct).toFixed(1))
                }
                tone={result.pass ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.requiredRods}
                value={String(result.requiredRods)}
                unit={copy.rodUnit}
                tone={result.requiredRods <= rodCount ? 'good' : 'warn'}
              />
              <ResultRow label={copy.meshHint} value={`${result.estMeshSide.toFixed(1)} × ${result.estMeshSide.toFixed(1)}`} unit="m" />
              <ResultRow label={copy.bomVertical} value={result.verticalSteelM.toFixed(1)} unit="m" />
              {topology === 'composite' ? (
                <ResultRow label={copy.bomHorizontal} value={result.horizontalSteelM.toFixed(1)} unit="m" />
              ) : null}
              <ResultRow label={copy.bomTotal} value={result.totalMaterialM.toFixed(1)} unit="m" />
              {result.pass ? (
                <ResultMessage tone="good">{copy.passMsg}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.failMsg(result.requiredRods, result.estMeshSide.toFixed(1))}</ResultMessage>
              )}
              {topology === 'vertical' && result.requiredRods > 12 && result.pass ? (
                <ResultMessage tone="warn">{copy.highRodWarn}</ResultMessage>
              ) : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
