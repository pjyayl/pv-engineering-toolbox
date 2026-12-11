import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField, SelectField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';

const DEFAULTS = {
  shaftDiameter: 76,
  helixDiameter: 300,
  helixCount: 1,
  embedDepth: 1.8,
  installTorque: 2500,
  ktFactor: 10,
  soilCu: 40,
  soilFrictionDeg: 30,
  soilType: 'clay' as string,
  designTension: 15,
  designCompression: 8,
};

const COPY = {
  zh: {
    title: '螺旋地桩承载力估算',
    description:
      '双轨估算螺旋地桩抗拔/抗压承载力：安装扭矩相关法（Qult ≈ Kt·Tinstall）与叶片承压法（按叶片投影面积×土体强度，抗拔取倒锥破坏面、抗压取圆柱剪切面），取小值作设计控制，给出安全系数与适用性提示。用于地面电站支架基础选型。',
    note: '扭矩相关法经验系数 Kt 随土性在 7～12 m⁻¹ 量级（粘性土偏上限、砂土偏下限），须以现场扭矩-拉拔试验标定；叶片承压法为端承类比简化，未计群桩效应与侧摩阻的长期蠕变。正式设计须按厂家地桩手册与现场试验确定。',
    groupPile: '地桩尺寸',
    groupSoil: '土体参数',
    groupLoad: '作用效应',
    shaftDiameter: '轴管外径',
    helixDiameter: '叶片外径',
    helixCount: '叶片数量',
    embedDepth: '埋深（叶片中心深）',
    installTorque: '安装扭矩 Tinstall',
    ktFactor: '扭矩系数 Kt',
    soilCu: '土体不排水抗剪强度 cu（粘性）',
    soilFriction: '有效内摩擦角 φ′（砂性）',
    soilType: '土性主导',
    soilClay: '粘性土（cu 控制）',
    soilSand: '砂土（φ′ 控制）',
    designTension: '单桩抗拔设计值',
    designCompression: '单桩抗压设计值',
    qTorque: '扭矩法极限抗拔 Qu,torque',
    qHelixTension: '叶片法极限抗拔 Qu,helix',
    qHelixCompression: '叶片法极限抗压 Qc,helix',
    qUltTension: '控制极限抗拔 Qu（取小）',
    qUltCompression: '控制极限抗压 Qc（取小）',
    safetyTension: '抗拔安全系数',
    safetyCompression: '抗压安全系数',
    verdict: '承载判定',
    pass: '满足',
    fail: '不满足',
    okMsg: '抗拔与抗压安全系数均达标，地桩规格可满足方案阶段要求（须现场试验确认）。',
    failMsgT: (s: string) => `抗拔安全系数 ${s} 不足，建议加深埋深、增大叶片直径或增加单桩叶片数，并复核扭矩系数现场标定。`,
    failMsgC: (s: string) => `抗压安全系数 ${s} 不足，建议增大叶片直径/轴管刚度并校核压曲与侧向稳定。`,
    invalidMsg: '请输入有效正数：尺寸/埋深/扭矩/Kt/土参数须大于 0，设计值须大于 0。',
    kpiTension: '抗拔安全系数',
    kpiCompression: '抗压安全系数',
    kpiVerdict: '判定',
  },
  en: {
    title: 'Screw Pile Capacity',
    description:
      'Dual-track estimate of screw-pile uplift/compression capacity: installation-torque correlation (Qult ≈ Kt·Tinstall) and helix bearing-plate method (projected helix area × soil strength), governed by the smaller value. For ground-mount racking foundations.',
    note: 'Kt typically ranges 7–12 m⁻¹ (upper end in clays, lower in sands) and must be calibrated by on-site torque/pull-out tests; the helix method is an end-bearing analogy without group effects or long-term creep. Final design follows manufacturer manuals and field tests.',
    groupPile: 'Pile geometry',
    groupSoil: 'Soil parameters',
    groupLoad: 'Actions',
    shaftDiameter: 'Shaft outer diameter',
    helixDiameter: 'Helix outer diameter',
    helixCount: 'Helix count',
    embedDepth: 'Embedment (to helix centre)',
    installTorque: 'Installation torque Tinstall',
    ktFactor: 'Torque factor Kt',
    soilCu: 'Undrained shear strength cu (clay)',
    soilFriction: 'Effective friction angle φ′ (sand)',
    soilType: 'Governing soil',
    soilClay: 'Clayey (cu governs)',
    soilSand: 'Sandy (φ′ governs)',
    designTension: 'Design uplift per pile',
    designCompression: 'Design compression per pile',
    qTorque: 'Torque-method ultimate uplift Qu,torque',
    qHelixTension: 'Helix-method ultimate uplift Qu,helix',
    qHelixCompression: 'Helix-method ultimate compression Qc,helix',
    qUltTension: 'Governing ultimate uplift Qu (min)',
    qUltCompression: 'Governing ultimate compression Qc (min)',
    safetyTension: 'Uplift safety factor',
    safetyCompression: 'Compression safety factor',
    verdict: 'Verdict',
    pass: 'Pass',
    fail: 'Fail',
    okMsg: 'Both uplift and compression safety factors pass — geometry is adequate at planning stage (field-test confirmation required).',
    failMsgT: (s: string) => `Uplift safety factor ${s} is inadequate — deepen embedment, enlarge the helix, add blades, and recalibrate Kt on site.`,
    failMsgC: (s: string) => `Compression safety factor ${s} is inadequate — enlarge the helix/shaft and check buckling and lateral stability.`,
    invalidMsg: 'Enter positive values: dimensions, embedment, torque, Kt and soil parameters > 0; design actions > 0.',
    kpiTension: 'Uplift SF',
    kpiCompression: 'Compression SF',
    kpiVerdict: 'Verdict',
  },
};

