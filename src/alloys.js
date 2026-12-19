export const ELEMENTS = ["Si", "Fe", "Cu", "Mn", "Mg", "Cr", "Ni", "Zn", "Ti"];

export const ELEMENT_NAMES = {
  Si: "Silicon", Fe: "Iron", Cu: "Copper", Mn: "Manganese", Mg: "Magnesium",
  Cr: "Chromium", Ni: "Nickel", Zn: "Zinc", Ti: "Titanium",
};

export const ADDABLE = ["Si", "Cu", "Mn", "Mg", "Cr", "Zn", "Ti"];

const r = (lo, hi) => [lo, hi];
const m = hi => [0, hi];

export const ALLOYS = {
  "3003": { kind: "wrought", use: "Cookware, heat exchangers", limits: { Si: m(0.6), Fe: m(0.7), Cu: r(0.05, 0.20), Mn: r(1.0, 1.5), Zn: m(0.10) }, each: 0.05, total: 0.15 },
  "3004": { kind: "wrought", use: "Can bodies, roofing", limits: { Si: m(0.30), Fe: m(0.7), Cu: m(0.25), Mn: r(1.0, 1.5), Mg: r(0.8, 1.3), Zn: m(0.25) }, each: 0.05, total: 0.15 },
  "3104": { kind: "wrought", use: "Beverage can bodies", limits: { Si: m(0.6), Fe: m(0.8), Cu: r(0.05, 0.25), Mn: r(0.8, 1.4), Mg: r(0.8, 1.3), Zn: m(0.25), Ti: m(0.10) }, each: 0.05, total: 0.15 },
  "3105": { kind: "wrought", use: "Siding, bottle caps", limits: { Si: m(0.6), Fe: m(0.7), Cu: m(0.30), Mn: r(0.30, 0.8), Mg: r(0.20, 0.8), Cr: m(0.20), Zn: m(0.40), Ti: m(0.10) }, each: 0.05, total: 0.15 },
  "5005": { kind: "wrought", use: "Architectural sheet", limits: { Si: m(0.30), Fe: m(0.7), Cu: m(0.20), Mn: m(0.20), Mg: r(0.50, 1.1), Cr: m(0.10), Zn: m(0.25) }, each: 0.05, total: 0.15 },
  "5052": { kind: "wrought", use: "Marine sheet, fuel tanks", limits: { Si: m(0.25), Fe: m(0.40), Cu: m(0.10), Mn: m(0.10), Mg: r(2.2, 2.8), Cr: r(0.15, 0.35), Zn: m(0.10) }, each: 0.05, total: 0.15 },
  "5083": { kind: "wrought", use: "Ship hulls, pressure vessels", limits: { Si: m(0.40), Fe: m(0.40), Cu: m(0.10), Mn: r(0.40, 1.0), Mg: r(4.0, 4.9), Cr: r(0.05, 0.25), Zn: m(0.25), Ti: m(0.15) }, each: 0.05, total: 0.15 },
  "5182": { kind: "wrought", use: "Can lids, car inner panels", limits: { Si: m(0.20), Fe: m(0.35), Cu: m(0.15), Mn: r(0.20, 0.50), Mg: r(4.0, 5.0), Cr: m(0.10), Zn: m(0.25), Ti: m(0.10) }, each: 0.05, total: 0.15 },
  "5754": { kind: "wrought", use: "Car body structures", limits: { Si: m(0.40), Fe: m(0.40), Cu: m(0.10), Mn: m(0.50), Mg: r(2.6, 3.6), Cr: m(0.30), Zn: m(0.20), Ti: m(0.15) }, each: 0.05, total: 0.15 },
  "6005": { kind: "wrought", use: "Structural extrusions", limits: { Si: r(0.6, 0.9), Fe: m(0.35), Cu: m(0.10), Mn: m(0.10), Mg: r(0.40, 0.6), Cr: m(0.10), Zn: m(0.10), Ti: m(0.10) }, each: 0.05, total: 0.15 },
  "6061": { kind: "wrought", use: "Bike frames, machined parts", limits: { Si: r(0.40, 0.8), Fe: m(0.7), Cu: r(0.15, 0.40), Mn: m(0.15), Mg: r(0.8, 1.2), Cr: r(0.04, 0.35), Zn: m(0.25), Ti: m(0.15) }, each: 0.05, total: 0.15 },
  "6063": { kind: "wrought", use: "Window frames, extrusions", limits: { Si: r(0.20, 0.6), Fe: m(0.35), Cu: m(0.10), Mn: m(0.10), Mg: r(0.45, 0.9), Cr: m(0.10), Zn: m(0.10), Ti: m(0.10) }, each: 0.05, total: 0.15 },
  "6082": { kind: "wrought", use: "Structural sections (Europe)", limits: { Si: r(0.7, 1.3), Fe: m(0.50), Cu: m(0.10), Mn: r(0.40, 1.0), Mg: r(0.6, 1.2), Cr: m(0.25), Zn: m(0.20), Ti: m(0.10) }, each: 0.05, total: 0.15 },
  "6111": { kind: "wrought", use: "Car outer body panels", limits: { Si: r(0.6, 1.1), Fe: m(0.40), Cu: r(0.50, 0.9), Mn: r(0.10, 0.45), Mg: r(0.50, 1.0), Cr: m(0.10), Zn: m(0.15), Ti: m(0.10) }, each: 0.05, total: 0.15 },
  "2024": { kind: "wrought", use: "Aircraft skins", limits: { Si: m(0.50), Fe: m(0.50), Cu: r(3.8, 4.9), Mn: r(0.30, 0.9), Mg: r(1.2, 1.8), Cr: m(0.10), Zn: m(0.25), Ti: m(0.15) }, each: 0.05, total: 0.15 },
  "7075": { kind: "wrought", use: "Aircraft structures", limits: { Si: m(0.40), Fe: m(0.50), Cu: r(1.2, 2.0), Mn: m(0.30), Mg: r(2.1, 2.9), Cr: r(0.18, 0.28), Zn: r(5.1, 6.1), Ti: m(0.20) }, each: 0.05, total: 0.15 },
  "A356.0": { kind: "cast", use: "Car wheels", limits: { Si: r(6.5, 7.5), Fe: m(0.20), Cu: m(0.20), Mn: m(0.10), Mg: r(0.25, 0.45), Zn: m(0.10), Ti: m(0.20) }, each: 0.05, total: 0.15 },
  "319.0": { kind: "cast", use: "Engine blocks, cylinder heads", limits: { Si: r(5.5, 6.5), Fe: m(1.0), Cu: r(3.0, 4.0), Mn: m(0.50), Mg: m(0.10), Ni: m(0.35), Zn: m(1.0), Ti: m(0.25) }, each: null, total: 0.50 },
  "A380.0": { kind: "cast", use: "Die-cast housings", limits: { Si: r(7.5, 9.5), Fe: m(1.3), Cu: r(3.0, 4.0), Mn: m(0.50), Mg: m(0.10), Ni: m(0.50), Zn: m(3.0) }, each: null, total: 0.50 },
};

