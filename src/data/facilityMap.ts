import type {
  DoorDef,
  LightDef,
  LockerDef,
  PropDef,
  TerminalDef,
  Vec2,
  WallRect,
  WorldItemDef,
  ZoneDef,
  ZoneId,
} from '../types/game';

export const MAP_BOUNDS = {
  minX: -18,
  maxX: 18,
  minZ: -20,
  maxZ: 20,
  wallHeight: 3.4,
  wallThickness: 0.34,
};

export const PLAYER_SPAWN: Vec2 = { x: -12, z: 8.5 };
export const PLAYER_SPAWN_YAW = -Math.PI / 2; // facing east toward the table & door
export const OBSERVER_SPAWN: Vec2 = { x: 12, z: -10 };

export const ZONES: ZoneDef[] = [
  {
    id: 'patient_room',
    name: 'Patient Room 09',
    x1: -18, z1: 4, x2: -6, z2: 12,
    floorType: 'tile', ambientTint: '#1a2126',
    patrolPoint: { x: -10, z: 8 },
  },
  {
    id: 'main_reception',
    name: 'Main Reception',
    x1: -6, z1: 4, x2: 6, z2: 12,
    floorType: 'tile', ambientTint: '#1b1d20',
    patrolPoint: { x: 0, z: 8 },
  },
  {
    id: 'storage_room',
    name: 'Storage Room',
    x1: 6, z1: 4, x2: 18, z2: 12,
    floorType: 'concrete', ambientTint: '#1b1915',
    patrolPoint: { x: 12, z: 8 },
  },
  {
    id: 'corridor_south',
    name: 'South Corridor',
    x1: -18, z1: -2, x2: 18, z2: 4,
    floorType: 'concrete', ambientTint: '#16171b',
    patrolPoint: { x: 0, z: 1 },
  },
  {
    id: 'medical_exam',
    name: 'Medical Examination',
    x1: -18, z1: -8, x2: -6, z2: -2,
    floorType: 'lab', ambientTint: '#172226',
    patrolPoint: { x: -12, z: -5 },
  },
  {
    id: 'research_lab',
    name: 'Research Laboratory',
    x1: -6, z1: -8, x2: 6, z2: -2,
    floorType: 'lab', ambientTint: '#152028',
    patrolPoint: { x: 0, z: -5 },
  },
  {
    id: 'maintenance_tunnel',
    name: 'Maintenance Tunnel',
    x1: 6, z1: -8, x2: 18, z2: -2,
    floorType: 'grate', ambientTint: '#1e1915',
    patrolPoint: { x: 12, z: -5 },
  },
  {
    id: 'corridor_north',
    name: 'North Corridor',
    x1: -18, z1: -12, x2: 18, z2: -8,
    floorType: 'concrete', ambientTint: '#1d1414',
    patrolPoint: { x: 0, z: -10 },
  },
  {
    id: 'security_control',
    name: 'Security Control Room',
    x1: -18, z1: -20, x2: -6, z2: -12,
    floorType: 'carpet', ambientTint: '#151b24',
    patrolPoint: { x: -12, z: -16 },
  },
  {
    id: 'experimental_chamber',
    name: 'Secret Experimental Chamber',
    x1: -6, z1: -20, x2: 6, z2: -12,
    floorType: 'grate', ambientTint: '#241214',
    patrolPoint: { x: 0, z: -16 },
  },
  {
    id: 'generator_room',
    name: 'Generator Room',
    x1: 6, z1: -20, x2: 18, z2: -12,
    floorType: 'grate', ambientTint: '#211c13',
    patrolPoint: { x: 12, z: -16 },
  },
  {
    id: 'escape_area',
    name: 'Final Escape Area',
    x1: -6, z1: 12, x2: 6, z2: 20,
    floorType: 'concrete', ambientTint: '#161f19',
    patrolPoint: { x: 0, z: 16 },
  },
];

