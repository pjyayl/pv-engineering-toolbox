import { useMemo } from 'react';
import { CalcPage, CalcGrid, ResultRow, ResultMessage, CalcKpiItem } from '../../components/CalcPanel';
import { NumberField } from '../../components/fields';
import { useLocale } from '../../i18n/LocaleContext';
import { useCalcState } from '../../hooks/useCalcState';
import { solarDeclination, solarPosition, DEG } from './solarEngine';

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
    note: '水平单轴（轴线南北向）：理想角由太阳方位角直接给出 θideal = atan2 几何式，本工具用入射角最小化 + 回溯几何约束 θbt = acos(min(1, pitch/(chord·sinθsol))) 的工程近似；回溯仅在太阳高度角较低的清晨/傍晚起作用。跟踪增益为瞬时直射几何增益（cosθ 改善），年增益受散射占比与云量影响显著低于瞬时峰值。',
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
    sunAz: '太阳方位角（偏南）',
    idealAngle: '理想跟踪角',
    appliedAngle: '实际跟踪角（回溯/限位后）',
    limitAngle: '机械限位角',
    backtrackAngle: '回溯约束角',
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
    note: 'Horizontal single-axis (N–S axis): ideal angle from sun geometry; backtracking uses the engineering constraint θbt = acos(min(1, pitch/(chord·sinθsol))), active only at low sun angles. Instantaneous gain is a direct-beam cosθ improvement — annual gain is far lower once diffuse share and cloud are included.',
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
    sunAz: 'Solar azimuth (from south)',
    idealAngle: 'Ideal tracking angle',
    appliedAngle: 'Achievable angle (after limits)',
    limitAngle: 'Mechanical limit angle',
    backtrackAngle: 'Backtracking limit angle',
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
  const altRad = pos.altitudeDeg * DEG;
  const azRad = (pos.azimuthDeg - axisAzimuthDev) * DEG;

  // 理想跟踪角：使组件法向与太阳入射面在跟踪平面内对齐（水平轴简化式）
  // θideal = atan2(sinAz·cosAlt, sinAlt) 再叠加转轴倾角修正
  const idealRaw = Math.atan2(Math.sin(azRad) * Math.cos(altRad), Math.max(1e-9, Math.sin(altRad)));
  const idealAngle = (idealRaw / DEG + axisTiltDeg) % 360;
  const idealNorm = idealAngle > 180 ? idealAngle - 360 : idealAngle;

  // 回溯约束：θbt = acos(min(1, pitch/(chord·max(sinAlt,ε))))，太阳低时起作用
  const sinAlt = Math.max(0.02, Math.sin(altRad));
  const btArg = Math.min(1, pitchM / (chordM * sinAlt));
  const backtrackAngle = Math.acos(btArg) / DEG;

  // 机械限位（典型 ±52°~±60°，取 55°）
  const limitAngle = 55;
  const clampedIdeal = Math.max(-limitAngle, Math.min(limitAngle, idealNorm));
  const appliedAngle = Math.max(-backtrackAngle, Math.min(backtrackAngle, clampedIdeal));

  // 瞬时直射增益：跟踪后入射角余弦 vs 固定 30° 南向倾角的入射角余弦（复用太阳引擎球面余弦公式）
  const cosFixed = Math.max(
    0,
    Math.sin(decl * DEG) * Math.sin(lat * DEG) * Math.cos(30 * DEG) -
      Math.sin(decl * DEG) * Math.cos(lat * DEG) * Math.sin(30 * DEG) +
      Math.cos(decl * DEG) * Math.cos(lat * DEG) * Math.cos(30 * DEG) * Math.cos(((hourFloat - 12) * 15) * DEG) +
      Math.cos(decl * DEG) * Math.sin(lat * DEG) * Math.sin(30 * DEG) * Math.cos(((hourFloat - 12) * 15) * DEG),
  );
  const cosTracking = Math.max(0, Math.cos((appliedAngle - pos.azimuthDeg) * DEG) * Math.cos(altRad) + Math.sin(appliedAngle * DEG) * Math.sin(altRad));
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
    belowHorizon: pos.altitudeDeg <= 0,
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