export interface ScrewPileParams {
  shaftDiameter: number;
  helixDiameter: number;
  helixCount: number;
  embedDepth: number;
  installTorque: number;
  ktFactor: number;
  soilCu: number;
  soilFrictionDeg: number;
  soilType: string;
  designTension: number;
  designCompression: number;
}

/** 螺旋地桩承载力（纯函数）：扭矩相关法 + 叶片承压法双轨取小 */
export function computeScrewPile(p: ScrewPileParams) {
  const {
    shaftDiameter, helixDiameter, helixCount, embedDepth, installTorque, ktFactor,
    soilCu, soilFrictionDeg, soilType, designTension, designCompression,
  } = p;
  const valid =
    Number.isFinite(shaftDiameter) && shaftDiameter > 0 &&
    Number.isFinite(helixDiameter) && helixDiameter > shaftDiameter &&
    Number.isFinite(helixCount) && helixCount >= 1 &&
    Number.isFinite(embedDepth) && embedDepth > 0 &&
    Number.isFinite(installTorque) && installTorque > 0 &&
    Number.isFinite(ktFactor) && ktFactor > 0 &&
    Number.isFinite(soilCu) && soilCu > 0 &&
    Number.isFinite(soilFrictionDeg) && soilFrictionDeg > 0 && soilFrictionDeg <= 45 &&
    Number.isFinite(designTension) && designTension > 0 &&
    Number.isFinite(designCompression) && designCompression >= 0;
  if (!valid) return null;

  const n = Math.max(1, Math.round(helixCount));
  const dHelixM = helixDiameter / 1000;
  const dShaftM = shaftDiameter / 1000;
  const aHelix = (Math.PI / 4) * (dHelixM * dHelixM - dShaftM * dShaftM); // m²
  const shaftPerimeterM = Math.PI * dShaftM;
  const embedM = embedDepth;

  // 扭矩相关法（抗拔）：Qu = Kt · Tinstall
  const qTorque = (ktFactor * installTorque) / 1000;

  let qHelixTension: number;
  let qHelixCompression: number;
  if (soilType === 'sand') {
    const phi = (soilFrictionDeg * Math.PI) / 180;
    const nq = Math.exp(Math.PI * Math.tan(phi)) * Math.pow(Math.tan(Math.PI / 4 + phi / 2), 2);
    const gamma = 18; // kN/m³ 典型重度
    const qBearing = gamma * embedM * (nq - 1);
    qHelixCompression = n * aHelix * qBearing;
    qHelixTension = n * aHelix * qBearing * 0.75; // 抗拔折减（倒锥破坏+吸力损失近似）
  } else {
    const nc = 9; // 粘性土承载力系数（深埋）
    qHelixCompression = n * aHelix * nc * soilCu;
    qHelixTension = n * aHelix * nc * soilCu * 0.8;
  }

  // 侧摩阻补充（抗压）：shaft 侧壁与土摩擦，按埋深线性（简化 τ = cu 或 σ′tanδ 的低值）
  const shaftSkin = (soilType === 'sand'
    ? 0.5 * 18 * embedM * Math.tan((soilFrictionDeg * 2 * Math.PI) / 180 * 0.5)
    : soilCu * 0.6) * shaftPerimeterM * embedM;
  const qHelixCompressionTotal = qHelixCompression + shaftSkin;

  const quTension = Math.min(qTorque, qHelixTension);
  const qcCompression = qHelixCompressionTotal; // 抗压以叶片承压+侧摩阻为准（扭矩法只适用于抗拔标定）
  const sfTension = designTension > 0 ? quTension / designTension : Infinity;
  const sfCompression = designCompression > 0 ? qcCompression / designCompression : Infinity;

  return {
    qTorque,
    qHelixTension,
    qHelixCompression: qHelixCompressionTotal,
    quTension,
    qcCompression,
    sfTension,
    sfCompression,
    okTension: sfTension >= 1.5,
    okCompression: sfCompression >= 1.5,
    ok: sfTension >= 1.5 && sfCompression >= 1.5,
  };
}