export const DOORS: DoorDef[] = [
  // Patient Room connections
  { id: 'door_patient', label: 'Patient Room Door', x: -6, z: 8, orientation: 'v', zoneId: 'patient_room', initiallyOpen: false },
  { id: 'door_patient_south', label: 'West Wing Hatch', x: -12, z: 4, orientation: 'h', zoneId: 'patient_room', initiallyOpen: false },

  // Reception & Storage
  { id: 'door_reception_south', label: 'Reception Double Door', x: 0, z: 4, orientation: 'h', zoneId: 'main_reception', initiallyOpen: true },
  { id: 'door_storage', label: 'Storage Room Door', x: 6, z: 8, orientation: 'v', zoneId: 'storage_room', initiallyOpen: false },
  { id: 'door_storage_south', label: 'Storage Back Door', x: 12, z: 4, orientation: 'h', zoneId: 'storage_room', initiallyOpen: false },

  // Mid-tier wing doors (South <-> Rooms <-> North)
  { id: 'door_medical_south', label: 'Medical Exam Door', x: -12, z: -2, orientation: 'h', zoneId: 'medical_exam', initiallyOpen: false },
  { id: 'door_medical_north', label: 'Medical North Door', x: -12, z: -8, orientation: 'h', zoneId: 'medical_exam', initiallyOpen: false },
  { id: 'door_lab_south', label: 'Research Lab Door', x: 0, z: -2, orientation: 'h', zoneId: 'research_lab', initiallyOpen: false },
  { id: 'door_lab_north', label: 'Research Lab North Door', x: 0, z: -8, orientation: 'h', zoneId: 'research_lab', initiallyOpen: false },
  { id: 'door_maint_south', label: 'Maintenance Tunnel South', x: 12, z: -2, orientation: 'h', zoneId: 'maintenance_tunnel', initiallyOpen: true },
  { id: 'door_maint_north', label: 'Maintenance Tunnel North', x: 12, z: -8, orientation: 'h', zoneId: 'maintenance_tunnel', initiallyOpen: false },

  // Restricted North Wing doors (locked by key/card/puzzle)
  { id: 'door_security', label: 'Security Control Blast Door', x: -12, z: -12, orientation: 'h', lockedBy: 'security_keycard', zoneId: 'security_control', initiallyOpen: false },
  { id: 'door_experimental', label: 'Experimental Chamber Door', x: 0, z: -12, orientation: 'h', lockedBy: 'lab_unlocked', zoneId: 'experimental_chamber', initiallyOpen: false },
  { id: 'door_generator', label: 'Generator Room Door', x: 12, z: -12, orientation: 'h', lockedBy: 'generator_key', zoneId: 'generator_room', initiallyOpen: false },

  // Final Escape Area
  { id: 'door_escape', label: 'Emergency Exit Blast Door', x: 0, z: 12, orientation: 'h', lockedBy: 'exit_ready', isExit: true, zoneId: 'escape_area', initiallyOpen: false },
];

/**
 * Helper to generate a segmented wall line leaving exact cutouts for doors.
 */
function buildWallLineH(
  z: number,
  xStart: number,
  xEnd: number,
  doorOpenings: Array<{ center: number; width?: number }>,
  thickness = MAP_BOUNDS.wallThickness,
  kind: WallRect['kind'] = 'wall'
): WallRect[] {
  const sorted = [...doorOpenings].sort((a, b) => a.center - b.center);
  const out: WallRect[] = [];
  let cursor = xStart;
  for (const op of sorted) {
    const hw = (op.width ?? 1.8) / 2;
    const gapStart = Math.max(xStart, op.center - hw);
    const gapEnd = Math.min(xEnd, op.center + hw);
    if (gapStart - cursor > 0.1) {
      out.push({ x: (cursor + gapStart) / 2, z, w: gapStart - cursor, d: thickness, kind });
    }
    cursor = Math.max(cursor, gapEnd);
  }
  if (xEnd - cursor > 0.1) {
    out.push({ x: (cursor + xEnd) / 2, z, w: xEnd - cursor, d: thickness, kind });
  }
  return out;
}

