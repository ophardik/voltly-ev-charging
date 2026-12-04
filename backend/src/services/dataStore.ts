import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(__dirname, '../../data');

export function readJsonFile<T>(filename: string): T {
  const filePath = path.join(DATA_DIR, filename);
  return JSON.parse(fs.readFileSync(filePath, 'utf-8')) as T;
}
