import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { solarDeclination, solarPosition, cosIncidence, DEG } from './solarEngine';

const DEFAULTS = {
  lat: 34,
  chordM: 4.2,
  pitchM: 7.5,
  axisTiltDeg: 0,
  axisAzimuthDev: 0,
  stowWindMs: 18,
  operatingWindMs: 30,
  hourFloat: 10,
  dayOfYear: 172,
};

const COPY = {
  zh: {
    title: '单轴跟踪支架计算',
    description:
      '按太阳位置反解水平单轴跟踪的理想旋转角，叠加回溯（backtracking）与机械限位约束，给出该时刻可实现的跟踪角、相对固定倾角的瞬时增益，并校核大风停机角与停机风速。用于地面电站跟踪方案比选。',
    note: '按轴线 3D 向量（倾角轴 + 方位偏差）求解最佳跟踪滚转角，并按 Anderson-Mikofski 几何推导邻排零遮挡回溯极限（仅太阳高度较低时起作用），叠加上下机械限位 ±55°。瞬时增益为直射 cosθ 改善，年增益受散射与云量影响显著低于瞬时峰值。',
    groupTracker: '跟踪参数',
    groupSun: '太阳时刻',
    lat: '纬度（带符号）',
    chord: '组件弦长（单排宽度）',
    pitch: '跟踪排距 pitch',
    axisTilt: '转轴倾角（0=水平轴）',
    axisAzimuth: '转轴方位偏差（0=正南北）',
    stowWind: '停机触发风速',
    operatingWind: '运行风速上限（设计值）',
    hourFloat: '时刻（真太阳时）',
    dayOfYear: '日期（年积日 1–365）',
    sunAlt: '太阳高度角',
    sunAz: '太阳方位角（正北0°·东−·西+）',
    idealAngle: '理想跟踪角（−东 / +西）',
    appliedAngle: '实际跟踪角（回溯/限位后）',
    limitAngle: '机械限位角',
    backtrackAngle: '回溯约束角（90°=未触发）',
    incidentGain: '相对固定 30° 的瞬时直射增益',
    stowVerdict: '大风工况',
    stowStateOk: '跟踪运行',
    stowStateStow: '已停机',
    stowOkText: '风速未达停机阈值，处于跟踪运行状态',
    stowMsg: (v: string, s: string) => `运行风速 ${v} m/s 已达停机阈值 ${s} m/s，支架须转入停机角（水平或厂家规定停机角）并锁定。`,
    noTrackMsg: '太阳低于地平线，无跟踪意义。',
    invalidMsg: '请输入有效值：纬度 −90°～90°、弦长/排距 > 0 且排距 ≥ 弦长、时刻 0～24、积日 1～365、风速 ≥ 0。',
    kpiAngle: '实际跟踪角',
    kpiGain: '瞬时增益',
    kpiStow: '停机状态',
  },
  en: {
    title: 'Single-Axis Tracker',
    description:
      'Back-solves the ideal rotation angle of a horizontal single-axis tracker from the sun position, applies backtracking and mechanical limits, gives the achievable angle and instantaneous gain vs a fixed 30° plane, and checks high-wind stow.',
    note: 'Solves the ideal roll angle from 3D tracker axis geometry (axis tilt + azimuth) and applies Anderson-Mikofski backtracking when low sun threatens adjacent rows, plus ±55° mechanical stops. Instantaneous beam gain exceeds annual energy gain due to diffuse irradiance and clouds.',
    groupTracker: 'Tracker parameters',
    groupSun: 'Sun time',
    lat: 'Latitude (signed)',
    chord: 'Chord width (row width)',
    pitch: 'Tracker pitch',
    axisTilt: 'Axis tilt (0 = horizontal)',
    axisAzimuth: 'Axis azimuth deviation (0 = due N–S)',
    stowWind: 'Stow trigger wind speed',
    operatingWind: 'Operating wind limit (design)',
    hourFloat: 'Time (true solar)',
    dayOfYear: 'Day of year (1–365)',
    sunAlt: 'Solar altitude',
    sunAz: 'Solar azimuth (0°=N, −E/+W)',
    idealAngle: 'Ideal tracking angle (−E / +W)',
    appliedAngle: 'Achievable angle (after limits)',
    limitAngle: 'Mechanical limit angle',
    backtrackAngle: 'Backtracking cap (90° = inactive)',
    incidentGain: 'Instantaneous beam gain vs fixed 30°',
    stowVerdict: 'High-wind state',
    stowStateOk: 'Tracking',
    stowStateStow: 'Stowed',
    stowOkText: 'wind is below the stow threshold',
    stowMsg: (v: string, s: string) => `Wind ${v} m/s has reached the stow threshold ${s} m/s — the tracker must move to its stow angle and lock.`,
    noTrackMsg: 'Sun is below the horizon — no tracking benefit.',
    invalidMsg: 'Enter valid values: latitude −90°–90°, chord/pitch > 0 with pitch ≥ chord, time 0–24, day 1–365, wind ≥ 0.',
    kpiAngle: 'Achievable Angle',
    kpiGain: 'Instant Gain',
    kpiStow: 'Stow State',
  },
};