function buildWallLineV(
  x: number,
  zStart: number,
  zEnd: number,
  doorOpenings: Array<{ center: number; width?: number }>,
  thickness = MAP_BOUNDS.wallThickness,
  kind: WallRect['kind'] = 'wall'
): WallRect[] {
  const sorted = [...doorOpenings].sort((a, b) => a.center - b.center);
  const out: WallRect[] = [];
  let cursor = zStart;
  for (const op of sorted) {
    const hw = (op.width ?? 1.8) / 2;
    const gapStart = Math.max(zStart, op.center - hw);
    const gapEnd = Math.min(zEnd, op.center + hw);
    if (gapStart - cursor > 0.1) {
      out.push({ x, z: (cursor + gapStart) / 2, w: thickness, d: gapStart - cursor, kind });
    }
    cursor = Math.max(cursor, gapEnd);
  }
  if (zEnd - cursor > 0.1) {
    out.push({ x, z: (cursor + zEnd) / 2, w: thickness, d: zEnd - cursor, kind });
  }
  return out;
}

export const WALLS: WallRect[] = [
  // Outer North perimeter (z = -20)
  ...buildWallLineH(-20, -18, 18, []),
  // Outer West perimeter (x = -18)
  ...buildWallLineV(-18, -20, 12, []),
  // Outer East perimeter (x = 18)
  ...buildWallLineV(18, -20, 12, []),
  // South wings outer walls (z = 12 for patient & storage, escape_area sides)
  ...buildWallLineH(12, -18, -6, []),
  ...buildWallLineH(12, -6, 6, [{ center: 0, width: 2.2 }]),
  ...buildWallLineH(12, 6, 18, []),
  // Escape area box walls
  ...buildWallLineV(-6, 12, 20, []),
  ...buildWallLineV(6, 12, 20, []),
  ...buildWallLineH(20, -6, 6, []),

  // Horizontal divider z = -12 (North Wing rooms)
  ...buildWallLineH(-12, -18, 18, [
    { center: -12, width: 2.0 },
    { center: 0, width: 2.2 },
    { center: 12, width: 2.0 },
  ]),
  // Dividers between Security / Experimental / Generator
  ...buildWallLineV(-6, -20, -12, []),
  ...buildWallLineV(6, -20, -12, []),

  // Horizontal divider z = -8 (North Corridor <-> Mid-tier rooms)
  ...buildWallLineH(-8, -18, 18, [
    { center: -12, width: 1.9 },
    { center: 0, width: 1.9 },
    { center: 12, width: 1.9 },
  ]),

  // Horizontal divider z = -2 (Mid-tier rooms <-> South Corridor)
  ...buildWallLineH(-2, -18, 18, [
    { center: -12, width: 1.9 },
    { center: 0, width: 1.9 },
    { center: 12, width: 1.9 },
  ]),

  // Glass partition walls separating Research Lab from Medical Exam & Maintenance (for dread sightlines!)
  { x: -6, z: -7.1, w: 0.34, d: 1.8, kind: 'wall' },
  { x: -6, z: -5.0, w: 0.16, d: 2.4, kind: 'glass' },
  { x: -6, z: -2.9, w: 0.34, d: 1.8, kind: 'wall' },

  { x: 6, z: -7.1, w: 0.34, d: 1.8, kind: 'wall' },
  { x: 6, z: -5.0, w: 0.16, d: 2.4, kind: 'glass' },
  { x: 6, z: -2.9, w: 0.34, d: 1.8, kind: 'wall' },

  // Horizontal divider z = 4 (South Corridor <-> Patient / Reception / Storage)
  ...buildWallLineH(4, -18, 18, [
    { center: -12, width: 1.9 },
    { center: 0, width: 2.2 },
    { center: 12, width: 1.9 },
  ]),

  // Dividers between Patient / Reception / Storage
  ...buildWallLineV(-6, 4, 12, [{ center: 8, width: 1.9 }]),
  ...buildWallLineV(6, 4, 12, [{ center: 8, width: 1.9 }]),

  // Tactical Corridor Pillars (stealth cover & line-of-sight breaks)
  { x: -6, z: 1, w: 0.75, d: 0.75, kind: 'pillar' },
  { x: 6, z: 1, w: 0.75, d: 0.75, kind: 'pillar' },
  { x: -6, z: -10, w: 0.65, d: 0.65, kind: 'pillar' },
  { x: 6, z: -10, w: 0.65, d: 0.65, kind: 'pillar' },
];

