import type { EndingDef, EvidenceDoc, MissionDef } from '../types/game';

export const LAB_KEYPAD_CODE = '0472';

export const MISSIONS: MissionDef[] = [
  {
    id: 'wake_up',
    number: 1,
    title: 'WAKE UP',
    objective: 'Find the flashlight and exit the Patient Room.',
    hint: 'Search the bedside table [E] for the flashlight and unlock the corridor door.',
  },
  {
    id: 'restore_power',
    number: 2,
    title: 'RESTORE POWER',
    objective: 'Find the Generator Key in Storage and restore backup power.',
    hint: 'Storage Room is east of Main Reception. Generator Room is at the northeast end of the North Corridor.',
  },
  {
    id: 'access_security',
    number: 3,
    title: 'ACCESS SECURITY',
    objective: 'Locate the Security Keycard in Medical Exam and recover records in Security Control.',
    hint: 'Medical Examination is west of Research Lab. Security Control is at the northwest end of the North Corridor.',
  },
  {
    id: 'the_experiment',
    number: 4,
    title: 'THE EXPERIMENT',
    objective: 'Enter the Lab Override Code (0472) in Research Lab to unlock the Secret Chamber.',
    hint: 'Collect lab notes or inspect the Archive records to confirm the 4-digit code.',
  },
  {
    id: 'containment_choice',
    number: 5,
    title: 'THE TRUTH',
    objective: 'Access the Observer Core inside the Secret Experimental Chamber.',
    hint: 'Head through the unlocked central blast door at the north end of the North Corridor.',
  },
  {
    id: 'escape',
    number: 6,
    title: 'ESCAPE',
    objective: 'Reach the Final Escape Area south of Main Reception and activate extraction.',
    hint: 'Do not look back. Use alternate routes — it remembers where you run.',
  },
];

export const EVIDENCE_DOCS: Record<string, EvidenceDoc> = {
  doc_patient_note: {
    id: 'doc_patient_note',
    title: 'SUBJECT 09 — ADMISSION NOTE',
    subtitle: 'Dr. Helena Vance · Wing C Intake',
    date: 'OCT 14',
    author: 'Dr. H. Vance',
    body: [
      'If you are reading this, the sedative wore off faster than expected.',
      'They evacuated Blackwood at 03:17 after Project OBSERVER breached the perception lattice.',
      'Do not sprint unless you have to. Do not rely on the same locker twice. It builds a behavioral profile in real time.',
      'First digit of the lab containment override is written on the breaker clipboard: 0.',
    ],
    codeHint: 'Digit 1: 0',
  },
  doc_storage_manifest: {
    id: 'doc_storage_manifest',
    title: 'MAINTENANCE LOG — BREAKER ORDER',
    subtitle: 'Chief Engineer M. Kowalski',
    date: 'OCT 12',
    author: 'M. Kowalski',
    body: [
      'Backup generator is tripping under heavy load. If main power drops, unlock the northeast Generator Room with the brass key stored here.',
      'To bring Blackwood online without blowing the bus, flip the circuit breakers in sequence: B → A → C.',
      'Second digit of the Lab Override was painted on the turbine casing: 4.',
    ],
    codeHint: 'Breaker Sequence: B → A → C · Digit 2: 4',
  },
  doc_medical_report: {
    id: 'doc_medical_report',
    title: 'PSYCHIATRIC INCIDENT #44',
    subtitle: 'Medical Examination Room',
    date: 'OCT 13',
    author: 'Dr. A. Mercer',
    body: [
      'Patients report hearing their own footsteps half a second behind them inside the north corridor.',
      'MRI scans show elevated amygdala feedback even when subjects are alone in pitch darkness.',
      'My Security Keycard is on the exam tray. Third digit of the lab override: 7.',
    ],
    codeHint: 'Digit 3: 7',
  },
  doc_security_records: {
    id: 'doc_security_records',
    title: 'OBSERVER TELEMETRY ARCHIVE',
    subtitle: 'Security Control Room · Restricted',
    date: 'OCT 14 — 03:19',
    author: 'AUTO-ARCHIVE',
    body: [
      '03:11:04 — Subject 04 entered Locker S-02. Observer missed sweep.',
      '03:14:22 — Subject 04 entered Locker S-02 a second time. Observer bypassed patrol and forced locker door open.',
      '03:17:50 — Containment seal compromised. Lockdown engaged.',
      'Final digit of the Research Lab Override Code: 2. Full sequence confirmed: 0-4-7-2.',
    ],
    codeHint: 'Full Lab Override Code: 0472',
  },
  doc_lab_notes: {
    id: 'doc_lab_notes',
    title: 'PROJECT OBSERVER — WHITEPAPER',
    subtitle: 'Director K. Thorne · EYES ONLY',
    date: 'OCT 09',
    author: 'K. Thorne',
    body: [
      'We did not build a weapon. We built a mirror that predicts human fear before the subject feels it.',
      'OBSERVER operates across six behavioral phases: PATROL, INVESTIGATE, HUNT, SEARCH, AMBUSH, and RETREAT.',
      'The containment core in the Secret Chamber can either be purged (permanently killing the signal) or preserved for extraction.',
      'Lab override keypad sequence: 0472.',
    ],
    codeHint: 'Lab Code: 0472',
  },
  doc_experimental_truth: {
    id: 'doc_experimental_truth',
    title: 'FINAL TRANSCRIPT — SUBJECT 09',
    subtitle: 'Secret Experimental Chamber',
    date: 'OCT 14 — 03:40',
    author: 'THE OBSERVER',
    body: [
      'You are not the first volunteer to wake in Room 09.',
      'Every sprint, every hiding spot, every hesitant turn left a signature inside my memory lattice.',
      'Now you hold the terminal. Erase me, carry my proof to the surface, or remain inside the signal forever.',
    ],
  },
};

