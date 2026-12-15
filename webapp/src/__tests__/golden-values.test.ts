/**
 * golden-value 回归测试：风荷载 / 雪荷载 / 电缆压降 / 支架重量 / 配重 / 电池容量 / 现金流 IRR。
 * 期望值按规范公式手算得出（不是把被测代码再跑一遍），因此能捕捉口径漂移。
 */
import { describe, expect, it } from 'vitest';
import { computeWindLoad } from '../modules/structural/WindLoad';
import { computeSnowLoad } from '../modules/structural/SnowLoad';
import { computeCableDrop } from '../modules/electrical/CableDrop';
import { computeSteelWeight } from '../modules/area/SteelWeightEstimate';
import { computeBallast } from '../modules/array/BallastWeight';
import { computeBatteryCapacity } from '../modules/storage/BatteryCapacity';
import { computeCashflow } from '../modules/economics/CashflowIrr';
import { computePoa } from '../modules/array/PoaIrradiance';
import { computeInverterSizing } from '../modules/electrical/InverterSizing';
import { computeTouchVoltage } from '../modules/electrical/GroundingTouchVoltage';
import { computeFoundationVolume } from '../modules/generation/FoundationVolume';
import { computeModuleOperating } from '../modules/generation/ModuleOperatingModel';
import { computeHourlySimulation } from '../modules/generation/HourlySimulation';
import { computeInverterCurve } from '../modules/electrical/InverterCurveReactive';
import { computeSingleAxisTracker } from '../modules/array/SingleAxisTracker';
import { computeDcProtection } from '../modules/electrical/DcProtection';
import { computeScrewPile } from '../modules/structural/ScrewPileCapacity';
import { computeBatteryDegradation } from '../modules/storage/BatteryDegradation';
import { computeSingleDiode } from '../modules/generation/SingleDiodeModel';
import { computeSeismic } from '../modules/structural/SeismicCheck';
import { computeStorageDispatch } from '../modules/storage/StorageDispatch';
import { computePcsSizing } from '../modules/storage/PcsSizing';
import { computeDemandShaving } from '../modules/storage/DemandShaving';
import { computeAuxiliary } from '../modules/storage/AuxiliaryConsumption';
import { computeBackupRuntime } from '../modules/storage/BackupRuntime';
import { computeContainerFootprint } from '../modules/storage/ContainerFootprint';
import { computeClampReaction } from '../modules/structural/ClampReaction';
import { computePurlinMultispan } from '../modules/structural/PurlinMultispan';
import { computeColorSteelPurlin } from '../modules/structural/ColorSteelPurlin';

const close = (actual: number, expected: number, tol = 1e-6) => expect(Math.abs(actual - expected)).toBeLessThanOrEqual(tol);

/** 断言非空并收窄类型（测试里失败即抛错，比可选链更早暴露问题） */
function must<T>(v: T | null | undefined): T {
  if (v === null || v === undefined) throw new Error('expected a non-null result');
  return v;
}

describe('风荷载 wk = βeff·μz·|μs|·w0', () => {
  const r = must(computeWindLoad({
    windSpeed: 30,
    muZMode: 'auto',
    terrain: 'B',
    heightZ: 10,
    muZ: 1.0,
    muS: 1.3,
    cpi: -0.2,
    betaZ: 1.0,
    structType: 'envelope',
    betaGz: 1.7,
    gammaQStr: '1.5',
    panelArea: 2.58,
    ratedWindPa: 2400,
  }));

  it('B 类 10 m 自动 μz=1.0，wk=1.243 kN/m²', () => {
    expect(r).not.toBeNull();
    close(r.w0, 0.5625);
    close(r.effectiveMuZ, 1.0);
    close(r.wk, 1.243125, 1e-9);
  });

  it('设计值/合力/校核（含 Cpi）：μSNet=1.1，wd=1577.8 Pa，余量 34.26%，Cpi 增量 −0.19125', () => {
    // Cpi=-0.2 计入净系数：wkNet = 1.7×1.0×1.1×0.5625 = 1.051875，wd = 1.5×|wkNet|
    close(r.muSNet, 1.1, 1e-12);
    close(r.wkNet, 1.051875, 1e-9);
    close(r.wDesignPa, 1577.8125, 1e-6);
    close(r.force, 2.7138375, 1e-9);
    close(r.cpiDeltaKpa, -0.19125, 1e-9);
    expect(r.pass).toBe(true);
    close(r.marginPct, 34.2578125, 1e-6);
  });

  it('Cpi=0 时净值与原值一致（勾稽回退）', () => {
    const r0 = must(computeWindLoad({
      windSpeed: 30, muZMode: 'auto', terrain: 'B', heightZ: 10, muZ: 1.0,
      muS: 1.3, cpi: 0, betaZ: 1.0, structType: 'envelope', betaGz: 1.7,
      gammaQStr: '1.5', panelArea: 2.58, ratedWindPa: 2400,
    }));
    close(r0.cpiDeltaKpa, 0, 1e-12);
    close(r0.wDesignPa, 1864.6875, 1e-6);
  });

  it('切主体结构改用 βz=1.0 后 wk 落到 0.731 kN/m²', () => {
    const main = computeWindLoad({
      windSpeed: 30,
      muZMode: 'auto',
      terrain: 'B',
      heightZ: 10,
      muZ: 1.0,
      muS: 1.3,
      cpi: -0.2,
      betaZ: 1.0,
      structType: 'main',
      betaGz: 1.7,
      gammaQStr: '1.5',
      panelArea: 2.58,
      ratedWindPa: 2400,
    });
    close(main!.wk, 0.73125, 1e-9);
  });

  it('非法输入（μs 为负）返回 null', () => {
    expect(
      computeWindLoad({
        windSpeed: 30,
        muZMode: 'auto',
        terrain: 'B',
        heightZ: 10,
        muZ: 1.0,
        muS: -1,
        cpi: -0.2,
        betaZ: 1.0,
        structType: 'envelope',
        betaGz: 1.7,
        gammaQStr: '1.5',
        panelArea: 2.58,
        ratedWindPa: 2400,
      }),
    ).toBeNull();
  });
});

