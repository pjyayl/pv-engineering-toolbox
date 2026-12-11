import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

type AnchorType = 'expansion' | 'chemical' | 'screw';
type Substrate = 'concrete' | 'steeldeck';

/** 锚栓有效截面面积 As（mm²） */
const BOLT_AREA: Record<string, number> = { M8: 36.6, M10: 58.0, M12: 84.3, M16: 157 };
/** 混凝土立方体抗压强度标准值 f_cu,k（MPa） */
const CONCRETE_FCU: Record<string, number> = { C25: 25, C30: 30, C35: 35, C40: 40 };
/** 钢材抗拉强度 f_uk（MPa）：8.8 级碳钢 / A2-70 不锈钢 */
const STEEL_FUK: Record<string, number> = { carbon: 800, stainless: 500 };

const DEFAULTS = {
  anchorType: 'chemical' as AnchorType,
  substrate: 'concrete' as Substrate,
  boltSize: 'M10',
  steelGrade: 'carbon' as 'carbon' | 'stainless',
  concreteGrade: 'C30',
  hef: 80,
  c1: 150,
  spacing: 300,
  baseThickness: 0.8,
  designTension: 2.0,
};

const COPY = {
  zh: {
    title: '锚固抗拔 / 抗剪验算',
    description:
      '按 JGJ 145-2013 / ETAG 001 方法 C 的简化式核算后扩底/化学锚栓在混凝土中的抗拔承载力（混凝土锥体破坏与钢材破坏取小），并计入边距与间距折减；压型钢板屋面按自攻钉经验承载力核算。用于屋面夹具、基座与配重支架的锚固选型。',
    note: '本计算为简化估算：混凝土锥体承载力取 N_Rk,c = 7.0·√f_cu,k·h_ef^1.5（开裂混凝土、单锚、无群锚折减），边距/间距按线性折减；未计入群锚整体破坏、混凝土劈裂、长期荷载与地震工况。正式设计须以厂家锚固技术手册与现场拉拔试验为准。',
    groupAnchor: '锚栓条件',
    groupBase: '基材条件',
    groupLoad: '作用效应',
    anchorType: '锚栓类型',
    expansion: '机械膨胀锚栓',
    chemical: '化学锚栓（植筋胶）',
    screw: '自攻螺钉（压型钢板）',
    substrate: '基材类型',
    substrateConcrete: '混凝土',
    substrateSteel: '压型钢板',
    boltSize: '锚栓规格',
    steelGrade: '锚栓材质',
    carbon: '碳钢 8.8 级（f_uk 800 MPa）',
    stainless: '不锈钢 A2-70（f_uk 500 MPa）',
    concreteGrade: '混凝土强度等级',
    hef: '有效锚固深度 h_ef',
    hefHelp: '化学锚栓一般 6～8 倍杆径；膨胀锚栓取有效埋深',
    c1: '边距 c1',
    c1Help: '锚栓中心至基材边缘最小距离',
    spacing: '锚栓间距 s',
    baseThickness: '压型钢板厚度 t',
    designTension: '单点拉力设计值 N',
    designTensionHelp: '由风吸与自重组合传到单个锚点的拉力',
    nConcrete: '混凝土锥体受拉承载力 N_Rk,c',
    nSteel: '钢材受拉承载力 N_Rk,s',
    edgeFactor: '边距折减系数',
    spacingFactor: '间距折减系数',
    nRk: '控制承载力标准值 N_Rk',
    nRd: '设计承载力 N_Rd',
    safety: '安全系数 N_Rd/N',
    verdict: '抗拔判定',
    pass: '满足',
    fail: '不满足',
    screwCap: '自攻钉抗拔承载力（经验值）',
    screwHint: '压型钢板自攻钉承载力强依赖板厚、钉型与波峰/波谷位置，本值仅为经验参考，须以厂家拉拔试验数据为准。',
    okMsg: (s: string) => `安全系数 ${s} ≥ 1.0，锚固抗拔满足要求。`,
    failMsg: (s: string, need: string) => `安全系数 ${s} < 1.0，需加大锚固深度至约 ${need} mm、改用更大规格或增加锚点数量。`,
    steelFailMsg: (s: string) => `安全系数 ${s} < 1.0，且当前由钢材破坏控制——加大锚固深度无效，请改用更大规格或增加锚点数量。`,
    okKpi: '安全系数',
    kpiCap: '设计承载力',
    kpiVerdict: '判定',
    edgeMsg: '边距小于 1.5·h_ef 或间距小于 3·h_ef，已按线性折减，建议加大边距/间距以提高承载力。',
  },
  en: {
    title: 'Anchor Pull-out / Shear Check',
    description:
      'Simplified JGJ 145-2013 / ETAG 001 Method C check of tension capacity for mechanical and chemical anchors in concrete (concrete cone vs steel failure, whichever governs), with edge and spacing reductions; self-drilling screws on steel deck use empirical capacities. For roof clamps, bases and ballasted mounts.',
    note: 'Simplified estimate: concrete cone capacity N_Rk,c = 7.0·√f_cu,k·h_ef^1.5 (cracked concrete, single anchor, no group reduction); edge/spacing reductions applied linearly. Group failure, splitting, long-term and seismic effects are not included. Final design must follow the manufacturer anchor manual and on-site pull-out tests.',
    groupAnchor: 'Anchor',
    groupBase: 'Substrate',
    groupLoad: 'Action',
    anchorType: 'Anchor type',
    expansion: 'Mechanical expansion anchor',
    chemical: 'Chemical anchor (adhesive)',
    screw: 'Self-drilling screw (steel deck)',
    substrate: 'Substrate',
    substrateConcrete: 'Concrete',
    substrateSteel: 'Steel profiled deck',
    boltSize: 'Anchor size',
    steelGrade: 'Anchor material',
    carbon: 'Carbon steel 8.8 (f_uk 800 MPa)',
    stainless: 'Stainless A2-70 (f_uk 500 MPa)',
    concreteGrade: 'Concrete grade',
    hef: 'Effective embedment h_ef',
    hefHelp: 'Chemical anchors typically 6–8 × diameter; expansion anchors use effective depth',
    c1: 'Edge distance c1',
    c1Help: 'Minimum distance from anchor centre to the substrate edge',
    spacing: 'Anchor spacing s',
    baseThickness: 'Steel deck thickness t',
    designTension: 'Design tension per anchor N',
    designTensionHelp: 'Tension at one anchor from wind uplift plus dead load',
    nConcrete: 'Concrete cone capacity N_Rk,c',
    nSteel: 'Steel tension capacity N_Rk,s',
    edgeFactor: 'Edge reduction factor',
    spacingFactor: 'Spacing reduction factor',
    nRk: 'Governing characteristic N_Rk',
    nRd: 'Design capacity N_Rd',
    safety: 'Safety factor N_Rd/N',
    verdict: 'Tension check',
    pass: 'Pass',
    fail: 'Fail',
    screwCap: 'Screw pull-out capacity (empirical)',
    screwHint: 'Capacity depends strongly on sheet thickness, screw type and crest/trough position — empirical only, use manufacturer test data.',
    okMsg: (s: string) => `Safety factor ${s} ≥ 1.0 — anchor tension capacity is adequate.`,
    failMsg: (s: string, need: string) => `Safety factor ${s} < 1.0 — increase embedment to about ${need} mm, use a larger size, or add anchors.`,
    steelFailMsg: (s: string) => `Safety factor ${s} < 1.0 and steel failure governs — deeper embedment will not help; use a larger size or add anchors.`,
    okKpi: 'Safety factor',
    kpiCap: 'Design capacity',
    kpiVerdict: 'Verdict',
    edgeMsg: 'Edge < 1.5·h_ef or spacing < 3·h_ef — capacity has been reduced linearly; increase edge/spacing to gain capacity.',
  },
};