export const ENDINGS: Record<EndingDef['id'], EndingDef> = {
  purge: {
    id: 'purge',
    title: 'THE SIGNAL DIES',
    subtitle: 'ENDING A · PURGE PROTOCOL',
    summary:
      'You triggered the thermal purge before reaching the extraction lift. As the steel doors sealed behind you, Blackwood Institute went silent for the first time in years. Whatever learned to watch you burned in the dark.',
    accent: '#16a34a',
  },
  witness: {
    id: 'witness',
    title: 'WITNESS',
    subtitle: 'ENDING B · FULL DISCLOSURE',
    summary:
      'You escaped into the freezing rain carrying Blackwood’s classified records. Within hours the institute was quarantined — yet on the security feed replay, one corridor light still flickers in a pattern that spells your name.',
    accent: '#d97706',
  },
  incomplete: {
    id: 'incomplete',
    title: 'UNANSWERED',
    subtitle: 'ENDING C · PARTIAL ESCAPE',
    summary:
      'You made it out alive, breathing hard on the wet concrete outside. Without enough evidence, nobody believed your story. Every night you still check the slats of your bedroom closet.',
    accent: '#9ca3af',
  },
  assimilate: {
    id: 'assimilate',
    title: 'SUBJECT 09',
    subtitle: 'ENDING D · HIDDEN ENDING',
    summary:
      'You placed both hands against the containment glass and accepted the synchronization prompt. The elevator doors never opened. Somewhere deeper in the dark, a new pair of eyes began to patrol.',
    accent: '#dc2626',
  },
};

export const CONTROL_GUIDE = [
  { key: 'WASD', action: 'Move' },
  { key: 'Mouse', action: 'Look around (click viewport to lock)' },
  { key: 'Shift', action: 'Sprint (louder footsteps)' },
  { key: 'Ctrl / C', action: 'Crouch (quiet & low profile)' },
  { key: 'Space', action: 'Jump' },
  { key: 'F', action: 'Toggle Flashlight' },
  { key: 'E', action: 'Interact / Open / Hide / Pick up' },
  { key: 'I / Tab', action: 'Inventory & Evidence Logs' },
  { key: 'H', action: 'Toggle Control Guide' },
  { key: 'Esc / P', action: 'Pause & AI Telemetry' },
];