export const PRIMARY = { name: "Primary aluminium (P1020A)", limits: { Si: m(0.10), Fe: m(0.20), Zn: m(0.03) } };

export const CO2 = { primary: 14.8, recycled: 0.6 };

export const SOURCES = [
  { what: "Wrought alloy composition limits", cite: "The Aluminum Association, International Alloy Designations and Chemical Composition Limits for Wrought Aluminum and Wrought Aluminum Alloys (Teal Sheets), August 2018.", url: "https://www.aluminum.org/sites/default/files/2021-11/TealSheet.pdf" },
  { what: "Cast alloy composition limits", cite: "The Aluminum Association, Designations and Chemical Composition Limits for Aluminum Alloys in the Form of Castings and Ingot (Pink Sheets), 2025.", url: "https://www.aluminum.org/sites/default/files/2025-10/Pink%20Sheets%202025.pdf" },
  { what: "Primary aluminium carbon intensity, 14.8 t CO2e per tonne (2023 global average)", cite: "International Aluminium Institute, Low carbon aluminium factsheet.", url: "https://international-aluminium.org/landing/low-carbon-aluminium-factsheet/" },
  { what: "Recycling carbon intensity, 0.6 t CO2e per tonne", cite: "International Aluminium Institute, 1.5 Degree Scenario: A Model to Drive Emissions Reduction, 2021.", url: "https://international-aluminium.org/wp-content/uploads/2021/10/1.5-Degree-Scenario.pdf" },
  { what: "Primary ingot grade P1020A: Si 0.10, Fe 0.20 and Zn 0.03 percent max", cite: "London Metal Exchange, Chemical composition: Aluminium.", url: "https://www.lme.com/-/media/Files/Physical-services/Brands/Chemical-composition/Chemical-composition-Aluminium.pdf" },
  { what: "Known answer for the solver", cite: "IBM, Linear Programming: Aluminum Alloy Blending, Data Processing Application E20-0127-0, Figures 2 and 12.", url: "https://bitsavers.org/pdf/ibm/generalInfo/E20-0127-0_Linear_Programming_-_Aluminum_Alloy_Blending.pdf" },
  { what: "Why scrap uncertainty limits recycling", cite: "Gaustad, Li and Kirchain, Modeling methods for managing raw material compositional uncertainty in alloy production, Resources, Conservation and Recycling 52 (2007) 180-207.", url: "https://doi.org/10.1016/j.resconrec.2007.03.005" },
];
