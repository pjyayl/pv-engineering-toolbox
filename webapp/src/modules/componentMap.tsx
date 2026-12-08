import React from 'react';
import RowSpacing from './array/RowSpacing';
import BallastWeight from './array/BallastWeight';
import StringSizing from './array/StringSizing';
import OptimalTilt from './array/OptimalTilt';
import ShadingLength from './array/ShadingLength';
import WindLoad from './structural/WindLoad';
import SnowLoad from './structural/SnowLoad';
import MicroPileCapacity from './structural/MicroPileCapacity';
import ColorSteelPurlin from './structural/ColorSteelPurlin';
import CableDrop from './electrical/CableDrop';
import GroundingResistance from './electrical/GroundingResistance';
import PanelLoad from './electrical/PanelLoad';
import TransformerSizing from './electrical/TransformerSizing';
import CableTraySizing from './electrical/CableTraySizing';
import ConduitFillCalc from './electrical/ConduitFillCalc';
import BusbarSizing from './electrical/BusbarSizing';
import AnnualGeneration from './generation/AnnualGeneration';
import DegradationTable from './generation/DegradationTable';
import ModulePowerCalc from './generation/ModulePowerCalc';
import ModuleAreaDensity from './area/ModuleAreaDensity';
import LayoutEstimate from './area/LayoutEstimate';
import ArrayLayoutDimension from './area/ArrayLayoutDimension';
import SteelWeightEstimate from './area/SteelWeightEstimate';
import CarbonReduction from './carbon/CarbonReduction';
import BatteryCapacity from './storage/BatteryCapacity';
import OffGridSizing from './storage/OffGridSizing';

export const componentMap: Record<string, React.FC> = {
  'row-spacing': RowSpacing,
  'ballast-weight': BallastWeight,
  'string-sizing': StringSizing,
  'optimal-tilt': OptimalTilt,
  'shading-length': ShadingLength,
  'wind-load': WindLoad,
  'snow-load': SnowLoad,
  'micro-pile': MicroPileCapacity,
  'color-steel-purlin': ColorSteelPurlin,
  'cable-drop': CableDrop,
  'grounding-resistance': GroundingResistance,
  'panel-load': PanelLoad,
  'transformer-sizing': TransformerSizing,
  'cable-tray-sizing': CableTraySizing,
  'conduit-fill': ConduitFillCalc,
  'busbar-sizing': BusbarSizing,
  'annual-generation': AnnualGeneration,
  'degradation-table': DegradationTable,
  'module-power': ModulePowerCalc,
  'module-area-density': ModuleAreaDensity,
  'layout-estimate': LayoutEstimate,
  'array-layout-dimension': ArrayLayoutDimension,
  'steel-weight': SteelWeightEstimate,
  'carbon-reduction': CarbonReduction,
  'battery-capacity': BatteryCapacity,
  'offgrid-sizing': OffGridSizing,
};