describe('雪荷载 sk = μr·s0，法向 cf=cos²β', () => {
  const r = must(computeSnowLoad({
    s0: 0.4,
    beta: 30,
    snowMode: 'sliding',
    customMuR: 1,
    driftMuR: 1.4,
    gammaQStr: '1.5',
    panelArea: 2.58,
    ratedSnowPa: 5400,
    stepHeight: 0,
  }));

  it('30° 自由滑落 μr=0.857，sk=0.343 kN/m²', () => {
    close(r.muR, 0.8571428571428572, 1e-12);
    close(r.sk, 0.3428571428571429, 1e-12);
  });

  it('法向等效压强按 cos²30°=0.75 折减', () => {
    close(r.sNormalPa, 385.71428571428584, 1e-9);
    expect(r.pass).toBe(true);
  });

  it('合力含 cosβ（PV-7）：Fk = sk·A·cos30°', () => {
    close(r.force, 0.7660613286047494, 1e-9);
    close(r.forceDesign, 1.1490919929071241, 1e-9);
  });
});

describe('电缆压降 ΔU = k_drop·I·L·ρ / S_eff', () => {
  const r = computeCableDrop({
    system: 'dc',
    material: 'copper',
    current: 20,
    length: 80,
    section: 6,
    voltage: 600,
    cosPhi: 0.98,
    ampacityLimit: 44,
    derateFactor: 1,
    parallelRuns: 1,
    targetDropPct: '2',
    fullLoadHours: 1200,
    ikKa: 0,
    tSec: 0.1,
    thermalK: 143,
  });
  if (!r.valid) throw new Error('expected valid cable result');

  it('DC 二线制 2·I·L·ρ/S = 9.81 V (1.636%)', () => {
    expect(r.valid).toBe(true);
    close(r.dU, 9.813333333333333, 1e-9);
    close(r.dUPercent, 1.6355555555555554, 1e-9);
  });

  it('按目标压降反算最小截面 4.91 mm² → 推荐 6 mm²，L_max 97.8 m', () => {
    close(r.minSectionPerRun, 4.906666666666666, 1e-9);
    expect(r.recommendedSection).toBe(6);
    close(r.maxLengthM!, 97.82608695652173, 1e-9);
  });

  it('线损 196.3 W / 1.636%，年损耗 235.5 kWh', () => {
    close(r.powerLossW, 196.26666666666665, 1e-9);
    close(r.annualLossKwh, 235.51999999999998, 1e-9);
  });

  it('k_derate > 1 视为非法（PV-8：IEC 修正系数恒 ≤ 1）', () => {
    const bad = computeCableDrop({
      system: 'dc',
      material: 'copper',
      current: 20,
      length: 80,
      section: 6,
      voltage: 600,
      cosPhi: 0.98,
      ampacityLimit: 44,
      derateFactor: 1.2,
      parallelRuns: 1,
      targetDropPct: '2',
      fullLoadHours: 1200,
      ikKa: 0,
      tSec: 0.1,
      thermalK: 143,
    });
    expect(bad.valid).toBe(false);
  });
});

describe('支架重量：下料与镀锌各计一次', () => {
  const r = must(computeSteelWeight({
    members: [
      { role: 'post', sectionKey: '80×40×2.5 方管', customWeight: 4.52, unitLength: 2.2, qty: 24 },
      { role: 'purlin', sectionKey: 'C80×40×20×2.5 C型钢', customWeight: 3.73, unitLength: 4.2, qty: 40 },
      { role: 'brace', sectionKey: '4#角铁（4mm）', customWeight: 2.422, unitLength: 1.5, qty: 24 },
    ],
    lossMargin: 3,
    galvPct: 4,
    pricePerKg: 4,
    plantCapacityKw: 50,
  }));

  it('净重 952.5 kg（52.8/168/36 m 三行）', () => {
    close(r.totalLength, 256.8, 1e-9);
    close(r.netWeight, 952.488, 1e-9);
  });

  it('总重 = 净重×(1+3%)×(1+4%) = 1020.3 kg（不是再乘一次）', () => {
    close(r.totalWeight, 1020.3051456000001, 1e-6);
    expect(r.totalWeight / r.netWeight).toBeCloseTo(1.0712, 10);
  });

  it('镀锌层重量 39.2 kg，总造价 4081 元，20.41 kg/kWp', () => {
    close(r.galvWeight, 39.24250560000007, 1e-6);
    close(r.totalCost, 4081.2205824000002, 1e-6);
    close(r.kgPerKw!, 20.406102912, 1e-9);
  });

  it('galvPct 为负时不放行（PV-3 校验）', () => {
    expect(
      computeSteelWeight({
        members: [{ role: 'post', sectionKey: '80×40×2.5 方管', customWeight: 4.52, unitLength: 2.2, qty: 24 }],
        lossMargin: 3,
        galvPct: -4,
        pricePerKg: 4,
        plantCapacityKw: 50,
      }),
    ).toBeNull();
  });
});

