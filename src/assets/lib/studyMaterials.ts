export const DEPARTMENTS = [
  "Computer Science & Engineering",
  "Information Technology",
  "Electronics & Communication",
  "Electrical & Electronics",
  "Mechanical Engineering",
  "Civil Engineering",
  "Biotechnology",
  "Aerospace Engineering",
  "Other",
] as const;

export const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"] as const;

export const MATERIAL_TYPES = [
  "Notes",
  "PYQ",
  "Lab Manual",
  "Assignment",
  "Project Report",
] as const;

export type Department = (typeof DEPARTMENTS)[number];
export type Year = (typeof YEARS)[number];
export type MaterialType = (typeof MATERIAL_TYPES)[number];