export default function ScrewPileCapacity() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('screw-pile', DEFAULTS);
  const {
    shaftDiameter, helixDiameter, helixCount, embedDepth, installTorque, ktFactor,
    soilCu, soilFrictionDeg, soilType, designTension, designCompression,
  } = state;

  const result = useMemo(
    () =>
      computeScrewPile({
        shaftDiameter, helixDiameter, helixCount, embedDepth, installTorque, ktFactor,
        soilCu, soilFrictionDeg, soilType, designTension, designCompression,
      }),
    [shaftDiameter, helixDiameter, helixCount, embedDepth, installTorque, ktFactor, soilCu, soilFrictionDeg, soilType, designTension, designCompression],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiTension, value: result.sfTension.toFixed(2), tone: result.okTension ? 'good' : 'bad' },
        { label: copy.kpiCompression, value: result.sfCompression.toFixed(2), tone: result.okCompression ? 'good' : 'bad' },
        { label: copy.kpiVerdict, value: result.ok ? copy.pass : copy.fail, tone: result.ok ? 'good' : 'bad' },
      ]
    : [{ label: copy.kpiTension, value: '—', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupPile}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.shaftDiameter} unit="mm" value={shaftDiameter} onChange={(v) => setField('shaftDiameter', v)} step={1} min={20} />
              <NumberField label={copy.helixDiameter} unit="mm" value={helixDiameter} onChange={(v) => setField('helixDiameter', v)} step={10} min={50} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.helixCount} value={helixCount} onChange={(v) => setField('helixCount', Math.round(v))} step={1} min={1} />
              <NumberField label={copy.embedDepth} unit="m" value={embedDepth} onChange={(v) => setField('embedDepth', v)} step={0.1} min={0.3} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.installTorque} unit="N·m" value={installTorque} onChange={(v) => setField('installTorque', v)} step={100} min={100} />
              <NumberField label={copy.ktFactor} unit="m⁻¹" value={ktFactor} onChange={(v) => setField('ktFactor', v)} step={0.1} min={3} max={15} />
            </div>
            <div className="calc-group-label">{copy.groupSoil}</div>
            <SelectField
              label={copy.soilType}
              value={soilType}
              onChange={(v) => setField('soilType', v)}
              options={[
                { value: 'clay', label: copy.soilClay },
                { value: 'sand', label: copy.soilSand },
              ]}
            />
            <div className="calc-row-2col">
              <NumberField label={copy.soilCu} unit="kPa" value={soilCu} onChange={(v) => setField('soilCu', v)} step={5} min={5} />
              <NumberField label={copy.soilFriction} unit="°" value={soilFrictionDeg} onChange={(v) => setField('soilFrictionDeg', v)} step={1} min={15} max={45} />
            </div>
            <div className="calc-group-label">{copy.groupLoad}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.designTension} unit="kN" value={designTension} onChange={(v) => setField('designTension', v)} step={1} min={0.1} />
              <NumberField label={copy.designCompression} unit="kN" value={designCompression} onChange={(v) => setField('designCompression', v)} step={1} min={0} />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.qTorque} value={result.qTorque.toFixed(1)} unit="kN" />
              <ResultRow label={copy.qHelixTension} value={result.qHelixTension.toFixed(1)} unit="kN" />
              <ResultRow label={copy.qUltTension} value={result.quTension.toFixed(1)} unit="kN" tone="good" />
              <ResultRow label={copy.qHelixCompression} value={result.qHelixCompression.toFixed(1)} unit="kN" />
              <ResultRow label={copy.qUltCompression} value={result.qcCompression.toFixed(1)} unit="kN" tone="good" />
              <ResultRow label={copy.safetyTension} value={result.sfTension.toFixed(2)} tone={result.okTension ? 'good' : 'bad'} />
              <ResultRow label={copy.safetyCompression} value={result.sfCompression.toFixed(2)} tone={result.okCompression ? 'good' : 'bad'} />
              <ResultRow label={copy.verdict} value={result.ok ? copy.pass : copy.fail} tone={result.ok ? 'good' : 'bad'} />
              {result.ok ? <ResultMessage tone="good">{copy.okMsg}</ResultMessage> : null}
              {!result.okTension ? <ResultMessage tone="bad">{copy.failMsgT(result.sfTension.toFixed(2))}</ResultMessage> : null}
              {!result.okCompression ? <ResultMessage tone="bad">{copy.failMsgC(result.sfCompression.toFixed(2))}</ResultMessage> : null}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