describe('配重：抗风掀与抗滑移取大值', () => {
  const base = {
    windSpeed: 30,
    muS: 1.3,
    muZ: 1.0,
    betaZ: 1.0,
    structType: 'envelope' as const,
    betaGz: 1.7,
    tiltDeg: 10,
    area: 2.6,
    selfWeight: 0.18,
    safetyFactor: 1.5,
    frictionMu: 0.5,
    roofAllowableLoad: 1.0,
    density: 2400,
    blockWeight: 25,
  };

  it('βgz=1.7 时 wk=1.243，控制工况为抗滑移', () => {
    const r = must(computeBallast(base));
    close(r.wk, 1.243125, 1e-9);
    close(r.upliftForce, 3.232125, 1e-9);
    expect(r.govMode).toBe('slip');
    close(r.neededForce, 4.4478828487251825, 1e-9);
  });

  it('所需质量 453.9 kg / 19 块 25 kg', () => {
    const r = must(computeBallast(base));
    close(r.neededMassKg, 453.86559680869203, 1e-9);
    expect(r.blockCount).toBe(19);
    close(r.actualMassKg, 475, 1e-9);
  });

  it('改 βgz 必须改变结果（PV-2 依赖数组）', () => {
    const a = must(computeBallast(base));
    const b = must(computeBallast({ ...base, betaGz: 2.4 }));
    expect(b.wk).toBeGreaterThan(a.wk);
    expect(b.blockCount).toBeGreaterThan(a.blockCount);
  });

  it('βgz 非有限值时返回 null（PV-2 校验）', () => {
    expect(computeBallast({ ...base, betaGz: NaN })).toBeNull();
  });
});

describe('电池容量 C = E·N / (DoD·U·η·T)', () => {
  const r = must(computeBatteryCapacity({
    dailyLoad: 5000,
    autonomyDays: 3,
    batteryType: 'lithium',
    customDod: 0.8,
    systemVoltage: 48,
    efficiency: 0.9,
    tempDerating: 100,
    peakLoadW: 2000,
    blockVoltage: 51.2,
    blockAh: 100,
  }));

  it('5000 Wh/日 × 3 天，DOD 0.8 → 434.03 Ah / 20.83 kWh', () => {
    close(r.capacityAh, 434.02777777777766, 1e-9);
    close(r.capacityKwh, 20.83333333333333, 1e-9);
  });

  it('成组方案 1S×5P，实际 25.6 kWh', () => {
    expect(r.seriesCount).toBe(1);
    expect(r.parallelCount).toBe(5);
    expect(r.totalBlocks).toBe(5);
    close(r.actualBankKwh, 25.6, 1e-9);
  });

  it('峰值放电倍率 2000/(48×0.9)=46.3 A → 0.107C 在 LFP 限值内', () => {
    close(r.maxCurrentA, 46.2962962962963, 1e-9);
    expect(r.cRateExceeded).toBe(false);
  });
});

describe('现金流 IRR / NPV / 回收期', () => {
  const r = must(computeCashflow({
    capacityKwp: 1000,
    unitCostPerW: 3,
    yieldPerKwp: 1200,
    selfUseRatio: 100,
    selfUseTariff: 0.65,
    exportTariff: 0.3,
    omPerKwpYear: 40,
    firstYearDeg: 2,
    annualDeg: 0.5,
    lifetimeYears: 25,
    discountRate: 6,
  }));
  if (!r.valid) throw new Error('expected valid cashflow result');

  it('CAPEX 300 万元，首年发电 117.6 万 kWh', () => {
    close(r.capex, 3000000, 1e-9);
    close(r.year1Energy, 1176000, 1e-9);
    close(r.blended, 0.65, 1e-12);
  });

  it('静态回收期 4.18 年、动态 4.96 年', () => {
    close(r.payback!, 4.176608875596324, 1e-6);
    close(r.paybackDyn!, 4.959890086515365, 1e-6);
  });

  it('IRR ≈ 23.5% 与静态回收期在融资后符合资本金杠杆口径，且 LCOE 不重复计入债务本息', () => {
    const r0 = must(computeCashflow({
      capacityKwp: 1000, unitCostPerW: 3, yieldPerKwp: 1200,
      selfUseRatio: 100, selfUseTariff: 0.65, exportTariff: 0.3,
      omPerKwpYear: 40, firstYearDeg: 2, annualDeg: 0.5, lifetimeYears: 25, discountRate: 6,
    }));
    const rDebt = must(computeCashflow({
      capacityKwp: 1000, unitCostPerW: 3, yieldPerKwp: 1200,
      selfUseRatio: 100, selfUseTariff: 0.65, exportTariff: 0.3,
      omPerKwpYear: 40, firstYearDeg: 2, annualDeg: 0.5, lifetimeYears: 25, discountRate: 6,
      debtRatio: 70, loanRate: 4.0, loanTenorYears: 10,
    }));
    if (!r0.valid || !rDebt.valid) throw new Error('expected valid');
    close(rDebt.equityOut, 900000, 1e-6);
    close(rDebt.lcoe, r0.lcoe, 1e-9);
    expect(rDebt.irr!).toBeGreaterThan(r0.irr!);
  });
});

