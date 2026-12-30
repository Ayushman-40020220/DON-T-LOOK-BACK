import { beforeEach, describe, expect, it } from 'vitest';
import { LAB_KEYPAD_CODE } from '../data/narrative';
import { useGameStore } from '../store/gameStore';

describe('Progression, puzzles, and endings', () => {
  beforeEach(() => {
    useGameStore.getState().startNewGame(false);
  });

  it('blocks locked restricted doors until the required key or flag is acquired', () => {
    const store = useGameStore.getState();
    const attempt1 = store.toggleDoor('door_generator');
    expect(attempt1.ok).toBe(false);

    store.pickupItem('generator_key');
    const attempt2 = useGameStore.getState().toggleDoor('door_generator');
    expect(attempt2.ok).toBe(true);
    expect(attempt2.unlocked).toBe(true);
  });

  it('advances missions through power restore, security archive, and lab unlock', () => {
    const s = useGameStore.getState();
    expect(s.missionIndex).toBe(0);
    s.pickupItem('flashlight');
    expect(useGameStore.getState().hasFlashlight).toBe(true);

    s.toggleDoor('door_patient');
    expect(useGameStore.getState().missionIndex).toBe(1);

    s.completePowerRestore();
    expect(useGameStore.getState().flags.power_restored).toBe(true);
    expect(useGameStore.getState().missionIndex).toBe(2);

    s.completeSecurityArchive();
    expect(useGameStore.getState().collectedDocs).toContain('doc_security_records');
    expect(useGameStore.getState().missionIndex).toBe(3);

    expect(LAB_KEYPAD_CODE).toBe('0472');
    s.completeLabUnlock();
    expect(useGameStore.getState().unlockedDoors).toContain('door_experimental');
    expect(useGameStore.getState().missionIndex).toBe(4);
  });

  it('resolves all four endings cleanly', () => {
    // Ending A: Purge
    useGameStore.getState().chooseContainment('purge');
    expect(useGameStore.getState().unlockedDoors).toContain('door_escape');
    useGameStore.getState().triggerEscapeExtraction();
    expect(useGameStore.getState().endingId).toBe('purge');

    // Ending C: Incomplete (extract with few docs)
    useGameStore.getState().startNewGame(false);
    useGameStore.getState().chooseContainment('extract');
    useGameStore.getState().triggerEscapeExtraction();
    expect(useGameStore.getState().endingId).toBe('incomplete');

    // Ending B: Witness (extract with 4+ docs)
    useGameStore.getState().startNewGame(false);
    useGameStore.getState().pickupItem('doc_patient_note_item');
    useGameStore.getState().pickupItem('doc_storage_manifest_item');
    useGameStore.getState().pickupItem('doc_medical_report_item');
    useGameStore.getState().pickupItem('doc_lab_notes_item');
    useGameStore.getState().chooseContainment('extract');
    useGameStore.getState().triggerEscapeExtraction();
    expect(useGameStore.getState().endingId).toBe('witness');

    // Ending D: Hidden Assimilate
    useGameStore.getState().startNewGame(false);
    useGameStore.getState().chooseContainment('assimilate');
    expect(useGameStore.getState().endingId).toBe('assimilate');
    expect(useGameStore.getState().phase).toBe('ending');
  });
});
