import { readJsonFile } from './dataStore';
import { CorridorPlaybook } from '../types/enriched';

interface CorridorsData {
  playbooks: CorridorPlaybook[];
}

export function getAllPlaybooks(): CorridorPlaybook[] {
  return readJsonFile<CorridorsData>('corridors.json').playbooks;
}

export function getPlaybookById(id: string): CorridorPlaybook | undefined {
  return getAllPlaybooks().find((p) => p.id === id);
}