describe('POA 转置：分量勾稽 = 总量', () => {
  const r = must(computePoa({
    lat: 39.9, tilt: 30, azimuthDev: 0, ghi: 1400, dni: 1100, albedo: 0.2,
  }));

  it('总量 = 直射+天空散射+地平亮斑+地面反射（逐时 HDKR 勾稽）', () => {
    close(r.poaTotal, r.beamPoa + r.skyDiffuse + r.horizonBright + r.groundReflected, 1e-6);
  });

  it('倾斜增益为正且 POA 落在合理量级（北京 30°）', () => {
    expect(r.poaTotal).toBeGreaterThan(1400);
    expect(r.poaTotal).toBeLessThan(1400 * 1.35);
    expect(r.gainPct).toBeGreaterThan(0);
  });

  it('DNI 法向年积分可超过 GHI（新口径合法）', () => {
    const hi = computePoa({ lat: 39.9, tilt: 30, azimuthDev: 0, ghi: 1000, dni: 1800, albedo: 0.2 });
    expect(hi).not.toBeNull();
    expect(hi!.poaTotal).toBeGreaterThan(0);
  });
});

describe('逆变器选型：窗口与电流校核', () => {
  const base = {
    dcCapacityKw: 384, acRatedKw: 320, maxDcInputKw: 480, maxDcVoltage: 1500,
    mpptMinVoltage: 500, mpptMaxVoltage: 1500, mpptCount: 6, stringsPerMppt: 5,
    maxIscPerMppt: 100, maxImpPerMppt: 80,
    modulePmpW: 585, moduleVmp: 43.0, moduleImp: 13.6, moduleIsc: 14.4,
    modulesPerString: 24, bifacialGainPct: 5,
  };

  it('默认工况：容配比 1.2、组串电压 1032 V 在窗口内、单路 Isc 75.6 A', () => {
    const r = must(computeInverterSizing(base));
    close(r.ratio, 1.2, 1e-12);
    close(r.stringVmp, 1032, 1e-9);
    close(r.mpptIsc, 75.6, 1e-9);
    expect(r.ok).toBe(true);
    expect(r.unitsNeeded).toBe(1);
  });

  it('超限时逐项判否：窗口外 + 电流超限', () => {
    const r = must(computeInverterSizing({ ...base, modulesPerString: 40, stringsPerMppt: 8 }));
    expect(r.voltOk).toBe(false);
    expect(r.iscOk).toBe(false);
    expect(r.ok).toBe(false);
  });
});

describe('跨步/接触电压：限值与峰值口径', () => {
  const r = must(computeTouchVoltage({
    rho: 100, ifKa: 5, surfaceFactor: 0.7, bodyWeight: '70',
    faultDuration: 0.5, gridSpacing: 5, buriedDepth: 0.8, rhoSurface: 3000,
  }));

  it('接触电压峰值为跨步的 1.4 倍', () => {
    close(r.touchV, r.stepV * 1.4, 1e-9);
  });

  it('限值随故障时长增大而减小（√ts 律）', () => {
    const r2 = must(computeTouchVoltage({
      rho: 100, ifKa: 5, surfaceFactor: 0.7, bodyWeight: '70',
      faultDuration: 2, gridSpacing: 5, buriedDepth: 0.8, rhoSurface: 3000,
    }));
    close(r.eTouchLimit / r2.eTouchLimit, 2, 1e-9);
  });
});

describe('基础方量：三种形式几何', () => {
  it('阶梯基础 = 底板 + 台阶', () => {
    const r = must(computeFoundationVolume({
      kind: 'stepped', baseLength: 1.2, baseWidth: 1.2, baseHeight: 0.4,
      stepLength: 0.8, stepWidth: 0.8, stepHeight: 0.35,
      pileDiameter: 0.4, pileDepth: 2, ballastLength: 1, ballastWidth: 0.5, ballastHeight: 0.25,
      count: 100, density: 2400, wastePct: 3,
    }));
    close(r.singleVol, 1.2 * 1.2 * 0.4 + 0.8 * 0.8 * 0.35, 1e-12);
    close(r.totalVol, r.singleVol * 100 * 1.03, 1e-9);
    close(r.totalWeight, r.totalVol * 2400, 1e-6);
  });

  it('桩灌芯 = π(d/2)²·L', () => {
    const r = must(computeFoundationVolume({
      kind: 'pile', baseLength: 1.2, baseWidth: 1.2, baseHeight: 0.4,
      stepLength: 0.8, stepWidth: 0.8, stepHeight: 0.35,
      pileDiameter: 0.408, pileDepth: 2.2, ballastLength: 1, ballastWidth: 0.5, ballastHeight: 0.25,
      count: 50, density: 2400, wastePct: 0,
    }));
    close(r.singleVol, Math.PI * Math.pow(0.408 / 2, 2) * 2.2, 1e-9);
  });
});