export const LOCKERS: LockerDef[] = [
  { id: 'locker_patient', label: 'Wardrobe Cabinet', x: -17.1, z: 10.6, facing: Math.PI / 2, zoneId: 'patient_room', kind: 'cabinet' },
  { id: 'locker_reception', label: 'Coat Locker R-01', x: -4.9, z: 10.8, facing: Math.PI / 2, zoneId: 'main_reception', kind: 'locker' },
  { id: 'locker_storage_1', label: 'Utility Locker S-01', x: 17.1, z: 6.2, facing: -Math.PI / 2, zoneId: 'storage_room', kind: 'locker' },
  { id: 'locker_storage_2', label: 'Utility Locker S-02', x: 17.1, z: 9.8, facing: -Math.PI / 2, zoneId: 'storage_room', kind: 'locker' },
  { id: 'locker_south_w', label: 'Maintenance Locker C-W', x: -17.1, z: 1.0, facing: Math.PI / 2, zoneId: 'corridor_south', kind: 'locker' },
  { id: 'locker_south_e', label: 'Maintenance Locker C-E', x: 17.1, z: 1.0, facing: -Math.PI / 2, zoneId: 'corridor_south', kind: 'locker' },
  { id: 'locker_medical', label: 'Supply Cabinet M-01', x: -17.1, z: -5.0, facing: Math.PI / 2, zoneId: 'medical_exam', kind: 'cabinet' },
  { id: 'locker_lab', label: 'Biohazard Locker L-01', x: 4.8, z: -3.2, facing: -Math.PI / 2, zoneId: 'research_lab', kind: 'locker' },
  { id: 'locker_maint', label: 'Pipe Alcove Locker T-01', x: 17.1, z: -5.0, facing: -Math.PI / 2, zoneId: 'maintenance_tunnel', kind: 'locker' },
  { id: 'locker_security', label: 'Gear Locker SEC-01', x: -17.1, z: -18.5, facing: Math.PI / 2, zoneId: 'security_control', kind: 'locker' },
  { id: 'locker_generator', label: 'Hazard Cabinet G-01', x: 17.1, z: -14.2, facing: -Math.PI / 2, zoneId: 'generator_room', kind: 'cabinet' },
];

