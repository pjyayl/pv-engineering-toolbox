export interface FormulaSpec {
  equations: string[];
  variables: {
    zh: string[];
    en: string[];
  };
  standards: string[];
  assumptions: {
    zh: string;
    en: string;
  };
}

export const formulaSpecs: Record<string, FormulaSpec> = {
  'row-spacing': {
    equations: [
      'H = L · sin(β),   ω_max = arccos(−tanφ · tanδ)',
      'sin(h) = sin(φ)·sin(δ) + cos(φ)·cos(δ)·cos(ω)',
      'cos(A) = (sin(h)·sin(φ) − sin(δ)) / (cos(h)·cos(φ))',
      'D = H · max(0, cos(−A − γ), cos(A − γ)) / tan(h)',
      'pitch = L · cos(β) + D,   GCR = (L / pitch) × 100%',
    ],
    variables: {
      zh: [
        'L：组件斜面长度 (m)，β：安装倾角 (°)，γ：阵列方位角偏南/北偏角 (°)',
        'φ：项目纬度 (°，南半球取负值)，δ：冬至太阳赤纬 (±23.45°)，ω_max：日出日落极限时角',
        'ω：太阳时角 (°)，h：太阳高度角 (°)，A：太阳方位角',
        'D：上午/下午包络控制净间距 (m)，pitch：中心距 (m)，GCR：地面覆盖比 (%)',
      ],
      en: [
        'L: module slope length (m), β: tilt angle (°), γ: array azimuth deviation (°)',
        'φ: site latitude (°; negative in Southern Hemisphere), δ: solstice declination (±23.45°), ω_max: sunrise/sunset hour angle',
        'ω: hour angle (°), h: solar altitude (°), A: solar azimuth from equator',
        'D: governing clear spacing across ±ω (m), pitch: center-to-center pitch (m), GCR: ground coverage ratio (%)',
      ],
    },
    standards: ['GB 50797-2012 §6.3', 'NB/T 10115'],
    assumptions: {
      zh: '按平地前后排同高程、当地冬至真太阳时 ±ω 窗口校核上午与下午最不利方位角投影；非正南布置自动取 ±A 包络。',
      en: 'Checks governing morning (-ω) and afternoon (+ω) azimuth projections on local winter solstice over level terrain.',
    },
  },
  'ballast-weight': {
    equations: [
      'w0 = 0.5 · 1.25 · v² / 1000,   wk = μz · μs · βz · w0',
      'Fu = wk · A · cos(β) / 9.81 · 1000,   Fh = wk · A · sin(β) / 9.81 · 1000',
      'm_uplift = max(0, K · Fu − G_self),   m_slip = max(0, K · Fh / μ_f − G_self)',
      'm_req = max(m_uplift, m_slip),   q_total = G_self_kPa + m_installed · 9.81 / (1000 · A) ≤ q_allow',
    ],
    variables: {
      zh: [
        'v：基本风速 (m/s)，w0 / wk：基本风压与标准风压 (kN/m²)',
        'β：组件倾角 (°)，μ_f：压块/支座与屋面摩擦系数，A：单组件受风面积 (m²)',
        'Fu / Fh：垂直倾覆分力与水平推力 (kg)，K：安全系数，q_allow：屋面允许荷载 (kN/m²)',
      ],
      en: [
        'v: basic wind speed (m/s), w0 / wk: basic & characteristic wind pressure (kN/m²)',
        'β: tilt (°), μ_f: roof friction coefficient, A: windward area (m²)',
        'Fu / Fh: uplift & horizontal thrust (kg), K: safety factor, q_allow: allowable roof load (kN/m²)',
      ],
    },
    standards: ['GB 50009-2012', 'GB 55001-2021', 'ASCE 7'],
    assumptions: {
      zh: '同时校核抗风掀翻与水平抗滑移两项稳定工况取大值，并复核实际布块后屋面总等效面荷载是否满足结构限值。',
      en: 'Takes the governing mass of wind uplift vs sliding friction equilibrium and verifies total roof distributed bearing load.',
    },
  },
  'string-sizing': {
    equations: [
      'Voc(Tmin) = Voc · [1 + β_Voc · (Tmin − 25) / 100]',
      'Vmp(Tmax) = Vmp · [1 + β_Vmp · (Tmax − 25) / 100]',
      'Nmax = floor(V_inv_max / Voc(Tmin)),   Nmin = ceil(V_mppt_min / Vmp(Tmax))',
      'DC/AC = (N_mppt · N_str · P_str) / P_ac,   Isc,mppt = N_str · Isc ≤ Isc,max',
    ],
    variables: {
      zh: [
        'Voc / Vmp / Isc：STC 开路电压 / 工作电压 (V) / 短路电流 (A)',
        'β_Voc / β_Vmp：电压温度系数 (%/°C)，Tmin / Tmax：极端低温 / 组件工作高温 (°C)',
        'N_mppt / N_str：逆变器 MPPT 路数与每路并联串数，Isc,max：单路 MPPT 最大短路电流 (A)',
        'P_str / P_ac：单串功率 (kWp) 与逆变器交流额定功率 (kWac)',
      ],
      en: [
        'Voc / Vmp / Isc: STC open-circuit / MPP voltage (V) / short-circuit current (A)',
        'β_Voc / β_Vmp: voltage temp coeffs (%/°C), Tmin / Tmax: min ambient / max cell temp (°C)',
        'N_mppt / N_str: MPPT tracker count & strings per MPPT, Isc,max: max MPPT short-circuit current (A)',
        'P_str / P_ac: string power (kWp) & inverter AC rating (kWac)',
      ],
    },
    standards: ['GB 50797-2012 §6.4', 'IEC 62548'],
    assumptions: {
      zh: '同步校核低温开路耐压、高温 MPPT 下限、逆变器容配比及单路 MPPT 短路电流上限；双面组件 Isc 需计入背面增益余量。',
      en: 'Checks cold Voc, hot MPPT lower bound, DC/AC ratio, and MPPT Isc limit; allow rear-side Isc margin for bifacial modules.',
    },
  },
  'optimal-tilt': {
    equations: [
      'β_annual ≈ β_base(|φ|),   β_az = β_opt · cos(γ)',
      'β_winter ≈ β_base(|φ|) + 15°,   β_summer ≈ max(0, β_base(|φ|) − 15°)   （β_base 按纬度分段经验式）',
      'h_noon = 90° − |φ| + δ   （冬至 δ = −23.45°；夏季取 90° − |φ − 23.45°|，低纬度不会超过 90°）',
    ],
    variables: {
      zh: [
        'φ：场址地理纬度 (°)，γ：方位角偏南/北偏角 (°)',
        'β_annual / β_az：年发电推荐倾角与方位角修正倾角 (°)',
        'β_act：候选实际安装倾角 (°)，RelCapture：正午相对法向捕获效率 (%)',
      ],
      en: [
        'φ: site latitude (°), γ: array azimuth deviation (°)',
        'β_annual / β_az: annual optimal tilt & azimuth-adjusted tilt (°)',
        'β_act: candidate roof/actual tilt (°), RelCapture: relative noon incidence capture (%)',
      ],
    },
    standards: ['GB 50797-2012', 'PVsyst Meteo'],
    assumptions: {
      zh: '提供常见屋面候选倾角（5°–β_opt）多档对比；倾角 <10° 需注意雨水自清洁与积灰，大方位偏角宜适当放平倾角。',
      en: 'Compares candidate roof tilts (5°–β_opt); tilts <10° need self-cleaning drainage checks and large azimuth offsets favor flatter tilts.',
    },
  },
  'shading-length': {
    equations: [
      'sin(h) = sin(φ)·sin(δ) + cos(φ)·cos(δ)·cos(ω)',
      'cos(A) = (sin(h)·sin(φ) − sin(δ)) / (cos(h)·cos(φ))',
      'D_horiz = ΔH / [tan(h) / cos(A) + tan(α_g)]',
      'D_slope = D_horiz / cos(α_g),   D_ew = D_horiz · tan(A)',
    ],
    variables: {
      zh: [
        'ΔH：遮挡物相对组件下沿的高差 (m)，α_g：顺阴影方向坡度角 (°，上坡为正、下坡为负)',
        'h / A：太阳高度角 (°) 与太阳方位角',
        'D_horiz / D_slope：水平南北投影避让距与沿斜坡表面实际距离 (m)',
      ],
      en: [
        'ΔH: obstruction height above array bottom edge (m), α_g: ground slope (°; + uphill, - downhill)',
        'h / A: solar altitude (°) & solar azimuth',
        'D_horiz / D_slope: horizontal N–S clearance & along-slope clearance distance (m)',
      ],
    },
    standards: ['GB 50797-2012 §6.3'],
    assumptions: {
      zh: '支持坡地投影修正：下坡地形会显著拉长阴影，当光线倾角不大于下坡坡角时将产生理论无限长阴影。',
      en: 'Accounts for ground slope in shadow direction; downhill slopes lengthen shadows and steep negative slopes can cause infinite shading.',
    },
  },
  'wind-load': {
    equations: [
      'w0 = 0.5 · 1.25 · v² / 1000   (kN/m²)',
      'μz(A/B/C/D, z) = c_rough · (max(z, z_min) / 10)^(2α)   (GB 50009 幂律)',
      'wk = βz · μs · μz · w0,   wd = γQ · wk',
      'Fk = wk · A,   Fd = wd · A   (kN)',
    ],
    variables: {
      zh: [
        'v：基本风速 (m/s)，w0：基本风压 (kN/m²)，z：组件离地高度 (m)',
        'A/B/C/D：GB 50009 地面粗糙度类别（α = 0.12 / 0.15 / 0.22 / 0.30）',
        'μz / μs / βz / γQ：高度系数、体型系数（正压/负吸）、风振系数与荷载分项系数',
      ],
      en: [
        'v: basic wind speed (m/s), w0: basic wind pressure (kN/m²), z: height above ground (m)',
        'A/B/C/D: GB 50009 terrain categories (α = 0.12 / 0.15 / 0.22 / 0.30)',
        'μz / μs / βz / γQ: height factor, shape coeff (pressure/uplift), gust factor, partial load factor',
      ],
    },
    standards: ['GB 50009-2012 §8', 'GB 55001-2021 §4.2', 'IEC 61215'],
    assumptions: {
      zh: '支持按 GB 50009 地面粗糙度与高度自动计算 μz 或手动输入，支持风吸力与正风压双工况校核。',
      en: 'Supports automatic GB 50009 terrain-height μz calculation or manual override across wind uplift and downward pressure cases.',
    },
  },
  'snow-load': {
    equations: [
      'μr(sliding) = 1.0 (β≤25°),  (60°−β)/35° (25°<β<60°),  0 (β≥60°)',
      'μr(blocked) = 1.0,   μr(drift) = 1.25',
      'sk = μr · s0,   sd = γQ · sk,   h_snow ≈ (sk · 1000 / (150 · 9.81)) × 100 cm',
    ],
    variables: {
      zh: [
        's0：基本雪压 (kN/m²)，β：组件倾角 (°)，μr：积雪分布系数（滑落/阻挡/漂积/自定义）',
        'γQ：荷载分项系数 (1.5 / 1.4)，sk / sd：标准值与设计值 (kN/m²)',
        'h_snow：按 150 kg/m³ 换算的等效积雪厚度 (cm)',
      ],
      en: [
        's0: ground snow load (kN/m²), β: tilt (°), μr: snow factor (sliding / blocked / drift / custom)',
        'γQ: partial load factor (1.5 / 1.4), sk / sd: characteristic & design snow load (kN/m²)',
        'h_snow: equivalent snow depth (cm at 150 kg/m³)',
      ],
    },
    standards: ['GB 50009-2012 §7', 'GB 55001-2021 §4.2', 'IEC 61215'],
    assumptions: {
      zh: '女儿墙挡雪或高低跨屋面雪漂堆积工况不能简单按斜屋面滑落折减，应选用阻挡或漂积系数。',
      en: 'Parapet-blocked or valley-drift roofs must not take steep-slope sliding credit; use blocked (1.0) or drift (1.25) modes.',
    },
  },
  'micro-pile': {
    equations: [
      'Ra = Quk / K = [u·Σ(qsik·li) + qpk·Ap] / K,   Ta = Tuk / K',
      'ρg = n_bar · d_bar² / d_mm²   (按配筋自动或手动输入)',
      'α = (m · b0 / (0.85 · Ec · I0))^(1/5),   αh = α · h',
      'L_req = max(L_req,comp, L_req,pull),   Rha = min(Rha_disp, Rha_crack)',
    ],
    variables: {
      zh: [
        'd / l / K：桩径 (m)、有效桩长 (m) 与竖向承载力安全系数（默认 2.0）',
        'n_bar / d_bar / ρg：纵筋根数、直径 (mm) 与截面配筋率',
        'Ra / Ta / Rha：单桩竖向抗压、抗拔与水平承载力特征值 (kN)',
        'L_req：反算满足受压与抗拔所需的最小有效桩长 (m)',
      ],
      en: [
        'd / l / K: pile diameter (m), effective length (m), and vertical safety factor (default 2.0)',
        'n_bar / d_bar / ρg: rebar count, bar diameter (mm), and reinforcement ratio',
        'Ra / Ta / Rha: characteristic compressive, uplift, and horizontal capacities (kN)',
        'L_req: minimum required effective pile length for compression & uplift (m)',
      ],
    },
    standards: ['JGJ 94-2008 §5.3 / §5.7', 'GB 50007-2011'],
    assumptions: {
      zh: '按 JGJ 94 弹性地基梁 m 法计算水平承载力；当 αh < 2.5 时桩偏刚性，建议按刚性短桩法复核。',
      en: 'Uses JGJ 94 elastic m-method for lateral capacity; if αh < 2.5, short rigid-pile behavior governs.',
    },
  },
  'color-steel-purlin': {
    equations: [
      'I_box = [b·h³ − (b−2t)·(h−2t)³] / 12,   W_box = 2·I_box / h',
      'Mmax = k_M · q_basic · L² / 8,   fmax = k_f · 5 · |q_std| · L⁴ / (384 · E · I)   (q = s · D2)',
      'σmax = Mmax / W ≤ fa,   fmax ≤ L / 400,   L_max = min(L_bend, L_max,defl)',
      'L_max,defl = ∛[384 · E · I / (2000 · k_f · |q_std|)],   R_H ≤ F_clamp · μ_slip',
    ],
    variables: {
      zh: [
        'b × h × t：自定义矩形方管截面宽、高、壁厚 (mm)，D2：檩条中心距 (mm)',
        'k_M / k_f：单跨简支 (1.0 / 1.0) 与多跨连续梁 (0.80 / 0.65) 弯矩/挠度修正系数',
        'q_basic / q_std：基本组合与标准组合均布线荷载 (N/mm)，L / L_max：实际跨距与最大允许跨距 (mm)',
      ],
      en: [
        'b × h × t: custom box-tube width, height, wall thickness (mm); D2: purlin spacing (mm)',
        'k_M / k_f: single-span (1.0 / 1.0) vs multi-span continuous (0.80 / 0.65) factors',
        'q_basic / q_std: factored & characteristic UDL (N/mm); L / L_max: span & max allowable span (mm)',
      ],
    },
    standards: ['GB 50017-2017', 'GB 50018-2002', 'GB 50429-2007'],
    assumptions: {
      zh: '弯曲强度与挠度均按均布线荷载 q = s·D2 模型求解，确保单跨与多跨连续檩条校核口径一致。',
      en: 'Both bending and deflection use the consistent UDL model q = s·D2 across single-span and continuous purlins.',
    },
  },
  'cable-drop': {
    equations: [
      'S_eff = S · n_parallel,   I_z,eff = I_z · k_derate · n_parallel',
      'ΔU = k_sys · I · L · ρ / S_eff   (DC: k=2, AC1φ: 2cosφ, AC3φ: √3cosφ)',
      'L_max = (U_sys · ΔU%_target / 100 · S_eff) / (k_sys · I · ρ)',
      'P_loss = n_cond · I² · ρ · L / S_eff',
    ],
    variables: {
      zh: [
        'S / n_parallel：单根导体截面 (mm²) 与并联根数，S_eff：等效总截面',
        'k_derate：环境温度与成束敷设载流量折减系数，I_z,eff：修正后允许载流量 (A)',
        'L / L_max：实际单程长度与满足目标压降的最大允许单程长度 (m)',
      ],
      en: [
        'S / n_parallel: conductor size (mm²) & parallel runs, S_eff: effective total area',
        'k_derate: temp & grouping derating factor, I_z,eff: derated ampacity (A)',
        'L / L_max: actual vs max allowable one-way length at target drop % (m)',
      ],
    },
    standards: ['GB 50217-2018', 'NB/T 10128', 'IEC 60364-5-52'],
    assumptions: {
      zh: '并联敷设应确保各分支路径长度与接触电阻一致；高温桥架或穿管并排敷设务必引入载流量修正系数 k_derate。',
      en: 'Parallel runs must share equal length and termination impedance; apply k_derate for elevated ambient temp and grouping.',
    },
  },
  'grounding-resistance': {
    equations: [
      'R1 = (ρ / (2π · L)) · [ln(8L / d) − 1],   Rv = R1 / (n · η)',
      'Rh = ρ / (4 · √(A / π)) + ρ / L_h   (复合水平接地网)',
      'R_total = (Rh · Rv) / ((Rh + Rv) · η_comp)',
      'n_req = ceil(R1 / (R_target · η))',
    ],
    variables: {
      zh: [
        'ρ / L / d：土壤电阻率 (Ω·m)、垂直接地极长度 (m) 与直径 (mm)',
        'A / L_h：水平接地网面积 (m²) 与水平扁钢总长 (m)',
        'Rv / Rh / R_total：垂直极、水平网及复合接地系统电阻 (Ω)',
      ],
      en: [
        'ρ / L / d: soil resistivity (Ω·m), vertical rod length (m), and diameter (mm)',
        'A / L_h: horizontal grid area (m²) and total flat-steel strip length (m)',
        'Rv / Rh / R_total: vertical rod, horizontal mesh, and composite ground resistance (Ω)',
      ],
    },
    standards: ['GB/T 50065-2011', 'DL/T 621-1997'],
    assumptions: {
      zh: '支持纯垂直接地极与“垂直接地极 + 水平接地网”复合计算，并输出接地钢材估算清单。',
      en: 'Models both vertical-rod-only and composite vertical + horizontal mesh grounding systems with steel material BOM.',
    },
  },
  'panel-load': {
    equations: [
      '单负荷: Pjs = Kx · Pe,   Qjs = Pjs · tanφ,   Sjs = Pjs / cosφ',
      '多回路聚合: Pjs = K_Σ · Σ(Pe_i · Kx_i),   Qjs = K_Σ · Σ(Pe_i · Kx_i · tanφ_i)',
      'Sjs = √(Pjs² + Qjs²),   Ijs = Sjs · 1000 / (k_phase · U)',
      '过载配合 (GB 50054): I_b ≤ I_n ≤ I_z   (I_n ≥ K_margin · Ijs, 电缆载流量 I_z ≥ I_n)',
    ],
    variables: {
      zh: [
        'Pe_i / Kx_i / cosφ_i：各支路装机功率 (kW)、需要系数与功率因数',
        'K_Σ：多回路同时系数，Sjs：聚合总视在计算负荷 (kVA)',
        'I_b (Ijs) / I_n / I_z：计算电流、断路器整定电流与铜芯电缆允许载流量 (A)',
      ],
      en: [
        'Pe_i / Kx_i / cosφ_i: branch power (kW), demand factor, and power factor',
        'K_Σ: coincidence factor across circuits, Sjs: aggregated apparent demand (kVA)',
        'I_b (Ijs) / I_n / I_z: design current, standard breaker rating, and Cu XLPE cable ampacity (A)',
      ],
    },
    standards: ['GB 50054-2011 §6.3.2', 'JGJ 16-2008'],
    assumptions: {
      zh: '按 GB 50054-2011 §6.3.2 严格校核 Ib ≤ In ≤ Iz 过载保护配合，断路器 Icu 与选择性需结合短路电流复核。',
      en: 'Enforces GB 50054-2011 §6.3.2 overload coordination (Ib ≤ In ≤ Iz); verify breaker Icu against local fault level.',
    },
  },
  'transformer-sizing': {
    equations: [
      'Pjs = Kx · P,   S_pre = Pjs / cosφ₁,   Qc = Pjs · (tanφ₁ − tanφ_target)',
      'S_comp = Pjs / cosφ_target   (启用无功补偿时),   S_overload = S_comp · K_overload',
      'S_design = S_overload · K_margin,   β = S_comp / S_rated',
      'η = Pjs / (Pjs + P0 + Pk · β²) × 100%,   E_loss,yr = P0 · T_energized + Pk · β² · τ_loss',
    ],
    variables: {
      zh: [
        'P / Kx / cosφ₁ / cosφ_target：接入功率 (kW)、同时系数、补偿前与目标功率因数',
        'Qc：所需无功补偿容量 (kvar)，K_overload / K_margin：逆变器连续过载系数与扩容裕度',
        'P0 / Pk / T_energized / τ_loss：变压器空载/负载损耗 (kW) 与年带电/等效损耗小时数',
      ],
      en: [
        'P / Kx / cosφ₁ / cosφ_target: connected power (kW), demand factor, pre-comp & target cosφ',
        'Qc: required reactive compensation (kvar), K_overload / K_margin: inverter overload & expansion margin',
        'P0 / Pk / T_energized / τ_loss: no-load/load losses (kW) & energized/load-loss hours/yr',
      ],
    },
    standards: ['GB 50053-2013', 'GB 20052-2024', 'NB/T 32026'],
    assumptions: {
      zh: '支持无功补偿容量与补偿后视在负荷核算，显式计入逆变器 1.10× 连续过载工况并按 SCB13/14/18/S20 估算年损耗。',
      en: 'Models reactive compensation Qc, explicit inverter continuous overload (1.10×), and annual losses per SCB13/14/18/S20.',
    },
  },
  'cable-tray-sizing': {
    equations: [
      'A_cables = Σ [n_i · (π · d_i² / 4)]',
      'W_total = Σ (n_i · w_i) + W_extra ≤ W_allow   (kg/m)',
      'A_req = A_cables / (η_fill / 100),   W_req = A_req / H_tray',
    ],
    variables: {
      zh: [
        'd_i / n_i / w_i：第 i 类电缆外径 (mm)、根数与单位线重 (kg/m)',
        'W_extra / W_allow：施工检修/附件附加荷载余量与桥架允许均布荷载 (kg/m)',
        'η_fill：允许填充率（动力 ≤40%，控制 ≤50%），H_tray：桥架高度 (mm)',
      ],
      en: [
        'd_i / n_i / w_i: outer diameter (mm), count, and unit weight (kg/m) of cable group i',
        'W_extra / W_allow: maintenance/hardware load allowance & allowable tray structural load (kg/m)',
        'η_fill: allowed fill ratio (power ≤40%, control ≤50%), H_tray: tray height (mm)',
      ],
    },
    standards: ['GB 50217-2018 §5.2', 'CECS 31-2006'],
    assumptions: {
      zh: '支持多规格电缆混敷截面积与均布线重叠加计算，结构承载校核计入施工检修附加荷载 W_extra。',
      en: 'Sums area and weight across mixed cable groups and checks total structural load including maintenance allowance W_extra.',
    },
  },
  'conduit-fill': {
    equations: [
      'A_total = Σ (n_i · A_i)   或   Σ (n_i · π · d_i² / 4)',
      'A_req = A_total / (η_fill / 100)',
      'Round: φ_id,req = √(4 · A_req / π),   n_conduit = ceil(A_req / A_max_std)',
    ],
    variables: {
      zh: [
        'A_i / d_i / n_i：第 i 组电线截面积 (mm²) 或外径 (mm) 与根数',
        'η_fill：允许管槽占用率，φ_id,req：所需线管有效内径 (mm)',
        'n_conduit：当单管超出最大标准管径时的分管并行根数建议',
      ],
      en: [
        'A_i / d_i / n_i: wire group cross-section (mm²) or outer diameter (mm) & count',
        'η_fill: allowed fill ratio, φ_id,req: required conduit inner ID (mm)',
        'n_conduit: parallel multi-conduit split count when exceeding largest standard conduit',
      ],
    },
    standards: ['GB 50303-2015', 'NEC Chapter 9'],
    assumptions: {
      zh: '支持 PVC 公称外径扣壁厚内径、SC 焊接钢管内径及直接内径三种口径体系，超限自动给出分管并行建议。',
      en: 'Supports PVC wall-deducted ID, steel SC ID, and direct inner ID sizing, with automatic parallel multi-conduit split guidance.',
    },
  },
  'busbar-sizing': {
    equations: [
      'I_head = I_m / 2  (中间出线)   或   I_m  (单端出线),   S_actual = W · t',
      'P_loss/m = I² · ρ / S_actual,   ΔT = P_loss/m / [h_c · 2(W + t) / 1000]',
      'I_allow = √[ΔT_limit · h_c · 2(W + t) / 1000 · S_actual / ρ]',
      'm_linear = S_actual · ρ_m / 1000   (kg/m)',
    ],
    variables: {
      zh: [
        'I_m / W × t：工作电流 (A) 与汇流条/焊带截面尺寸 (mm)',
        'h_c / ΔT：自然对流综合散热系数 (W/(m²·K)) 与稳态估算温升 (K)',
        'I_allow / m_linear：目标温升下的估算载流量 (A) 与单位米重 (kg/m)',
      ],
      en: [
        'I_m / W × t: operating current (A) & busbar dimensions (mm)',
        'h_c / ΔT: convective heat transfer coeff (W/(m²·K)) & steady-state temp rise (K)',
        'I_allow / m_linear: estimated ampacity at ΔT_limit (A) & linear mass (kg/m)',
      ],
    },
    standards: ['IEC 61215', 'GB/T 31985'],
    assumptions: {
      zh: '稳态温升按自由空气表面散热简化估算；层压封装内汇流条受 EVA/背板热阻影响，需结合热斑与湿热试验确认。',
      en: 'Steady-state ΔT uses free-air convection approximation; encapsulated busbars inside laminates require thermal validation.',
    },
  },
  'annual-generation': {
    equations: [
      'E_0 = P_dc · H_peak · PR,   E_1 = E_0 · (1 − d_1 / 100)',
      'E_y = E_0 · (1 − d_1 / 100) · (1 − d_a / 100)^(y − 1)   (y = 1..N)',
      'CF = [E_1 / (P_dc · 8760)] × 100%,   E_total = Σ E_y   (y = 1..N)',
      'T_blend = r_self · T_self + (1 − r_self) · T_export,   Rev = E_total · T_blend',
    ],
    variables: {
      zh: [
        'P_dc / H_peak / PR：直流装机容量 (kWp)、年峰值日照小时数 (h/yr) 与系统效率 PR',
        'E_0 / E_1：首年理论发电量与计入首年衰减后的第 1 年实际发电量 (kWh/yr)',
        'CF：首年容量因子 (%)，d_1 / d_a / N：首年/逐年衰减率与计算年限',
        'r_self / T_self / T_export：自发自用比例 (%)、自用电价与余电上网电价 (元/kWh)',
      ],
      en: [
        'P_dc / H_peak / PR: DC capacity (kWp), annual peak sun hours (h/yr), and Performance Ratio',
        'E_0 / E_1: Year-1 nominal energy & Year-1 net energy after first-year degradation (kWh/yr)',
        'CF: Year-1 capacity factor (%), d_1 / d_a / N: degradation rates & lifetime (yrs)',
        'r_self / T_self / T_export: self-consumption ratio (%), self-use & export tariffs',
      ],
    },
    standards: ['GB 50797-2012', 'IEC 61724-1'],
    assumptions: {
      zh: '毛发电收益按加权综合电价估算，未扣除运维成本、税金及融资折现；正式经济评价请建立全投资现金流表。',
      en: 'Gross revenue uses blended self-consumption/export tariff without O&M, taxes, or discounting; use full cash-flow models for IRR.',
    },
  },
  'degradation-table': {
    equations: [
      '复合质保模型: P(y) = P_0 · (1 − d_1/100) · (1 − d_a/100)^(y − 1)',
      '线性相加模型: P(y) = P_0 · [1 − d_1/100 − (y − 1) · d_a/100]',
      'R(y) = [P(y) / P_0] × 100%',
    ],
    variables: {
      zh: [
        'P_0 / d_1 / d_a：初始功率 (Wp)、首年衰减率 (%) 与第 2 年起年衰减率 (%/年)',
        'P(y) / R(y)：第 y 年输出功率 (Wp) 与功率保持率 (%)',
        '相对常规 PERC 基准（首年 2% + 年 0.55%）：展示 N 型/高效组件额外保持率增益',
      ],
      en: [
        'P_0 / d_1 / d_a: initial power (Wp), year-1 drop (%), and annual degradation (%/yr)',
        'P(y) / R(y): output power (Wp) and retention ratio (%) in year y',
        'Compared against conventional PERC baseline (2% + 0.55%/yr) for retention gain',
      ],
    },
    standards: ['IEC 61215', '厂家功率质保曲线'],
    assumptions: {
      zh: '支持复合递减与线性相加两种常见质保书写法，并支持逐年明细表一键导出 CSV。',
      en: 'Supports both compound and additive-linear warranty formulas, with one-click CSV export of the year-by-year schedule.',
    },
  },
  'module-power': {
    equations: [
      'A_cell = (W_cell · H_cell / 10⁶) · (f_area / 100)   (m²)',
      'P_cell = A_cell · η_cell · 1000   (W/片)',
      'P_module = P_cell · N_eq · (CTM / 100),   ΔP = P_module − P_cell · N_eq',
      'Bin_5W = floor(P_module / 5) × 5',
      'P_bifacial = P_module · (1 + G_rear / 100)   或   P_module · (1 + φ · G_irr / 1000)',
    ],
    variables: {
      zh: [
        'W_cell × H_cell / f_area：硅片外形尺寸 (mm) 与倒角有效面积系数 (%)',
        'A_cell / η_cell：单片有效受光面积 (m²) 与电池片转换效率 (%)',
        'N_eq：等效整片电池片数（如 144 半片 = 72 整片）',
        'CTM / ΔP：封装功率比 (%) 与封装功率增减值 (W)，Bin_5W：向下取整 5W 铭牌分档',
        'G_rear / φ / G_irr：背面增益 (%) 或 BNPI 双面率 (%) × 背面辐照度 (W/m²)',
      ],
      en: [
        'W_cell × H_cell / f_area: wafer dimensions (mm) & chamfer effective area factor (%)',
        'A_cell / η_cell: active cell area (m²) & cell conversion efficiency (%)',
        'N_eq: equivalent full-cell count (e.g. 144 half-cut = 72 full cells)',
        'CTM / ΔP: Cell-to-Module ratio (%) & packaging gain/loss (W), Bin_5W: 5W nameplate bin',
        'G_rear / φ / G_irr: direct rear gain (%) or BNPI bifaciality (%) × rear irradiance (W/m²)',
      ],
    },
    standards: ['IEC 60904', 'IEC TS 60904-1-2 (BNPI)', 'STC (1000 W/m², 25°C, AM1.5)'],
    assumptions: {
      zh: '支持预设库查表与自由参数模式；CTM 经验值综合反映光学增益（0BB/增透/背板反射）与电学损耗，实际分档以层压实测 IV 为准。',
      en: 'Supports both database lookup and custom cell recipes; CTM captures optical gains (0BB/ARC/backsheet) and ohmic losses — final binning requires flash-test IV.',
    },
  },
  'module-area-density': {
    equations: [
      'A_mod = (W_mod · H_mod) / 10⁶   (m²),   Packing = (A_cells / A_mod) × 100%',
      'η_mod = (P_mod / (A_mod · 1000)) × 100%,   w_area = m_mod / A_mod   (kg/m²)',
      'P_40HQ = N_40HQ · P_mod / 1000   (kWp)',
    ],
    variables: {
      zh: [
        'W_mod × H_mod / m_mod：组件外形尺寸 (mm) 与单块重量 (kg)',
        'Packing / η_mod：电池片占空比 (%) 与整板 STC 效率 (%)',
        'w_area / P_spec：单位面积重量 (kg/m²) 与比功率 (W/kg)',
        'N_40HQ / P_40HQ：40尺高柜装箱块数估算与单柜总容量 (kWp)',
      ],
      en: [
        'W_mod × H_mod / m_mod: module outer dimensions (mm) & module mass (kg)',
        'Packing / η_mod: cell packing ratio (%) & STC module efficiency (%)',
        'w_area / P_spec: areal mass (kg/m²) & specific power (W/kg)',
        'N_40HQ / P_40HQ: estimated 40\'HQ container module count & total capacity (kWp)',
      ],
    },
    standards: ['IEC 61215', 'IEC 60904'],
    assumptions: {
      zh: '40\'HQ 装箱估算基于托盘规格与组件块数参考，实际装柜量需按厂家托盘尺寸及集装箱内限高/限重核实。',
      en: '40\'HQ container estimate uses pallet count and modules/pallet; verify exact loading against manufacturer pallet specs and weight limits.',
    },
  },
  'layout-estimate': {
    equations: [
      'N_mod = floor((A_site · GCR) / A_mod),   P_dc = N_mod · P_mod / 1000',
      'P_ac = P_dc / R_dc_ac,   N_inv = ceil(P_ac / P_inv_unit),   N_tx = ceil(P_ac,act / S_tx)',
      'L_perim = 2 · (√(A_site / r) + √(A_site · r))',
    ],
    variables: {
      zh: [
        'A_site / GCR / r：场地面积 (m²)、地面覆盖率与场地长宽比',
        'P_dc / P_ac / R_dc_ac：直流装机 (kWp)、目标交流功率 (kWac) 与容配比',
        'N_inv / N_tx / L_perim：推荐逆变器台数、箱变台数与估算场地围栏周长 (m)',
      ],
      en: [
        'A_site / GCR / r: usable site area (m²), ground coverage ratio, and aspect ratio',
        'P_dc / P_ac / R_dc_ac: DC capacity (kWp), target AC power (kWac), and DC/AC ratio',
        'N_inv / N_tx / L_perim: suggested inverter & transformer counts and estimated perimeter (m)',
      ],
    },
    standards: ['GB 50797-2012', 'NB/T 10394'],
    assumptions: {
      zh: '按整体 GCR 及矩形长宽比作方案级容量、设备台数与围墙周长初估，施工图需扣除道路与不规则边角。',
      en: 'Preliminary estimate of capacity, inverter/transformer block counts, and perimeter fence; detailed design excludes roads and corners.',
    },
  },
  'array-layout-dimension': {
    equations: [
      '单矩阵: W = cols·W_mod + (cols−1)·gap,   L = rows·L_mod + (rows−1)·gap',
      '地面多排: L_proj = L_table · cos(β),   L_ground = (N_rows − 1) · pitch + L_proj',
      'A_total = W_ground · L_ground · (1 + margin / 100),   P_array = N_mod · P_mod / 1000',
    ],
    variables: {
      zh: [
        'L_mod × W_mod / gap：组件尺寸与间隙 (mm)，rows × cols：单组阵列行列数',
        'N_rows / pitch / β：地面排数、前后排中心距 (m) 与安装倾角 (°)',
        'L_proj / A_total / GCR：水平投影长度、含通道总占地 (m²) 与实际占地覆盖率 (%)',
      ],
      en: [
        'L_mod × W_mod / gap: module size & gap (mm), rows × cols: table rows & columns',
        'N_rows / pitch / β: ground array row count, row pitch (m), and tilt angle (°)',
        'L_proj / A_total / GCR: horizontal projection, total footprint (m²), and ground GCR (%)',
      ],
    },
    standards: ['GB 50797-2012'],
    assumptions: {
      zh: '支持屋面紧密矩阵与地面多排含排间距两种排布模式，自动校验排间距是否小于投影长度（前后重叠）。',
      en: 'Supports both dense matrix and multi-row ground array modes with automatic row-overlap check against horizontal projection.',
    },
  },
  'steel-weight': {
    equations: [
      'M_net = Σ (L_i · N_i · w_i)   (kg)',
      'M_gross = M_net · (1 + margin / 100),   Cost = M_gross · Price_per_kg',
      'Intensity = M_gross / P_dc   (kg/kWp)',
    ],
    variables: {
      zh: [
        'L_i / N_i / w_i：第 i 类构件（立柱/主梁/檩条/斜撑）单根长度 (m)、数量与线密度 (kg/m)',
        'margin：下料损耗与热镀锌增重余量 (%)',
        'M_gross / Intensity：含损耗总钢材重量 (kg / t) 与单位千瓦用钢量 (kg/kWp)',
      ],
      en: [
        'L_i / N_i / w_i: member length (m), quantity, and linear weight (kg/m) for item i',
        'margin: cutting waste & galvanizing allowance (%)',
        'M_gross / Intensity: gross steel mass (kg / t) and specific steel consumption (kg/kWp)',
      ],
    },
    standards: ['GB/T 706-2016', 'GB/T 6728-2017'],
    assumptions: {
      zh: '支持多构件 BOM 明细汇总估算，热镀锌加工费、高强螺栓及基础预埋件需另行计列。',
      en: 'Multi-member BOM aggregation using theoretical section weights; budget galvanizing fees, fasteners, and anchors separately.',
    },
  },
  'carbon-reduction': {
    equations: [
      'CO2_yr = E_yr · EF_grid / 1000   (t/yr),   Coal_yr = E_yr · f_coal / 1000   (tce/yr)',
      'SO2_yr = E_yr · 0.16 / 1000,   NOx_yr = E_yr · 0.15 / 1000,   Dust_yr = E_yr · 0.03 / 1000',
      'Value_yr = CO2_yr · P_carbon,   CO2_life = CO2_yr · N_years',
    ],
    variables: {
      zh: [
        'E_yr / EF_grid / f_coal：年发电量 (kWh/yr)、电网排放因子与标煤折算系数',
        'P_carbon / Value_yr：碳交易单价 (元/t CO₂) 与年碳减排资产价值 (元)',
        'SO2 / NOx / Dust：火电替代协同减少的二氧化硫、氮氧化物与烟尘排放 (kg/yr)',
      ],
      en: [
        'E_yr / EF_grid / f_coal: annual generation (kWh/yr), grid EF, and standard coal factor',
        'P_carbon / Value_yr: carbon price (CNY/t CO₂) & annual carbon credit value',
        'SO2 / NOx / Dust: co-benefit SO₂, NOₓ, and particulate displacement (kg/yr)',
      ],
    },
    standards: ['生态环境部全国电网排放因子', 'GB/T 2589-2020'],
    assumptions: {
      zh: '树木固碳按 18.3 kg CO₂/(棵·年)、SO₂/NOₓ/烟尘按煤电平均排放强度估算；正式碳资产申报需按批复方法学核算。',
      en: 'Tree offset uses ~18.3 kg CO₂/(tree·yr) and air pollutants follow average coal-power displacement intensities.',
    },
  },
  'battery-capacity': {
    equations: [
      'E_nom = (E_daily · D_autonomy / 1000) / (DoD · η_sys · f_temp)   (kWh)',
      'S = round(V_sys / V_block),   P = ceil(Ah_req / Ah_block)',
      'E_bank = S · V_block · P · Ah_block / 1000,   C_rate = (P_peak / V_sys) / C_Ah',
    ],
    variables: {
      zh: [
        'E_daily / D_autonomy / DoD / η_sys / f_temp：日用电量、自给天数、放电深度、效率与温老系数',
        'V_block / Ah_block：单个电芯或电池包规格，S × P：串联数 × 并联组数',
        'E_bank / C_rate：实际成组容量 (kWh) 与峰值放电倍率 (C)',
      ],
      en: [
        'E_daily / D_autonomy / DoD / η_sys / f_temp: daily load, autonomy days, DoD, efficiency, derating',
        'V_block / Ah_block: battery module/cell spec, S × P: series × parallel count',
        'E_bank / C_rate: installed bank energy (kWh) and peak discharge C-rate',
      ],
    },
    standards: ['IEC 61427', 'GB 50797-2012', 'IEEE 485'],
    assumptions: {
      zh: '按选定电池模块/电芯规格自动给出 S×P 成组数量、实际装机能量、估算重量及安全充放电功率校核。',
      en: 'Sizes S×P pack count, actual installed energy, weight, and safe continuous power from selected battery block specs.',
    },
  },
  'offgrid-sizing': {
    equations: [
      'P_req = (E_daily · K_margin) / (PSH · η_sys),   N_mod = ceil(P_req / P_mod)',
      'I_mppt_min = 1.25 · (P_actual / V_sys)',
      'Voc_cold = 1.15 · N_series · Voc ≤ V_mppt_max',
      'Days_rec = E_daily / (P_actual · PSH · η_sys − E_daily)',
    ],
    variables: {
      zh: [
        'E_daily / PSH / η_sys / K_margin：日负载、最不利月峰值日照、综合效率与冗余系数',
        'N_series / Voc / V_mppt_max：每串串联块数、组件 Voc 与 MPPT 控制器耐压上限 (V)',
        'Days_rec：连续阴雨亏电 1 日后依靠晴日余量回充补满所需天数',
      ],
      en: [
        'E_daily / PSH / η_sys / K_margin: daily load, worst-month PSH, efficiency, and margin',
        'N_series / Voc / V_mppt_max: series modules per string, module Voc, and MPPT max Voc (V)',
        'Days_rec: sunny recharge recovery days after one cloudy deficit day',
      ],
    },
    standards: ['IEEE 1562', 'IEC 62124'],
    assumptions: {
      zh: '同时校核组件冷态 1.15× Voc 是否超出 MPPT 控制器耐压，以及方阵每日能量盈余是否足以在合理天数内回充蓄电池。',
      en: 'Checks 1.15× cold string Voc against MPPT max voltage and estimates sunny-day battery recharge recovery time.',
    },
  },
};