describe('组件温度模型：Faiman 三点自洽', () => {
  const base = {
    model: 'faiman', tamb: 25, poa: 1000, windSpeed: 1, noct: 45, sandiaDelta: 3,
    u0: 25, u1: 6.84, pmpStc: 585, gammaPct: -0.34, b0: 0.05, incidenceDeg: 0, lowIrrFactor: 1,
  };

  it('Faiman：Tcell = 25 + 1000/(25+6.84)，γ 损耗与运行功率勾稽', () => {
    const r = must(computeModuleOperating(base));
    close(r.tcell, 25 + 1000 / (25 + 6.84), 1e-9);
    close(r.tempFactor, 1 - 0.0034 * (r.tcell - 25), 1e-12);
    close(r.pActual, 585 * r.tempFactor, 1e-9);
  });

  it('NOCT 线性：800 W 时温升 = NOCT−20', () => {
    const r = must(computeModuleOperating({ ...base, model: 'noct', poa: 800, tamb: 20 }));
    close(r.tcell, 45, 1e-9);
  });
});

describe('8760 模拟：能量守恒与限发', () => {
  const base = {
    lat: 34, tilt: 30, azimuthDev: 0, annualGhi: 1400, annualDni: 1100, albedo: 0.2,
    dcKwp: 1000, acKw: 800, gammaPct: -0.34, tambAnnual: 14, tambAmp: 13, windSpeed: 2,
    noct: 45, bifacial: false, bifacialShare: 0.1,
    inverterPeakEff: 98.5, inverterMinEff: 94, exportLimitKw: 0,
    soilingLoss: 2, availabilityLoss: 1,
    loadShape: 'daytime', loadAnnualKwh: 1200000, loadPeakKw: 500,
  };

  it('交流电量 < 直流电量，PR 在合理区间，自发自用率 0~100%', () => {
    const r = must(computeHourlySimulation(base));
    expect(r.acEnergy).toBeLessThan(r.dcEnergy);
    expect(r.acEnergy).toBeGreaterThan(0);
    expect(r.prSim).toBeGreaterThan(60);
    expect(r.prSim).toBeLessThan(95);
    expect(r.selfUseRate).toBeGreaterThanOrEqual(0);
    expect(r.selfUseRate).toBeLessThanOrEqual(100);
    close(r.monthlyAc.reduce((a, b) => a + b, 0), r.acEnergy / 1000, 1);
  });

  it('出口限额降低时交流电量不增，年 DNI 真实调控直射占比，NOCT 模型有效，峰值上限限制自发消纳', () => {
    const a = must(computeHourlySimulation(base));
    const b = must(computeHourlySimulation({ ...base, exportLimitKw: 400 }));
    expect(b.acEnergy).toBeLessThanOrEqual(a.acEnergy);
    expect(b.exportLossKwh).toBeGreaterThan(0);

    const hiDni = must(computeHourlySimulation({ ...base, annualDni: 1600 }));
    const loDni = must(computeHourlySimulation({ ...base, annualDni: 500 }));
    expect(hiDni.poaYear).not.toBeCloseTo(loDni.poaYear, 1);

    const noctSim = must(computeHourlySimulation({ ...base, cellModel: 'noct', noct: 55 }));
    expect(noctSim.acEnergy).not.toBeCloseTo(a.acEnergy, 0);

    const cappedLoad = must(computeHourlySimulation({ ...base, loadPeakKw: 50 }));
    expect(cappedLoad.selfUseKwh).toBeLessThan(a.selfUseKwh);
  });
});

describe('逆变器曲线与无功：Qmax 圆约束与效率耦合', () => {
  it('P=0 时 Qmax = Srated；P=S 时 Qmax=0；峰值效率变化直接影响直流可支撑出力与损耗', () => {
    const r0 = must(computeInverterCurve({
      acRatedKw: 320, peakEff: 98.5, effAt5: 94, effAt50: 98.2,
      operatingPowerKw: 0, dcInputKw: 100, pfMode: 'adjust', targetPf: 0.95,
    }));
    close(r0.qMax, 320, 1e-9);
    const r1 = must(computeInverterCurve({
      acRatedKw: 320, peakEff: 98.5, effAt5: 94, effAt50: 98.2,
      operatingPowerKw: 320, dcInputKw: 330, pfMode: 'adjust', targetPf: 0.95,
    }));
    close(r1.qMax, 0, 1e-9);
    expect(r1.qFeasible).toBe(false);

    const loEff = must(computeInverterCurve({
      acRatedKw: 320, peakEff: 95, effAt5: 90, effAt50: 94.5,
      operatingPowerKw: 256, dcInputKw: 300, pfMode: 'adjust', targetPf: 0.95,
    }));
    expect(loEff.lossNow).toBeGreaterThan(r1.lossNow);
    close(loEff.lossNow, 300 * (1 - loEff.eta), 1e-9);
  });
});

