import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField, PullValueButton } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { useSharedValues } from '../../state/sharedValues';

const DEFAULTS = {
  roofType: 'concrete' as 'concrete' | 'steel',
  roofAllow: 1.2,
  gSystem: 18,
  gBallast: 0,
  sk: 0.3,
  wk: 0.6,
  qLive: 0.5,
};

const COPY = {
  zh: {
    title: '屋面附加荷载汇总与承载力校核',
    description:
      '把光伏系统恒载、雪荷载、检修活载与风吸力按 GB 55001-2021 分项系数组合，与屋面允许均布荷载比较，给出"可安装 / 需复核 / 不可安装"的结论，并给出抵抗风吸所需的配重或锚固抗拔力。用于安装方式审批函与屋面承载核算。',
    note: '本计算按水平投影面积上的均布荷载比较，适用于屋面板整体承载初判；局部集中力（夹具/支座反力）、屋架/檩条局部承载力、结构胶与防水层影响需另行核算。屋面允许荷载应以原结构设计图或结构鉴定报告为准，本计算不替代结构鉴定。判定分界为经验阈值：利用率 ≤100% 可安装、100%～115% 需结构复核、>115% 不可直接安装；存在净上拔且未落实抗拔措施时不得判为"可安装"。',
    groupRoof: '屋面条件',
    groupPv: '光伏系统自重',
    groupLoad: '荷载条件',
    roofType: '屋面类型',
    roofConcrete: '混凝土屋面',
    roofSteel: '压型钢板屋面',
    roofAllow: '屋面允许均布荷载',
    roofAllowHelp: '以结构设计图/鉴定报告为准，不上人屋面常 0.3～0.5 kN/m²',
    gSystem: '组件 + 支架自重',
    gSystemHelp: '含组件、导轨、檩条、连接件的面积折算重量',
    gBallast: '配重 / 压块折算面荷载',
    gBallastHelp: '地面支架或无配重系统填 0',
    sk: '雪荷载标准值 sk',
    wk: '风荷载（风吸）标准值 wk',
    qLive: '屋面检修活荷载',
    pullWk: '从「风荷载计算」获取 wk',
    qLiveHelp: 'GB 50009 不上人屋面 0.5 kN/m²，上人屋面按实际',
    gk: '恒载增量 gk',
    c1: '组合①：1.3×恒载 + 1.5×雪',
    c2: '组合②：1.3×恒载 + 1.5×活载',
    c3: '组合③（上拔）：1.0×恒载 − 1.5×风吸',
    control: '控制荷载（向下）',
    allow: '屋面允许均布荷载',
    util: '利用率',
    spare: '富余量',
    deficit: '超出量',
    govLabel: '控制组合来源',
    verdict: '安装判定',
    ok: '可安装',
    check: '需结构复核',
    no: '不可安装',
    uplift: '净上拔力',
    upliftHelp: '需由配重或锚固抵抗的面荷载',
    ballastNeed: '折算所需配重',
    okMsg: (u: string, s: string) => `控制系统利用率 ${u}%，富余 ${s} kN/m²，屋面承载满足要求。`,
    checkMsg: (u: string) => `利用率 ${u}%，已超出屋面允许荷载，须由结构专业复核（考虑原设计富余、屋架实际承载与荷载分布）。`,
    noMsg: (u: string) => `利用率 ${u}%，明显超限，不可直接安装，需结构加固或降低系统自重（减配重、优化支架方案）。`,
    upliftMsg: (v: string, b: string) =>
      `风吸工况下净上拔 ${v} kN/m²，需配重折合约 ${b} kg/m²，或采用化学锚栓/夹具提供等效抗拔承载力。净上拔未落实抗拔措施前，判定不得为"可安装"。`,
    steelDeckMsg: '压型钢板屋面除整体均布荷载外，还须单独校核夹具/支座处的局部集中力与檩条跨中承载力，本模块的均布比较仅作初判。',
    noUpliftMsg: '风吸未超过系统自重，无净上拔，不存在掀翻风险。',
    kpiControl: '控制荷载',
    kpiUtil: '利用率',
    kpiVerdict: '判定',
  },
  en: {
    title: 'Roof Additional Load & Capacity Check',
    description:
      'Combines PV dead load, snow, maintenance live load and wind uplift using GB 55001-2021 partial factors, compares against the roof allowable uniform load, and returns "installable / needs structural review / not installable" plus the ballast or anchor pull-out needed to resist uplift. For mounting approval letters and roof capacity checks.',
    note: 'Compares uniform loads on the horizontal projection — suitable for a first-pass check of the roof slab. Local concentrated forces (clamp/support reactions), purlin and truss local capacity, adhesives and waterproofing need separate checks. The allowable load must come from the original structural drawings or an appraisal report; this tool does not replace structural appraisal. Verdict thresholds (rule of thumb): utilisation ≤100% installable, 100%–115% needs structural review, >115% do not install as-is; with net uplift present the verdict cannot be "installable" until uplift resistance is provided.',
    groupRoof: 'Roof',
    groupPv: 'PV system dead load',
    groupLoad: 'Loads',
    roofType: 'Roof type',
    roofConcrete: 'Concrete roof',
    roofSteel: 'Steel profiled deck',
    roofAllow: 'Roof allowable uniform load',
    roofAllowHelp: 'Per structural drawings / appraisal; non-trafficable roofs typically 0.3–0.5 kN/m²',
    gSystem: 'Modules + mounting self-weight',
    gSystemHelp: 'Area-averaged weight of modules, rails, purlins, clamps',
    gBallast: 'Ballast / block equivalent area load',
    gBallastHelp: 'Enter 0 for ground mounts or ballast-free systems',
    sk: 'Characteristic snow load sk',
    wk: 'Characteristic wind uplift wk',
    qLive: 'Roof maintenance live load',
    pullWk: 'Pull wk from Wind Load',
    qLiveHelp: 'GB 50009: 0.5 kN/m² for non-trafficable roofs',
    gk: 'Added dead load gk',
    c1: 'Combination ①: 1.3·dead + 1.5·snow',
    c2: 'Combination ②: 1.3·dead + 1.5·live',
    c3: 'Combination ③ (uplift): 1.0·dead − 1.5·wind',
    control: 'Governing downward load',
    allow: 'Roof allowable uniform load',
    util: 'Utilisation',
    spare: 'Margin',
    deficit: 'Excess over allowable',
    govLabel: 'Governing combination',
    verdict: 'Verdict',
    ok: 'Installable',
    check: 'Needs structural review',
    no: 'Not installable',
    uplift: 'Net uplift',
    upliftHelp: 'Area load to be resisted by ballast or anchors',
    ballastNeed: 'Equivalent ballast required',
    okMsg: (u: string, s: string) => `Governing utilisation ${u}%, margin ${s} kN/m² — roof capacity is adequate.`,
    checkMsg: (u: string) => `Utilisation ${u}% exceeds the allowable load — a structural review is required (original design margin, actual truss capacity, load distribution).`,
    noMsg: (u: string) => `Utilisation ${u}% — clearly over limit. Do not install as-is; strengthen the structure or reduce system weight (less ballast, lighter mounting).`,
    upliftMsg: (v: string, b: string) =>
      `Net uplift ${v} kN/m² under wind — needs about ${b} kg/m² of ballast, or equivalent anchor pull-out capacity from chemical anchors / clamps. Until uplift resistance is provided, the verdict cannot be "installable".`,
    steelDeckMsg: 'For profiled steel decks, local concentrated forces at clamps/supports and purlin mid-span capacity must be checked separately — this uniform-load comparison is only a first pass.',
    noUpliftMsg: 'Wind uplift does not exceed self-weight — no net uplift, no overturning risk.',
    kpiControl: 'Governing load',
    kpiUtil: 'Utilisation',
    kpiVerdict: 'Verdict',
  },
};