export const WORLD_ITEMS: WorldItemDef[] = [
  {
    id: 'flashlight',
    name: 'Heavy-Duty Flashlight',
    category: 'tool',
    description: 'Press [F] to toggle beam. Caution: bright light makes you easier to spot.',
    x: -10.0, y: 0.96, z: 8.0,
    zoneId: 'patient_room',
  },
  {
    id: 'doc_patient_note_item',
    name: 'Admission Note #09',
    category: 'evidence',
    description: 'A torn intake note from Dr. Helena Vance.',
    x: -10.2, y: 0.96, z: 9.2,
    zoneId: 'patient_room',
    documentId: 'doc_patient_note',
  },
  {
    id: 'generator_key',
    name: 'Generator Room Key',
    category: 'key',
    description: 'Heavy brass key tagged "GEN-EAST". Unlocks the Generator Room.',
    x: 13.5, y: 0.95, z: 9.2,
    zoneId: 'storage_room',
  },
  {
    id: 'doc_storage_manifest_item',
    name: 'Breaker Sequence Log',
    category: 'evidence',
    description: 'Engineering notes detailing the backup power sequence.',
    x: 11.2, y: 0.95, z: 9.4,
    zoneId: 'storage_room',
    documentId: 'doc_storage_manifest',
  },
  {
    id: 'battery_1',
    name: 'Spare Battery Pack',
    category: 'consumable',
    description: 'Restores 55% flashlight battery charge.',
    x: 9.0, y: 0.95, z: 6.0,
    zoneId: 'storage_room',
  },
  {
    id: 'security_keycard',
    name: 'Security Access Card',
    category: 'keycard',
    description: 'Level-3 RFID badge belonging to Dr. Mercer. Unlocks Security Control.',
    x: -13.4, y: 0.96, z: -5.2,
    zoneId: 'medical_exam',
  },
  {
    id: 'doc_medical_report_item',
    name: 'Psychiatric Incident #44',
    category: 'evidence',
    description: 'Anomalous sensory reports from patients in North Corridor.',
    x: -10.2, y: 0.96, z: -5.8,
    zoneId: 'medical_exam',
    documentId: 'doc_medical_report',
  },
  {
    id: 'medkit_1',
    name: 'Emergency Medkit',
    category: 'consumable',
    description: 'Restores 45 health.',
    x: -14.8, y: 0.96, z: -3.2,
    zoneId: 'medical_exam',
  },
  {
    id: 'doc_lab_notes_item',
    name: 'Observer Whitepaper',
    category: 'evidence',
    description: 'Classified overview of Project OBSERVER behavior states.',
    x: -3.2, y: 0.96, z: -6.0,
    zoneId: 'research_lab',
    documentId: 'doc_lab_notes',
  },
  {
    id: 'battery_2',
    name: 'Industrial Battery Cell',
    category: 'consumable',
    description: 'Restores 55% flashlight battery charge.',
    x: 11.2, y: 0.95, z: -5.2,
    zoneId: 'maintenance_tunnel',
  },
  {
    id: 'doc_experimental_truth_item',
    name: 'Subject 09 Transcript',
    category: 'evidence',
    description: 'A message printed by THE OBSERVER minutes before you woke up.',
    x: -2.2, y: 0.96, z: -14.8,
    zoneId: 'experimental_chamber',
    documentId: 'doc_experimental_truth',
  },
  {
    id: 'medkit_2',
    name: 'Trauma Injector',
    category: 'consumable',
    description: 'Restores 45 health.',
    x: -10.2, y: 0.96, z: -16.8,
    zoneId: 'security_control',
  },
];

export const TERMINALS: TerminalDef[] = [
  {
    id: 'term_generator',
    label: 'Backup Generator Breakers',
    kind: 'generator_breakers',
    x: 12.0, y: 1.25, z: -18.8, facing: 0,
    zoneId: 'generator_room',
  },
  {
    id: 'term_security',
    label: 'Security Archive Terminal',
    kind: 'security_archive',
    x: -12.0, y: 1.15, z: -18.6, facing: 0,
    zoneId: 'security_control',
    requiresFlag: 'power_restored',
  },
  {
    id: 'term_lab_keypad',
    label: 'Chamber Override Keypad',
    kind: 'lab_keypad',
    x: 2.2, y: 1.35, z: -7.5, facing: 0,
    zoneId: 'research_lab',
    requiresFlag: 'power_restored',
  },
  {
    id: 'term_containment',
    label: 'OBSERVER Containment Core',
    kind: 'containment_core',
    x: 0, y: 1.25, z: -15.4, facing: 0,
    zoneId: 'experimental_chamber',
  },
  {
    id: 'term_escape',
    label: 'Extraction Lift Override',
    kind: 'escape_override',
    x: 0, y: 1.25, z: 18.6, facing: Math.PI,
    zoneId: 'escape_area',
  },
];