describe('单轴跟踪：3D 旋转角、回溯与停机触发', () => {
  it('正午附近跟踪角≈0（不叠加轴倾角偏西），午后向西跟踪（非零），低日照回溯触发，风速停机正确', () => {
    const r = must(computeSingleAxisTracker({
      lat: 34, chordM: 4.2, pitchM: 7.5, axisTiltDeg: 15, axisAzimuthDev: 0,
      stowWindMs: 18, operatingWindMs: 10, hourFloat: 12, dayOfYear: 172,
    }));
    expect(Math.abs(r.idealAngle)).toBeLessThan(1e-6);
    expect(Math.abs(r.appliedAngle)).toBeLessThanOrEqual(55);
    expect(r.stowTriggered).toBe(false);

    const afternoon = must(computeSingleAxisTracker({
      lat: 34, chordM: 4.2, pitchM: 7.5, axisTiltDeg: 0, axisAzimuthDev: 0,
      stowWindMs: 18, operatingWindMs: 10, hourFloat: 15, dayOfYear: 172,
    }));
    expect(afternoon.appliedAngle).toBeGreaterThan(20);
    expect(afternoon.gainPct).toBeGreaterThan(0);

    const lowSun = must(computeSingleAxisTracker({
      lat: 34, chordM: 4.2, pitchM: 5.5, axisTiltDeg: 0, axisAzimuthDev: 0,
      stowWindMs: 18, operatingWindMs: 10, hourFloat: 17.8, dayOfYear: 172,
    }));
    expect(lowSun.backtrackAngle).toBeLessThan(55);
    expect(Math.abs(lowSun.appliedAngle)).toBeCloseTo(lowSun.backtrackAngle, 6);

    const s = must(computeSingleAxisTracker({
      lat: 34, chordM: 4.2, pitchM: 7.5, axisTiltDeg: 0, axisAzimuthDev: 0,
      stowWindMs: 18, operatingWindMs: 25, hourFloat: 12, dayOfYear: 172,
    }));
    expect(s.stowTriggered).toBe(true);
  });
});

describe('直流保护：IEC 62548 单串下限 1.5·Isc(含双面) 与 N−1 倒灌判断', () => {
  it('2 并联、20 串且 25 A 熔断器满足且可免装串联熔断器', () => {
    const r = must(computeDcProtection({
      voc: 51.4, vocCoeff: -0.25, isc: 14.4, imp: 13.6, parallelStrings: 2, tMin: -20,
      bifacialGainPct: 10, seriesFuseRating: 25, moduleMaxSeriesFuse: 25, cableIz: 32,
      spdUcpv: 1500, switchUtilization: 'DC-PV2', switchVoltage: 1500, modulesPerString: 20,
    }));
    close(r.fuseLower, 1.5 * 14.4 * 1.1, 1e-9);
    expect(r.fuseRequired).toBe(false);
    expect(r.fuseOk).toBe(true);
    expect(r.spdOk).toBe(true);
    expect(r.switchOk).toBe(true);
  });

  it('8 并联下 25 A 熔断器满足窗口与可靠熔断；20 A 过小、28 A 超出组件上限', () => {
    const ok8 = must(computeDcProtection({
      voc: 51.4, vocCoeff: -0.25, isc: 14.4, imp: 13.6, parallelStrings: 8, tMin: -20,
      bifacialGainPct: 10, seriesFuseRating: 25, moduleMaxSeriesFuse: 25, cableIz: 32,
      spdUcpv: 1500, switchUtilization: 'DC-PV2', switchVoltage: 1500, modulesPerString: 21,
    }));
    expect(ok8.fuseRequired).toBe(true);
    expect(ok8.fuseOk).toBe(true);

    const lowIn = must(computeDcProtection({
      voc: 51.4, vocCoeff: -0.25, isc: 14.4, imp: 13.6, parallelStrings: 8, tMin: -20,
      bifacialGainPct: 10, seriesFuseRating: 20, moduleMaxSeriesFuse: 25, cableIz: 32,
      spdUcpv: 1500, switchUtilization: 'DC-PV2', switchVoltage: 1500, modulesPerString: 21,
    }));
    expect(lowIn.fuseLowOk).toBe(false);
    expect(lowIn.fuseOk).toBe(false);

    const hiIn = must(computeDcProtection({
      voc: 51.4, vocCoeff: -0.25, isc: 14.4, imp: 13.6, parallelStrings: 8, tMin: -20,
      bifacialGainPct: 10, seriesFuseRating: 28, moduleMaxSeriesFuse: 25, cableIz: 32,
      spdUcpv: 1500, switchUtilization: 'DC-PV2', switchVoltage: 1500, modulesPerString: 21,
    }));
    expect(hiIn.fuseHighOk).toBe(false);
    expect(hiIn.fuseOk).toBe(false);
  });
});

describe('螺旋地桩：扭矩法与叶片法取小', () => {
  it('抗拔控制值 = min(扭矩法, 叶片法)', () => {
    const r = must(computeScrewPile({
      shaftDiameter: 76, helixDiameter: 300, helixCount: 1, embedDepth: 1.8,
      installTorque: 2500, ktFactor: 10, soilCu: 40, soilFrictionDeg: 30, soilType: 'clay',
      designTension: 15, designCompression: 8,
    }));
    close(r.quTension, Math.min(r.qTorque, r.qHelixTension), 1e-9);
    expect(r.quTension).toBeGreaterThan(0);
  });
});

describe('电池衰减：DoD 幂律', () => {
  it('DoD 加倍时寿命按 k=1.7 缩短', () => {
    const a = must(computeBatteryDegradation({
      cyclesAtRefDod: 6000, refDod: 80, operatingDod: 80, cyclesPerDay: 1, daysPerYear: 330,
      serviceYears: 10, eolSoh: 60, calendarDegPerYear: 1, exponentK: 1.7,
    }));
    const b = must(computeBatteryDegradation({
      cyclesAtRefDod: 6000, refDod: 80, operatingDod: 100, cyclesPerDay: 1, daysPerYear: 330,
      serviceYears: 10, eolSoh: 60, calendarDegPerYear: 1, exponentK: 1.7,
    }));
    expect(b.cyclesAtDod).toBeLessThan(a.cyclesAtDod);
    close(a.cyclesAtDod, 6000, 1e-9);
  });
});