export interface SingleAxisParams {
  lat: number;
  chordM: number;
  pitchM: number;
  axisTiltDeg: number;
  axisAzimuthDev: number;
  stowWindMs: number;
  operatingWindMs: number;
  hourFloat: number;
  dayOfYear: number;
}

/** 单轴跟踪（纯函数）：理想角反解 + 回溯 + 限位 + 停机校核 */
export function computeSingleAxisTracker(p: SingleAxisParams) {
  const { lat, chordM, pitchM, axisTiltDeg, axisAzimuthDev, stowWindMs, operatingWindMs, hourFloat, dayOfYear } = p;
  const valid =
    Number.isFinite(lat) && lat >= -90 && lat <= 90 &&
    Number.isFinite(chordM) && chordM > 0 &&
    Number.isFinite(pitchM) && pitchM >= chordM &&
    Number.isFinite(axisTiltDeg) && axisTiltDeg >= 0 && axisTiltDeg <= 90 &&
    Number.isFinite(axisAzimuthDev) && axisAzimuthDev >= -90 && axisAzimuthDev <= 90 &&
    Number.isFinite(stowWindMs) && stowWindMs >= 0 &&
    Number.isFinite(operatingWindMs) && operatingWindMs >= 0 &&
    Number.isFinite(hourFloat) && hourFloat >= 0 && hourFloat <= 24 &&
    Number.isFinite(dayOfYear) && dayOfYear >= 1 && dayOfYear <= 365;
  if (!valid) return null;

  const decl = solarDeclination(dayOfYear);
  const pos = solarPosition(lat, decl, hourFloat);
  const belowHorizon = pos.altitudeDeg <= 0;
  const limitAngle = 55;

  if (belowHorizon) {
    return {
      sunAlt: pos.altitudeDeg,
      sunAz: pos.azimuthDeg,
      idealAngle: 0,
      appliedAngle: 0,
      limitAngle,
      backtrackAngle: 0,
      gainPct: 0,
      stowTriggered: operatingWindMs >= stowWindMs,
      belowHorizon: true,
    };
  }

  // solarPosition 方位角约定：0°=正北、−90°=正东、+90°=正西、±180°=正南 → 对应 (East, North, Up) 太阳向量
  const altRad = pos.altitudeDeg * DEG;
  const azRad = pos.azimuthDeg * DEG;
  const sE = -Math.cos(altRad) * Math.sin(azRad);
  const sN = Math.cos(altRad) * Math.cos(azRad);
  const sU = Math.sin(altRad);

  // 转轴标准基：axisAzimuthDev 为转轴朝南面的方位偏差 γ（西正东负），axisTiltDeg 为轴向向南倾斜角 βa
  const psi = axisAzimuthDev * DEG;
  const betaA = axisTiltDeg * DEG;
  const eEastX = Math.cos(psi);
  const eEastY = -Math.sin(psi);
  const n0X = -Math.sin(psi) * Math.sin(betaA);
  const n0Y = -Math.cos(psi) * Math.sin(betaA);
  const n0Z = Math.cos(betaA);

  // 太阳在跟踪平面（与轴垂直的跨向平面）内的正交投影分量：正值向西跟踪（θ>0）
  const sW = -(sE * eEastX + sN * eEastY);
  const sN0 = sE * n0X + sN * n0Y + sU * n0Z;

  // 理想滚转角 θideal = atan2(sW, max(ε, sN0))，范围 (-90°, +90°)
  const idealNorm = Math.atan2(sW, Math.max(1e-9, sN0)) / DEG;

  // Anderson-Mikofski / NREL 无遮挡回溯边界：cos(θideal − θ) ≤ (pitch/chord)·cos(θideal)
  const absIdeal = Math.abs(idealNorm);
  const btRhs = (pitchM / chordM) * Math.cos(absIdeal * DEG);
  const backtrackAngle =
    btRhs < 1 && absIdeal > 1e-6 ? Math.max(0, absIdeal - Math.acos(Math.max(0, btRhs)) / DEG) : 90;

  const effectiveLimit = Math.min(limitAngle, backtrackAngle);
  const appliedAngle = Math.max(-effectiveLimit, Math.min(effectiveLimit, idealNorm));

  // 瞬时直射增益：跟踪法向与太阳夹角余弦 vs 同半球 30° 固定倾角（南半球朝北 γ=180°）
  const appRad = appliedAngle * DEG;
  const cosTracking = Math.max(0, Math.cos(appRad) * sN0 + Math.sin(appRad) * sW);
  const cosFixed = Math.max(0, cosIncidence(lat, decl, hourFloat, 30, lat >= 0 ? 0 : 180));
  const gainPct = cosFixed > 1e-9 ? (cosTracking / cosFixed - 1) * 100 : 0;

  const stowTriggered = operatingWindMs >= stowWindMs;

  return {
    sunAlt: pos.altitudeDeg,
    sunAz: pos.azimuthDeg,
    idealAngle: idealNorm,
    appliedAngle,
    limitAngle,
    backtrackAngle,
    gainPct,
    stowTriggered,
    belowHorizon: false,
  };
}