export const PROPS: PropDef[] = [
  // Patient Room 09
  { id: 'p_bed_1', kind: 'bed', x: -14.2, z: 8.6, rotY: 0, solid: true, w: 1.2, d: 2.3, h: 0.9 },
  { id: 'p_table_1', kind: 'table', x: -10.1, z: 8.6, rotY: 0, solid: true, w: 1.1, d: 2.0, h: 0.85 },
  { id: 'p_iv_1', kind: 'iv_stand', x: -15.2, z: 7.5, solid: false },
  { id: 'p_wheel_1', kind: 'wheelchair', x: -8.2, z: 10.2, rotY: -0.7, solid: true, w: 0.8, d: 0.9, h: 1.0 },
  { id: 'p_blood_1', kind: 'blood_decal', x: -12.6, z: 6.2, scale: 1.1 },
  { id: 'p_vent_1', kind: 'vent', x: -15.0, y: 2.8, z: 4.2, rotY: 0 },

  // Main Reception
  { id: 'r_desk', kind: 'desk', x: 0, z: 8.8, rotY: 0, solid: true, w: 3.4, d: 1.0, h: 1.0 },
  { id: 'r_chair', kind: 'chair', x: 0, z: 9.8, rotY: 0.4, solid: false },
  { id: 'r_glass', kind: 'broken_glass', x: -2.2, z: 6.5, scale: 1.3 },
  { id: 'r_cam', kind: 'camera', x: -5.4, y: 3.0, z: 4.6, rotY: -0.8 },
  { id: 'r_blood', kind: 'blood_decal', x: 3.2, z: 6.8, scale: 1.4 },

  // Storage Room
  { id: 's_shelf_1', kind: 'shelf', x: 9.0, z: 6.0, rotY: 0, solid: true, w: 2.4, d: 0.7, h: 2.1 },
  { id: 's_table', kind: 'table', x: 12.4, z: 9.3, rotY: 0, solid: true, w: 3.6, d: 0.9, h: 0.85 },
  { id: 's_crate_1', kind: 'crate', x: 14.5, z: 6.1, rotY: 0.15, solid: true, w: 1.1, d: 1.1, h: 1.0 },
  { id: 's_crate_2', kind: 'crate', x: 15.8, z: 7.8, rotY: -0.25, solid: true, w: 1.0, d: 1.0, h: 0.9 },

  // South & North Corridors environmental storytelling
  { id: 'c_blood_1', kind: 'blood_decal', x: -3.4, z: 0.8, scale: 1.6 },
  { id: 'c_blood_2', kind: 'blood_decal', x: 8.6, z: -10.0, scale: 1.3 },
  { id: 'c_pipe_1', kind: 'pipe_cluster', x: -16.8, y: 2.85, z: -10.0, rotY: Math.PI / 2 },
  { id: 'c_pipe_2', kind: 'pipe_cluster', x: 0, y: 2.95, z: 1.0, rotY: Math.PI / 2 },
  { id: 'c_cam_1', kind: 'camera', x: 5.2, y: 3.0, z: -8.5, rotY: 2.4 },
  { id: 'c_cam_2', kind: 'camera', x: -5.2, y: 3.0, z: -1.5, rotY: 0.8 },
  { id: 'c_vent_1', kind: 'vent', x: -8.5, y: 2.75, z: -11.75, rotY: 0 },
  { id: 'c_vent_2', kind: 'vent', x: 8.5, y: 2.75, z: -1.75, rotY: Math.PI },
  { id: 'c_glass', kind: 'broken_glass', x: 3.8, z: 2.1, scale: 1.0 },

  // Medical Exam
  { id: 'm_bed', kind: 'bed', x: -14.2, z: -5.5, rotY: Math.PI / 2, solid: true, w: 2.2, d: 1.0, h: 0.9 },
  { id: 'm_table', kind: 'table', x: -10.2, z: -5.5, rotY: 0, solid: true, w: 1.2, d: 1.8, h: 0.85 },
  { id: 'm_tray', kind: 'table', x: -13.6, z: -3.2, rotY: 0, solid: true, w: 2.8, d: 0.7, h: 0.85 },
  { id: 'm_iv', kind: 'iv_stand', x: -15.6, z: -6.2, solid: false },
  { id: 'm_blood', kind: 'blood_decal', x: -12.1, z: -4.2, scale: 1.5 },

  // Research Laboratory
  { id: 'l_pod_1', kind: 'specimen_pod', x: -4.0, z: -3.5, solid: true, w: 1.0, d: 1.0, h: 2.6 },
  { id: 'l_pod_2', kind: 'specimen_pod', x: -4.0, z: -6.5, solid: true, w: 1.0, d: 1.0, h: 2.6 },
  { id: 'l_table_1', kind: 'table', x: -1.8, z: -6.0, rotY: 0, solid: true, w: 3.2, d: 0.9, h: 0.85 },
  { id: 'l_glass', kind: 'broken_glass', x: 1.6, z: -4.8, scale: 1.5 },
  { id: 'l_blood', kind: 'blood_decal', x: 2.4, z: -4.5, scale: 1.2 },

  // Maintenance Tunnel
  { id: 't_crate_1', kind: 'crate', x: 8.5, z: -6.4, rotY: 0.3, solid: true, w: 1.2, d: 1.2, h: 1.1 },
  { id: 't_table', kind: 'table', x: 11.2, z: -5.2, rotY: 0, solid: true, w: 1.5, d: 0.9, h: 0.85 },
  { id: 't_pipe', kind: 'pipe_cluster', x: 14.5, y: 2.6, z: -5.0, rotY: 0 },
  { id: 't_vent', kind: 'vent', x: 16.5, y: 2.3, z: -7.75, rotY: 0 },

  // Security Control Room
  { id: 'sec_monitors', kind: 'monitor_bank', x: -12.0, z: -19.0, rotY: 0, solid: true, w: 4.8, d: 1.0, h: 2.1 },
  { id: 'sec_server_1', kind: 'server_rack', x: -16.8, z: -14.2, rotY: Math.PI / 2, solid: true, w: 0.9, d: 2.2, h: 2.3 },
  { id: 'sec_server_2', kind: 'server_rack', x: -7.4, z: -16.2, rotY: -Math.PI / 2, solid: true, w: 0.9, d: 2.2, h: 2.3 },
  { id: 'sec_desk', kind: 'table', x: -10.2, z: -16.8, rotY: 0, solid: true, w: 1.4, d: 0.9, h: 0.85 },

  // Secret Experimental Chamber
  { id: 'exp_pod', kind: 'containment_pod', x: 0, z: -17.2, rotY: 0, solid: true, w: 2.6, d: 2.6, h: 3.1 },
  { id: 'exp_table', kind: 'table', x: -2.2, z: -14.8, rotY: 0.25, solid: true, w: 1.2, d: 0.8, h: 0.85 },
  { id: 'exp_blood', kind: 'blood_decal', x: 0.8, z: -14.0, scale: 2.0 },
  { id: 'exp_server_1', kind: 'server_rack', x: -4.8, z: -17.5, rotY: Math.PI / 2, solid: true, w: 0.9, d: 2.0, h: 2.3 },
  { id: 'exp_server_2', kind: 'server_rack', x: 4.8, z: -17.5, rotY: -Math.PI / 2, solid: true, w: 0.9, d: 2.0, h: 2.3 },

  // Generator Room
  { id: 'g_gen_1', kind: 'generator', x: 8.8, z: -16.6, rotY: 0, solid: true, w: 2.0, d: 4.2, h: 2.2 },
  { id: 'g_gen_2', kind: 'generator', x: 15.2, z: -16.6, rotY: 0, solid: true, w: 2.0, d: 4.2, h: 2.2 },
  { id: 'g_crate', kind: 'crate', x: 15.8, z: -13.1, rotY: 0.2, solid: true, w: 1.0, d: 1.0, h: 0.9 },

  // Final Escape Area
  { id: 'esc_elevator', kind: 'elevator_frame', x: 0, z: 19.3, rotY: Math.PI, solid: true, w: 3.4, d: 0.9, h: 2.9 },
];