export default function RoofLoadCheck() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('roof-load-check', DEFAULTS);
  const { roofType, roofAllow, gSystem, gBallast, sk, wk, qLive } = state;
  const { values } = useSharedValues();

  const result = useMemo(() => {
    const valid =
      Number.isFinite(roofAllow) &&
      roofAllow > 0 &&
      Number.isFinite(gSystem) &&
      gSystem >= 0 &&
      Number.isFinite(gBallast) &&
      gBallast >= 0 &&
      Number.isFinite(sk) &&
      sk >= 0 &&
      Number.isFinite(wk) &&
      wk >= 0 &&
      Number.isFinite(qLive) &&
      qLive >= 0;
    if (!valid) return { valid: false as const };

    const gk = ((gSystem + gBallast) * 9.80665) / 1000; // kg/m² → kN/m²
    const c1 = 1.3 * gk + 1.5 * sk;
    const c2 = 1.3 * gk + 1.5 * qLive;
    const c3 = 1.0 * gk - 1.5 * wk;
    const control = Math.max(c1, c2);
    const gov = c1 >= c2 ? copy.c1 : copy.c2;
    const util = (control / roofAllow) * 100;
    const spare = roofAllow - control;
    const uplift = c3 < 0 ? -c3 : 0;
    const ballastNeed = (uplift * 1000) / 9.80665;

    // 判定分界（经验阈值，界面需明示）：≤100% 可安装，100%～115% 需复核，>115% 不可直接安装；
    // 净上拔存在时即使向下组合合格，也不得给出"可安装"——抗拔措施落实前同样判为需复核。
    let verdict: 'ok' | 'check' | 'no' = util <= 100 ? 'ok' : util <= 115 ? 'check' : 'no';
    if (verdict === 'ok' && uplift > 0) verdict = 'check';
    return { valid: true as const, gk, c1, c2, c3, control, gov, util, spare, uplift, ballastNeed, verdict };
  }, [roofAllow, gSystem, gBallast, sk, wk, qLive, copy.c1, copy.c2]);

  const kpis: CalcKpiItem[] | undefined = result.valid
    ? [
        {
          label: copy.kpiControl,
          value: result.control.toFixed(2),
          unit: 'kN/m²',
          tone: result.verdict === 'ok' ? 'good' : result.verdict === 'check' ? 'warn' : 'bad',
        },
        {
          label: copy.kpiUtil,
          value: result.util.toFixed(1),
          unit: '%',
          tone: result.util <= 100 ? 'good' : result.util <= 115 ? 'warn' : 'bad',
        },
        {
          label: copy.kpiVerdict,
          value: result.verdict === 'ok' ? copy.ok : result.verdict === 'check' ? copy.check : copy.no,
          tone: result.verdict === 'ok' ? 'good' : result.verdict === 'check' ? 'warn' : 'bad',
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
            <div className="calc-group-label">{copy.groupRoof}</div>
            <SelectField
              label={copy.roofType}
              value={roofType}
              onChange={(v) => setField('roofType', v as 'concrete' | 'steel')}
              options={[
                { value: 'concrete', label: copy.roofConcrete },
                { value: 'steel', label: copy.roofSteel },
              ]}
            />
            <NumberField
              label={copy.roofAllow}
              unit="kN/m²"
              help={copy.roofAllowHelp}
              value={roofAllow}
              onChange={(v) => setField('roofAllow', v)}
              step={0.05}
              min={0.1}
              rangeHint={{ min: 0.2, max: 5, message: copy.roofAllowHelp }}
            />
            <div className="calc-group-label">{copy.groupPv}</div>
            <div className="calc-row-2col">
              <NumberField
                label={copy.gSystem}
                unit="kg/m²"
                help={copy.gSystemHelp}
                value={gSystem}
                onChange={(v) => setField('gSystem', v)}
                step={1}
                min={0}
              />
              <NumberField
                label={copy.gBallast}
                unit="kg/m²"
                help={copy.gBallastHelp}
                value={gBallast}
                onChange={(v) => setField('gBallast', v)}
                step={5}
                min={0}
              />
            </div>
            <div className="calc-group-label">{copy.groupLoad}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.sk} unit="kN/m²" value={sk} onChange={(v) => setField('sk', v)} step={0.05} min={0} />
              <NumberField label={copy.wk} unit="kN/m²" value={wk} onChange={(v) => setField('wk', v)} step={0.05} min={0} />
            </div>
            <PullValueButton
              label={copy.pullWk}
              value={values.designWindKpa}
              onPull={(v) => setField('wk', v)}
              formatValue={(v) => v.toFixed(3)}
            />
            <NumberField
              label={copy.qLive}
              unit="kN/m²"
              help={copy.qLiveHelp}
              value={qLive}
              onChange={(v) => setField('qLive', v)}
              step={0.05}
              min={0}
            />
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.control} value="—" />
              <ResultMessage tone="bad">{copy.roofAllowHelp}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.gk} value={result.gk.toFixed(3)} unit="kN/m²" />
              <ResultRow label={copy.c1} value={result.c1.toFixed(2)} unit="kN/m²" />
              <ResultRow label={copy.c2} value={result.c2.toFixed(2)} unit="kN/m²" />
              <ResultRow label={copy.c3} value={result.c3.toFixed(2)} unit="kN/m²" tone={result.c3 < 0 ? 'warn' : 'default'} />
              <ResultRow
                label={copy.control}
                value={result.control.toFixed(2)}
                unit="kN/m²"
                tone={result.verdict === 'ok' ? 'good' : result.verdict === 'check' ? 'warn' : 'bad'}
              />
              <ResultRow label={copy.allow} value={roofAllow.toFixed(2)} unit="kN/m²" />
              <ResultRow
                label={copy.util}
                value={result.util.toFixed(1)}
                unit="%"
                tone={result.util <= 100 ? 'good' : result.util <= 115 ? 'warn' : 'bad'}
              />
              <ResultRow
                label={result.spare >= 0 ? copy.spare : copy.deficit}
                value={Math.abs(result.spare).toFixed(2)}
                unit="kN/m²"
                tone={result.spare >= 0 ? 'good' : 'bad'}
              />
              <ResultRow label={copy.govLabel} value={result.gov} />
              <ResultRow
                label={copy.verdict}
                value={result.verdict === 'ok' ? copy.ok : result.verdict === 'check' ? copy.check : copy.no}
                tone={result.verdict === 'ok' ? 'good' : result.verdict === 'check' ? 'warn' : 'bad'}
              />
              {result.uplift > 0 ? (
                <ResultRow label={copy.uplift} value={result.uplift.toFixed(2)} unit="kN/m²" tone="warn" />
              ) : null}
              {result.uplift > 0 ? (
                <ResultRow label={copy.ballastNeed} value={result.ballastNeed.toFixed(1)} unit="kg/m²" />
              ) : null}
              {result.verdict === 'ok' ? (
                <ResultMessage tone="good">{copy.okMsg(result.util.toFixed(1), result.spare.toFixed(2))}</ResultMessage>
              ) : result.verdict === 'check' ? (
                <ResultMessage tone="warn">{copy.checkMsg(result.util.toFixed(1))}</ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.noMsg(result.util.toFixed(1))}</ResultMessage>
              )}
              {result.uplift > 0 ? (
                <ResultMessage tone="warn">{copy.upliftMsg(result.uplift.toFixed(2), result.ballastNeed.toFixed(1))}</ResultMessage>
              ) : (
                <ResultMessage tone="good">{copy.noUpliftMsg}</ResultMessage>
              )}
              {roofType === 'steel' ? <ResultMessage tone="warn">{copy.steelDeckMsg}</ResultMessage> : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