export default function AnchorPullout() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('anchor-pullout', DEFAULTS);
  const { anchorType, substrate, boltSize, steelGrade, concreteGrade, hef, c1, spacing, baseThickness, designTension } = state;

  const isScrew = anchorType === 'screw' || substrate === 'steeldeck';

  const result = useMemo(() => {
    const valid =
      Number.isFinite(designTension) &&
      designTension > 0 &&
      Number.isFinite(hef) &&
      hef > 0 &&
      (isScrew || (Number.isFinite(c1) && c1 > 0 && Number.isFinite(spacing) && spacing > 0));
    if (!valid) return { valid: false as const };

    if (isScrew) {
      // 压型钢板自攻钉：经验式 N_Rk ≈ 3.0·t (kN)，t 单位 mm，另乘 0.8 折减
      const nRk = 3.0 * Math.max(0.3, baseThickness) * 0.8;
      const nRd = nRk / 1.8;
      const safety = nRd / designTension;
      return { valid: true as const, screw: true, nRk, nRd, safety, ok: safety >= 1, nCone: 0, nSteel: 0, edgeF: 1, spaceF: 1, needHef: 0 };
    }

    const fcu = CONCRETE_FCU[concreteGrade] ?? 30;
    const nConeRaw = (7.0 * Math.sqrt(fcu) * Math.pow(hef, 1.5)) / 1000; // kN
    const edgeF = Math.min(1, c1 / (1.5 * hef));
    const spaceF = Math.min(1, spacing / (3 * hef));
    const nCone = nConeRaw * Math.min(edgeF, spaceF);
    const as = BOLT_AREA[boltSize] ?? 58;
    const fuk = STEEL_FUK[steelGrade] ?? 800;
    const nSteel = (as * fuk) / 1000; // kN
    const nRk = Math.min(nCone, nSteel);
    const nRd = nRk / 1.8;
    const safety = nRd / designTension;
    // 反解所需锚固深度（按混凝土控制）：边距/间距折减系数随 h_ef 本身变化
    //（edgeF = c1/(1.5·h_ef)），把折减当常数解出的深度会偏小，故用二分数值求解，
    // 保证解出的 h_ef 在同一折减口径下恰好满足要求。
    const targetNrd = designTension; // kN（此处为设计值，未除 1.8 —— 见下方换算）
    const coneAt = (h: number) => {
      const raw = (7.0 * Math.sqrt(fcu) * Math.pow(h, 1.5)) / 1000;
      const rf = Math.min(1, c1 / (1.5 * h));
      const sf = Math.min(1, spacing / (3 * h));
      return raw * Math.min(rf, sf);
    };
    let needHef: number;
    if (coneAt(2000) < targetNrd * 1.8) {
      needHef = 2000; // 超出常规范围，提示值仅作参考上限
    } else {
      let lo = 0.001;
      let hi = 2000;
      for (let i = 0; i < 200; i += 1) {
        const mid = (lo + hi) / 2;
        if (coneAt(mid) / 1.8 >= targetNrd) hi = mid;
        else lo = mid;
      }
      needHef = hi;
    }

    const steelGoverns = nSteel < nCone;
    return { valid: true as const, screw: false, nCone, nSteel, nRk, nRd, safety, ok: safety >= 1, edgeF, spaceF, needHef, steelGoverns };
  }, [designTension, hef, c1, spacing, concreteGrade, boltSize, steelGrade, isScrew, baseThickness]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.okKpi,
          value: result.safety.toFixed(2),
          tone: result.ok ? 'good' : 'bad',
        },
        { label: copy.kpiCap, value: result.nRd.toFixed(2), unit: 'kN', tone: result.ok ? 'good' : 'bad' },
        {
          label: copy.kpiVerdict,
          value: result.ok ? copy.pass : copy.fail,
          tone: result.ok ? 'good' : 'bad',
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
            <div className="calc-group-label">{copy.groupAnchor}</div>
            <SelectField
              label={copy.anchorType}
              value={anchorType}
              onChange={(v) => setField('anchorType', v as AnchorType)}
              options={[
                { value: 'expansion', label: copy.expansion },
                { value: 'chemical', label: copy.chemical },
                { value: 'screw', label: copy.screw },
              ]}
            />
            <SelectField
              label={copy.substrate}
              value={substrate}
              onChange={(v) => setField('substrate', v as Substrate)}
              options={[
                { value: 'concrete', label: copy.substrateConcrete },
                { value: 'steeldeck', label: copy.substrateSteel },
              ]}
            />
            {!isScrew ? (
              <div className="calc-row-2col">
                <SelectField
                  label={copy.boltSize}
                  value={boltSize}
                  onChange={(v) => setField('boltSize', v)}
                  options={[
                    { value: 'M8', label: 'M8' },
                    { value: 'M10', label: 'M10' },
                    { value: 'M12', label: 'M12' },
                    { value: 'M16', label: 'M16' },
                  ]}
                />
                <SelectField
                  label={copy.steelGrade}
                  value={steelGrade}
                  onChange={(v) => setField('steelGrade', v as 'carbon' | 'stainless')}
                  options={[
                    { value: 'carbon', label: copy.carbon },
                    { value: 'stainless', label: copy.stainless },
                  ]}
                />
              </div>
            ) : null}
            <div className="calc-group-label">{copy.groupBase}</div>
            {!isScrew ? (
              <>
                <SelectField
                  label={copy.concreteGrade}
                  value={concreteGrade}
                  onChange={(v) => setField('concreteGrade', v)}
                  options={[
                    { value: 'C25', label: 'C25' },
                    { value: 'C30', label: 'C30' },
                    { value: 'C35', label: 'C35' },
                    { value: 'C40', label: 'C40' },
                  ]}
                />
                <NumberField
                  label={copy.hef}
                  unit="mm"
                  help={copy.hefHelp}
                  value={hef}
                  onChange={(v) => setField('hef', v)}
                  step={5}
                  min={20}
                  rangeHint={{ min: 40, max: 300, message: copy.hefHelp }}
                />
                <div className="calc-row-2col">
                  <NumberField
                    label={copy.c1}
                    unit="mm"
                    help={copy.c1Help}
                    value={c1}
                    onChange={(v) => setField('c1', v)}
                    step={10}
                    min={10}
                  />
                  <NumberField label={copy.spacing} unit="mm" value={spacing} onChange={(v) => setField('spacing', v)} step={10} min={20} />
                </div>
              </>
            ) : (
              <NumberField
                label={copy.baseThickness}
                unit="mm"
                value={baseThickness}
                onChange={(v) => setField('baseThickness', v)}
                step={0.05}
                min={0.2}
                rangeHint={{ min: 0.5, max: 3, message: copy.screwHint }}
              />
            )}
            <div className="calc-group-label">{copy.groupLoad}</div>
            <NumberField
              label={copy.designTension}
              unit="kN"
              help={copy.designTensionHelp}
              value={designTension}
              onChange={(v) => setField('designTension', v)}
              step={0.1}
              min={0}
            />
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.nRd} value="—" unit="kN" />
              <ResultMessage tone="bad">{copy.designTensionHelp}</ResultMessage>
            </>
          ) : result.screw ? (
            <>
              <ResultRow label={copy.screwCap} value={result.nRk.toFixed(2)} unit="kN" />
              <ResultRow label={copy.nRd} value={result.nRd.toFixed(2)} unit="kN" />
              <ResultRow label={copy.safety} value={result.safety.toFixed(2)} tone={result.ok ? 'good' : 'bad'} />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              <ResultMessage tone={result.ok ? 'good' : 'bad'}>
                {result.ok ? copy.okMsg(result.safety.toFixed(2)) : copy.failMsg(result.safety.toFixed(2), '—')}
              </ResultMessage>
              <ResultMessage tone="warn">{copy.screwHint}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.nConcrete} value={result.nCone.toFixed(2)} unit="kN" />
              <ResultRow label={copy.nSteel} value={result.nSteel.toFixed(2)} unit="kN" />
              <ResultRow label={copy.edgeFactor} value={result.edgeF.toFixed(2)} tone={result.edgeF >= 1 ? 'good' : 'warn'} />
              <ResultRow label={copy.spacingFactor} value={result.spaceF.toFixed(2)} tone={result.spaceF >= 1 ? 'good' : 'warn'} />
              <ResultRow label={copy.nRk} value={result.nRk.toFixed(2)} unit="kN" />
              <ResultRow label={copy.nRd} value={result.nRd.toFixed(2)} unit="kN" />
              <ResultRow label={copy.safety} value={result.safety.toFixed(2)} tone={result.ok ? 'good' : 'bad'} />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              {result.ok ? (
                <ResultMessage tone="good">{copy.okMsg(result.safety.toFixed(2))}</ResultMessage>
              ) : result.steelGoverns ? (
                <ResultMessage tone="bad">{copy.steelFailMsg(result.safety.toFixed(2))}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.failMsg(result.safety.toFixed(2), result.needHef.toFixed(0))}</ResultMessage>
              )}
              {result.edgeF < 1 || result.spaceF < 1 ? <ResultMessage tone="warn">{copy.edgeMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