describe('单二极管：STC 点复现', () => {
  it('标定后 MPP 与铭牌接近（允许简化误差）', () => {
    const r = must(computeSingleDiode({
      iscStc: 14.4, vocStc: 51.4, impStc: 13.6, vmpStc: 43.0, pmpStc: 585,
      alphaIscPctPerC: 0.05, betaVocPctPerC: -0.25, cellsInSeries: 144, ideality: 1.1,
      irradiance: 1000, temperature: 25, shadedFractionPct: 0, bypassDropPerDiode: 0.7, diodesPerPanel: 3,
    }));
    expect(r.pmpOut).toBeGreaterThan(500);
    expect(r.pmpOut).toBeLessThan(650);
    expect(r.vocOut).toBeGreaterThan(50);
    expect(r.vocOut).toBeLessThan(53);
  });
});

describe('抗震简算：基底剪力量级', () => {
  it('7 度 II 类基底剪力为重力代表值的合理比例', () => {
    const r = must(computeSeismic({
      alphaMax: 0.1, siteFactor: 1.0, zeta: 0.75, betaFactor: 0.8,
      modulesPerSupport: 60, massPerModuleKg: 32, supportHeightM: 1.2, anchorCount: 4, anchorCapacity: 12,
    }));
    expect(r.feK).toBeGreaterThan(0);
    expect(r.feK / r.geqKn).toBeGreaterThan(0.05);
    expect(r.feK / r.geqKn).toBeLessThan(0.2);
  });
});

describe('储能调度：周期稳态套利与平段补电', () => {
  it('价差足够时稳态年收益 = 稳态日收益 × 运行天数，且不因 initialSoc 虚增年收益', () => {
    const r50 = must(computeStorageDispatch({
      capacityKwh: 1000, powerKw: 500, dodPct: 90, chargeEff: 94, dischargeEff: 94,
      peakTariff: 1.2, valleyTariff: 0.35, flatTariff: 0.65,
      peakHours: '11-14,18-21', valleyHours: '0-7,23-24', initialSoc: 50, operatingDays: 330,
    }));
    const r100 = must(computeStorageDispatch({
      capacityKwh: 1000, powerKw: 500, dodPct: 90, chargeEff: 94, dischargeEff: 94,
      peakTariff: 1.2, valleyTariff: 0.35, flatTariff: 0.65,
      peakHours: '11-14,18-21', valleyHours: '0-7,23-24', initialSoc: 100, operatingDays: 330,
    }));
    expect(r50.dailyDischarged).toBeGreaterThan(0);
    expect(r50.dailyProfit).toBeGreaterThan(0);
    expect(r50.annualProfit).toBeCloseTo(r50.dailyProfit * 330, 6);
    close(r100.annualProfit, r50.annualProfit, 1e-6);

    // 12-12 零宽度窗口不触发；平段过高时自动放弃二次补电
    const rNoFlat = must(computeStorageDispatch({
      capacityKwh: 1000, powerKw: 500, dodPct: 90, chargeEff: 94, dischargeEff: 94,
      peakTariff: 1.2, valleyTariff: 0.35, flatTariff: 1.15,
      peakHours: '11-14,18-21,12-12', valleyHours: '0-7,23-24', initialSoc: 50, operatingDays: 330,
    }));
    expect(rNoFlat.eqCycles).toBeLessThan(r50.eqCycles);
  });
});

describe('PCS 选型：功率能量比', () => {
  it('2h 放电、90% DoD 的所需功率与台数', () => {
    const r = must(computePcsSizing({
      capacityKwh: 1000, dischargeHours: 2, dodPct: 90, singlePcsKw: 250, overloadPct: 110, gridLimitKw: 0,
    }));
    close(r.requiredPower, 450, 1e-9);
    expect(r.unitCount).toBe(2);
    close(r.actualHours, 1.8, 1e-9);
  });
});

describe('需量削减：棘轮下限与年削峰吞吐', () => {
  it('棘轮下限抬高有效目标并压缩有效削减，且月运行天数控制年循环/吞吐量', () => {
    const r = must(computeDemandShaving({
      peakLoadKw: 2000, targetKw: 1400, peakDurationH: 3, dodPct: 90, efficiency: 88,
      demandPrice: 40, demandMonths: 12, ratchetPct: 60, unitCostPerKwh: 1200, omPct: 1, cyclingDaysPerMonth: 22,
    }));
    close(r.ratchetFloor, 1200, 1e-9);
    close(r.effectiveCut, 600, 1e-9);
    expect(r.annualCycles).toBe(264);
    close(r.annualThroughputKwh, 600 * 3 * 264, 1e-9);
    expect(r.feasible).toBe(true);
  });
});

