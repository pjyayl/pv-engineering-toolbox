import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

type LightningClass = 'I' | 'II' | 'III';

/** 滚球半径 hr（m），GB 50057-2010 表 5.2.1：一类 30、二类 45、三类 60 */
const ROLLING_SPHERE: Record<LightningClass, number> = { I: 30, II: 45, III: 60 };

const DEFAULTS = {
  classLevel: 'III' as LightningClass,
  h: 8,
  hx: 3,
  dx: 6,
  mode: 'single' as string,
  rodGap: 10,
};

const COPY = {
  zh: {
    title: '防雷保护范围（滚球法）',
    description:
      '按 GB 50057-2010 滚球法计算单支避雷针在地面与 hx 高度水平面上的保护半径，判断被保护物是否落在保护范围内，并按目标距离反解所需最小针高。适用于独立避雷针、构架避雷针与逆变器/箱变/汇流箱的直击雷防护核算。',
    note: '滚球法仅核算直击雷保护范围；雷电感应过电压防护（SPD 选型与通流容量）应按 GB 50343 的雷击风险评估确定，本计算不含。当针高超过滚球半径时，超出部分不增加保护范围（程序按 hr 截取）。',
    groupClass: '防雷类别',
    groupGeom: '几何尺寸',
    classLevel: '建筑物防雷类别',
    classI: '第一类（滚球半径 30 m）',
    classII: '第二类（滚球半径 45 m）',
    classIII: '第三类（滚球半径 60 m）',
    hr: '滚球半径 hr',
    h: '避雷针高度 h',
    hHelp: '针尖相对地面的高度；超过滚球半径部分无效',
    hx: '被保护物高度 hx',
    hxHelp: '被保护物最高点相对地面的高度，应小于滚球半径',
    dx: '针与被保护物水平距离 d',
    dxHelp: '避雷针中心到被保护物最近点的水平投影距离',
    mode: '保护方式',
    modeSingle: '单针',
    modeDouble: '双针（等高）',
    rodGap: '双针间距',
    midWidth: '两针中点保护宽度（hx 高度）',
    midHeight: '中点保护高度上限',
    hEff: '有效计算针高',
    hEffHelp: '超过滚球半径时按 hr 截取',
    r0: '地面保护半径 r0',
    rx: 'hx 高度保护半径 rx',
    margin: '保护余量 (rx − d)',
    verdict: '保护判定',
    covered: '在保护范围内',
    uncovered: '未受保护（超出滚球范围）',
    needH: '所需最小针高',
    needHNone: '单针无法覆盖',
    needHHelp: '按当前 d 与 hx 反解，取整后上浮 0.5 m 更稳妥',
    okMsg: (rx: string, d: string) => `rx = ${rx} m ≥ d = ${d} m，被保护物处于保护范围内，余量充足可再核对边缘设备。`,
    badMsg: (rx: string, d: string, need: string) =>
      `rx = ${rx} m < d = ${d} m，存在直击雷风险。建议针高提高到 ${need} m 以上，或改用双针/避雷线，或把针移近被保护物。`,
    noneMsg: '按当前距离与高度，单支避雷针无论多高都无法覆盖（需 hr² ≥ (d + √(hx(2hr−hx)))²），请改用双针、避雷线或多针联合保护。',
    hBigMsg: '针高已超过滚球半径，超出部分对保护范围无贡献，程序按 hr 截取计算。',
    hxBigMsg: '被保护物高度已超过滚球半径，滚球法不再适用，请改用其他防护措施。',
    kpiR0: '地面保护半径',
    kpiRx: 'hx 处半径',
    kpiVerdict: '判定',
  },
  en: {
    title: 'Lightning Protection Zone (Rolling Sphere)',
    description:
      'Rolling-sphere method per GB 50057-2010: computes the protection radius of a single air terminal on the ground plane and at height hx, checks whether the object lies inside, and back-solves the minimum rod height for a given distance. For free-standing masts, structure-mounted air terminals and inverter / transformer / combiner protection.',
    note: 'Covers direct-strike protection geometry only; surge protection (SPD type and current rating) must be determined by the lightning risk assessment in GB 50343 and is not included. If the rod is taller than the rolling sphere radius, the excess does not add protection (capped at hr).',
    groupClass: 'Protection class',
    groupGeom: 'Geometry',
    classLevel: 'Structure lightning class',
    classI: 'Class I (rolling sphere 30 m)',
    classII: 'Class II (rolling sphere 45 m)',
    classIII: 'Class III (rolling sphere 60 m)',
    hr: 'Rolling sphere radius hr',
    h: 'Air terminal height h',
    hHelp: 'Tip height above ground; portion above hr is ineffective',
    hx: 'Protected object height hx',
    hxHelp: 'Highest point above ground, must be below the rolling sphere radius',
    dx: 'Horizontal distance d',
    dxHelp: 'Horizontal distance from mast centre to the nearest point of the object',
    mode: 'Protection mode',
    modeSingle: 'Single rod',
    modeDouble: 'Two rods (equal height)',
    rodGap: 'Rod spacing',
    midWidth: 'Protected width at midpoint (at hx)',
    midHeight: 'Midpoint protected height limit',
    hEff: 'Effective rod height',
    hEffHelp: 'Capped at hr when the rod is taller',
    r0: 'Protection radius on ground r0',
    rx: 'Protection radius at hx',
    margin: 'Margin (rx − d)',
    verdict: 'Protection',
    covered: 'Inside protected zone',
    uncovered: 'Not protected (outside rolling sphere)',
    needH: 'Minimum rod height',
    needHNone: 'Single rod cannot cover',
    needHHelp: 'Back-solved for current d and hx; add ~0.5 m for safety',
    okMsg: (rx: string, d: string) => `rx = ${rx} m ≥ d = ${d} m — object is inside the protected zone.`,
    badMsg: (rx: string, d: string, need: string) =>
      `rx = ${rx} m < d = ${d} m — direct strike risk. Raise the rod above ${need} m, use a two-rod / catenary arrangement, or move the rod closer.`,
    noneMsg: 'No single rod can cover this geometry (requires hr² ≥ (d + √(hx(2hr−hx)))²) — use two rods, a catenary wire or a multi-rod layout.',
    hBigMsg: 'Rod exceeds the rolling sphere radius; the excess contributes nothing and calculation is capped at hr.',
    hxBigMsg: 'Object height exceeds the rolling sphere radius — the method does not apply; use other measures.',
    kpiR0: 'Ground radius',
    kpiRx: 'Radius at hx',
    kpiVerdict: 'Verdict',
  },
};