export const LIGHTS: LightDef[] = [
  { id: 'lt_patient', x: -12, y: 3.1, z: 8, color: '#cfe0ea', emergencyColor: '#992222', intensity: 14, distance: 12, flicker: 0.25, zoneId: 'patient_room' },
  { id: 'lt_reception', x: 0, y: 3.1, z: 8, color: '#e6dfd0', emergencyColor: '#9a2424', intensity: 18, distance: 14, flicker: 0.35, requiresPower: true, zoneId: 'main_reception' },
  { id: 'lt_storage', x: 12, y: 3.1, z: 8, color: '#dfd6be', emergencyColor: '#8d2a1b', intensity: 14, distance: 13, flicker: 0.2, requiresPower: true, zoneId: 'storage_room' },
  { id: 'lt_cs_w', x: -12, y: 3.05, z: 1, color: '#d8e2e8', emergencyColor: '#b91c1c', intensity: 12, distance: 14, flicker: 0.45, requiresPower: true, zoneId: 'corridor_south' },
  { id: 'lt_cs_c', x: 0, y: 3.05, z: 1, color: '#d8e2e8', emergencyColor: '#991b1b', intensity: 14, distance: 15, flicker: 0.25, zoneId: 'corridor_south' },
  { id: 'lt_cs_e', x: 12, y: 3.05, z: 1, color: '#d8e2e8', emergencyColor: '#b91c1c', intensity: 12, distance: 14, flicker: 0.55, requiresPower: true, zoneId: 'corridor_south' },
  { id: 'lt_med', x: -12, y: 3.1, z: -5, color: '#c4e3e8', emergencyColor: '#802020', intensity: 15, distance: 11, flicker: 0.3, requiresPower: true, zoneId: 'medical_exam' },
  { id: 'lt_lab', x: 0, y: 3.1, z: -5, color: '#9cd2e6', emergencyColor: '#8a1e24', intensity: 16, distance: 12, flicker: 0.35, requiresPower: true, zoneId: 'research_lab' },
  { id: 'lt_maint', x: 12, y: 3.0, z: -5, color: '#e0bf8c', emergencyColor: '#8a2b16', intensity: 11, distance: 11, flicker: 0.65, requiresPower: true, zoneId: 'maintenance_tunnel' },
  { id: 'lt_cn_w', x: -12, y: 3.05, z: -10, color: '#e5d5d5', emergencyColor: '#dc2626', intensity: 12, distance: 14, flicker: 0.5, zoneId: 'corridor_north' },
  { id: 'lt_cn_e', x: 12, y: 3.05, z: -10, color: '#e5d5d5', emergencyColor: '#dc2626', intensity: 12, distance: 14, flicker: 0.6, requiresPower: true, zoneId: 'corridor_north' },
  { id: 'lt_security', x: -12, y: 3.05, z: -16, color: '#9ac0ea', emergencyColor: '#2563eb', intensity: 15, distance: 12, flicker: 0.15, requiresPower: true, zoneId: 'security_control' },
  { id: 'lt_exp', x: 0, y: 3.1, z: -16.5, color: '#ef4444', emergencyColor: '#dc2626', intensity: 22, distance: 13, flicker: 0.45, zoneId: 'experimental_chamber' },
  { id: 'lt_gen', x: 12, y: 3.1, z: -16, color: '#fbbf24', emergencyColor: '#b45309', intensity: 16, distance: 13, flicker: 0.2, zoneId: 'generator_room' },
  { id: 'lt_escape', x: 0, y: 3.1, z: 16.2, color: '#4ade80', emergencyColor: '#15803d', intensity: 16, distance: 13, flicker: 0.12, zoneId: 'escape_area' },
];

export function getZoneAt(x: number, z: number): ZoneDef {
  for (const zdef of ZONES) {
    if (x >= zdef.x1 && x <= zdef.x2 && z >= zdef.z1 && z <= zdef.z2) {
      return zdef;
    }
  }
  return ZONES[1]; // fallback main_reception
}

export function getZoneById(id: ZoneId): ZoneDef {
  return ZONES.find((z) => z.id === id) ?? ZONES[0];
}