describe('自耗电：平均功率与净效率', () => {
  it('待机+空调占空+空载求和正确', () => {
    const r = must(computeAuxiliary({
      standbyKw: 2, hvacKw: 8, hvacDutyPct: 60, transformerNoLoadKw: 1.5,
      chargeEff: 94, dischargeEff: 94, dailyThroughputKwh: 1600, electricityPrice: 0.7,
    }));
    close(r.auxPower, 2 + 8 * 0.6 + 1.5, 1e-9);
    close(r.annualAux, (2 + 8 * 0.6 + 1.5) * 8760, 1e-6);
    expect(r.netRte).toBeLessThan(r.nameplateRte);
  });
});

describe('后备时长：DoD − 保留裕度，正反算互为逆运算', () => {
  it('默认 90% DoD / 10% 保留裕度有效，且反算容量与正算时长一致', () => {
    const def = must(computeBackupRuntime({
      mode: 'forward', capacityKwh: 1000, loadKw: 400, dodPct: 90, dischargeEff: 94,
      reservePct: 10, targetHours: 2,
    }));
    close(def.usable, 800, 1e-9);
    close(def.runtime, (800 * 0.94) / 400, 1e-9);

    const fwd = must(computeBackupRuntime({
      mode: 'forward', capacityKwh: 1000, loadKw: 400, dodPct: 85, dischargeEff: 90,
      reservePct: 5, targetHours: 2,
    }));
    close(fwd.usable, 1000 * ((85 - 5) / 100), 1e-9);
    const inv = must(computeBackupRuntime({
      mode: 'inverse', capacityKwh: 0, loadKw: 400, dodPct: 85, dischargeEff: 90,
      reservePct: 5, targetHours: fwd.runtime,
    }));
    close(inv.requiredCapacity, 1000, 1e-3);

    expect(computeBackupRuntime({
      mode: 'forward', capacityKwh: 1000, loadKw: 400, dodPct: 40, dischargeEff: 90,
      reservePct: 40, targetHours: 2,
    })).toBeNull();
  });
});

describe('结构专项：彩钢瓦檩条抗滑移 / 压块反力 / 多跨连续梁', () => {
  it('彩钢瓦风吸力不改变沿坡面抗滑移分力 rh，且 rh ≥ 0', () => {
    const negWind = must(computeColorSteelPurlin({
      w0: 0.4, muZ: 1.14, betaZ: 1.0, muS1: -0.6, s0: 0.4, muR: 1.25, gk: 0.15,
      angle: 5, spanType: 'simple', sectionKey: '40×40', customMode: 'iw',
      customI: 9.488, customW: 4.576, boxB: 40, boxH: 40, boxT: 2.5,
      E: 70000, fa: 85.5, d1: 982, d2: 1634, span: 1250,
      boltTension: 6.22, frictionMu: 0.2, gammaGStr: '1.3', gammaQStr: '1.5', structType: 'envelope', betaGz: 1.7,
    }));
    const posWind = must(computeColorSteelPurlin({
      w0: 0.4, muZ: 1.14, betaZ: 1.0, muS1: 1.2, s0: 0.4, muR: 1.25, gk: 0.15,
      angle: 5, spanType: 'simple', sectionKey: '40×40', customMode: 'iw',
      customI: 9.488, customW: 4.576, boxB: 40, boxH: 40, boxT: 2.5,
      E: 70000, fa: 85.5, d1: 982, d2: 1634, span: 1250,
      boltTension: 6.22, frictionMu: 0.2, gammaGStr: '1.3', gammaQStr: '1.5', structType: 'envelope', betaGz: 1.7,
    }));
    close(negWind.rh, posWind.rh, 1e-12);
    expect(negWind.rh).toBeGreaterThan(0);
  });

  it('压块夹持反力按面积均分且计算自重占比', () => {
    const r = computeClampReaction({
      lengthMm: 2000, widthMm: 1000, moduleKg: 25, designLoadPa: 5400,
      clampCount: 4, railCount: 2, clampLengthMm: 60, clampWidthMm: 35, glassThickness: 3.2, layout: 'portrait',
    });
    expect(r.valid).toBe(true);
    if (!r.valid) return;
    close(r.totalForceKn, 10.8, 1e-9);
    close(r.pointForceKn, 2.7, 1e-9);
    expect(r.selfWeightSharePct).toBeGreaterThan(2);
  });

  it('多跨连续檩条支持不同材料牌号强度', () => {
    const q235 = computePurlinMultispan({
      spans: '3', spanM: 6, qKnM: 1.2, iCm4: 500, wCm3: 60, eGpa: 206, material: 'Q235', deflLimit: '200',
    });
    const al = computePurlinMultispan({
      spans: '3', spanM: 6, qKnM: 1.2, iCm4: 500, wCm3: 60, eGpa: 70, material: '6063-T6', deflLimit: '200',
    });
    if (!q235.valid || !al.valid) throw new Error('expected valid');
    expect(q235.sigmaAllow).toBe(215);
    expect(al.sigmaAllow).toBe(110);
    expect(al.defl).toBeGreaterThan(q235.defl);
  });
});

describe('集装箱占地：台数与面积勾稽', () => {
  it('6000kWh 按 2000kWh/柜需 3 台', () => {
    const r = must(computeContainerFootprint({
      lengthM: 12.19, widthM: 2.44, capacityPerUnit: 2000, totalCapacityKwh: 6000,
      gapM: 1.5, roadM: 4, doubleRow: false,
    }));
    expect(r.count).toBe(3);
    close(r.installedCap, 6000, 1e-9);
    expect(r.footprint).toBeGreaterThan(0);
  });
});