export default function SingleAxisTracker() {
  const { locale } = useLocale();
  const copy = COPY[locale];
  const { state, setField, reset } = useCalcState('single-axis-tracker', DEFAULTS);
  const { lat, chordM, pitchM, axisTiltDeg, axisAzimuthDev, stowWindMs, operatingWindMs, hourFloat, dayOfYear } = state;

  const result = useMemo(
    () =>
      computeSingleAxisTracker({
        lat, chordM, pitchM, axisTiltDeg, axisAzimuthDev, stowWindMs, operatingWindMs, hourFloat, dayOfYear,
      }),
    [lat, chordM, pitchM, axisTiltDeg, axisAzimuthDev, stowWindMs, operatingWindMs, hourFloat, dayOfYear],
  );

  const kpis: CalcKpiItem[] = result
    ? [
        { label: copy.kpiAngle, value: result.appliedAngle.toFixed(1), unit: '°', tone: 'good' },
        { label: copy.kpiGain, value: result.gainPct.toFixed(1), unit: '%', tone: result.gainPct >= 0 ? 'good' : 'warn' },
        { label: copy.kpiStow, value: result.stowTriggered ? copy.stowStateStow : copy.stowStateOk, tone: result.stowTriggered ? 'bad' : 'good' },
      ]
    : [{ label: copy.kpiAngle, value: '—', unit: '°', tone: 'bad' }];

  return (
    <CalcPage title={copy.title} description={copy.description} note={copy.note}>
      <CalcGrid
        onReset={reset}
        kpis={kpis}
        inputs={
          <>
            <div className="calc-group-label">{copy.groupTracker}</div>
            <NumberField label={copy.lat} unit="°" value={lat} onChange={(v) => setField('lat', v)} step={0.1} min={-90} max={90} />
            <div className="calc-row-2col">
              <NumberField label={copy.chord} unit="m" value={chordM} onChange={(v) => setField('chordM', v)} step={0.1} min={0.1} />
              <NumberField label={copy.pitch} unit="m" value={pitchM} onChange={(v) => setField('pitchM', v)} step={0.1} min={0.1} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.axisTilt} unit="°" value={axisTiltDeg} onChange={(v) => setField('axisTiltDeg', v)} step={1} min={0} max={90} />
              <NumberField label={copy.axisAzimuth} unit="°" value={axisAzimuthDev} onChange={(v) => setField('axisAzimuthDev', v)} step={1} min={-90} max={90} />
            </div>
            <div className="calc-row-2col">
              <NumberField label={copy.stowWind} unit="m/s" value={stowWindMs} onChange={(v) => setField('stowWindMs', v)} step={1} min={0} />
              <NumberField label={copy.operatingWind} unit="m/s" value={operatingWindMs} onChange={(v) => setField('operatingWindMs', v)} step={1} min={0} />
            </div>
            <div className="calc-group-label">{copy.groupSun}</div>
            <div className="calc-row-2col">
              <NumberField label={copy.hourFloat} unit="h" value={hourFloat} onChange={(v) => setField('hourFloat', v)} step={0.5} min={0} max={24} />
              <NumberField label={copy.dayOfYear} value={dayOfYear} onChange={(v) => setField('dayOfYear', Math.round(v))} step={1} min={1} max={365} />
            </div>
          </>
        }
        results={
          result ? (
            <>
              <ResultRow label={copy.sunAlt} value={result.sunAlt.toFixed(1)} unit="°" />
              <ResultRow label={copy.sunAz} value={result.sunAz.toFixed(1)} unit="°" />
              <ResultRow label={copy.idealAngle} value={result.idealAngle.toFixed(1)} unit="°" />
              <ResultRow label={copy.backtrackAngle} value={result.backtrackAngle.toFixed(1)} unit="°" />
              <ResultRow label={copy.limitAngle} value={result.limitAngle.toFixed(0)} unit="°" />
              <ResultRow label={copy.appliedAngle} value={result.appliedAngle.toFixed(1)} unit="°" tone="good" />
              <ResultRow label={copy.incidentGain} value={result.gainPct.toFixed(1)} unit="%" tone={result.gainPct >= 0 ? 'good' : 'warn'} />
              <ResultRow label={copy.stowVerdict} value={result.stowTriggered ? copy.stowStateStow : copy.stowStateOk} tone={result.stowTriggered ? 'bad' : 'good'} />
              {result.belowHorizon ? <ResultMessage tone="warn">{copy.noTrackMsg}</ResultMessage> : null}
              {result.stowTriggered ? (
                <ResultMessage tone="bad">{copy.stowMsg(operatingWindMs.toFixed(1), stowWindMs.toFixed(1))}</ResultMessage>
              ) : (
                <ResultMessage tone="good">{copy.stowStateOk} — {copy.stowOkText}</ResultMessage>
              )}
            </>
          ) : (
            <ResultMessage tone="bad">{copy.invalidMsg}</ResultMessage>
          )
        }
      />
    </CalcPage>
  );
}