export default function LightningProtection() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('lightning-protection', DEFAULTS);
  const { classLevel, h, hx, dx, mode, rodGap } = state;

  const result = useMemo(() => {
    const hr = ROLLING_SPHERE[classLevel] ?? 60;
    const isDouble = mode === 'double';
    const valid =
      Number.isFinite(h) && h > 0 && Number.isFinite(hx) && hx >= 0 && Number.isFinite(dx) && dx >= 0 && hx < hr &&
      Number.isFinite(rodGap) && rodGap >= 0 && (!isDouble || rodGap > 0);
    if (!valid) return { valid: false as const, hr };

    const hEff = Math.min(h, hr);
    const r0 = Math.sqrt(hEff * (2 * hr - hEff));
    const hxTerm = Math.sqrt(hx * (2 * hr - hx));
    const rx = Math.max(0, r0 - hxTerm);
    const covered = dx <= rx;
    const margin = rx - dx;

    // 反解所需最小针高： rx = d  →  √(h(2hr−h)) = d + hxTerm
    const target = dx + hxTerm;
    const needH = target <= hr ? hr - Math.sqrt(Math.max(0, hr * hr - target * target)) : null;

    // 双针（等高）：中点处两球相切，保护高度上限由几何求得；
    // 中点在 hx 高度的半宽 = 单针 rx 向中点方向的内收量，间距过大时中点脱保护（半宽 ≤ 0）
    let midWidth = 0;
    let midHeight = 0;
    let doubleCovered = covered;
    if (isDouble) {
      const half = rodGap / 2;
      // 中点保护高度：滚球在双针连线中点能触及的最高点 h_mid = hr − √(hr² − (r0 − half)²)… 的等价几何解
      const innerR = Math.max(0, r0 - half);
      midHeight = hr - Math.sqrt(Math.max(0, hr * hr - innerR * innerR));
      const midRx = Math.max(0, r0 - Math.sqrt(Math.max(0, hx * (2 * hr - hx))) - Math.max(0, half - rx));
      midWidth = 2 * midRx;
      doubleCovered = hx <= midHeight && half <= rx + 1e-9;
    }

    return { valid: true as const, hr, hEff, r0, rx, covered: isDouble ? doubleCovered : covered, margin, needH, midWidth, midHeight, isDouble };
  }, [classLevel, h, hx, dx, mode, rodGap]);

  const kpis: CalcKpiItem[] | undefined =
    result.valid && result.valid
      ? [
          { label: copy.kpiR0, value: result.r0.toFixed(1), unit: 'm' },
          { label: copy.kpiRx, value: result.rx.toFixed(1), unit: 'm', tone: result.covered ? 'good' : 'bad' },
          {
            label: copy.kpiVerdict,
            value: result.covered ? copy.covered : copy.uncovered,
            tone: result.covered ? 'good' : 'bad',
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
            <div className="calc-group-label">{copy.groupClass}</div>
            <SelectField
              label={copy.classLevel}
              value={classLevel}
              onChange={(v) => setField('classLevel', v as LightningClass)}
              options={[
                { value: 'I', label: copy.classI },
                { value: 'II', label: copy.classII },
                { value: 'III', label: copy.classIII },
              ]}
            />
            <div className="calc-group-label">{copy.groupGeom}</div>
            <NumberField
              label={copy.h}
              unit="m"
              help={copy.hHelp}
              value={h}
              onChange={(v) => setField('h', v)}
              step={0.5}
              min={0.5}
            />
            <SelectField
              label={copy.mode}
              value={mode}
              onChange={(v) => setField('mode', v)}
              options={[
                { value: 'single', label: copy.modeSingle },
                { value: 'double', label: copy.modeDouble },
              ]}
            />
            {mode === 'double' ? (
              <NumberField label={copy.rodGap} unit="m" value={rodGap} onChange={(v) => setField('rodGap', v)} step={0.5} min={0} />
            ) : null}
            <div className="calc-row-2col">
              <NumberField
                label={copy.hx}
                unit="m"
                help={copy.hxHelp}
                value={hx}
                onChange={(v) => setField('hx', v)}
                step={0.5}
                min={0}
              />
              <NumberField
                label={copy.dx}
                unit="m"
                help={copy.dxHelp}
                value={dx}
                onChange={(v) => setField('dx', v)}
                step={0.5}
                min={0}
              />
            </div>
          </>
        }
        results={
          !result.valid ? (
            <>
              <ResultRow label={copy.hr} value={String(result.hr)} unit="m" />
              <ResultMessage tone="bad">{copy.hxBigMsg}</ResultMessage>
            </>
          ) : (
            <>
              <ResultRow label={copy.hr} value={String(result.hr)} unit="m" />
              <ResultRow label={copy.hEff} value={result.hEff.toFixed(2)} unit="m" />
              <ResultRow label={copy.r0} value={result.r0.toFixed(2)} unit="m" />
              <ResultRow label={copy.rx} value={result.rx.toFixed(2)} unit="m" tone={result.covered ? 'good' : 'bad'} />
              {result.isDouble ? (
                <>
                  <ResultRow label={copy.midWidth} value={result.midWidth.toFixed(2)} unit="m" tone={result.covered ? 'good' : 'bad'} />
                  <ResultRow label={copy.midHeight} value={result.midHeight.toFixed(2)} unit="m" />
                </>
              ) : null}
              <ResultRow
                label={copy.margin}
                value={result.margin.toFixed(2)}
                unit="m"
                tone={result.margin >= 0 ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.verdict}
                value={result.covered ? copy.covered : copy.uncovered}
                tone={result.covered ? 'good' : 'bad'}
              />
              <ResultRow
                label={copy.needH}
                value={result.needH !== null ? result.needH.toFixed(2) : copy.needHNone}
                unit={result.needH !== null ? 'm' : undefined}
                tone={result.needH !== null ? 'default' : 'bad'}
              />
              {result.covered ? (
                <ResultMessage tone="good">{copy.okMsg(result.rx.toFixed(2), dx.toFixed(2))}</ResultMessage>
              ) : result.needH !== null ? (
                <ResultMessage tone="bad">
                  {copy.badMsg(result.rx.toFixed(2), dx.toFixed(2), result.needH.toFixed(2))}
                </ResultMessage>
              ) : (
                <ResultMessage tone="bad">{copy.noneMsg}</ResultMessage>
              )}
              {h > result.hr ? <ResultMessage tone="warn">{copy.hBigMsg}</ResultMessage> : null}
              {result.needH !== null && result.needH > h ? (
                <ResultMessage tone="warn">{copy.needHHelp}</ResultMessage>
              ) : null}
            </>
          )
        }
      />
    </CalcPage>
  );
}
