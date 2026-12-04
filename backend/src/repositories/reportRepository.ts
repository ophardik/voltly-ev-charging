import fs from 'fs';
import path from 'path';
import { CommunityReport, CommunityReportType } from '../types/enriched';

const REPORTS_FILE = path.join(__dirname, '../../data/community-reports.json');
const REPORT_TTL_MS = 3 * 60 * 60 * 1000;

export interface ReportRepository {
  findByChargerId(chargerId: number, activeOnly?: boolean): CommunityReport[];
  findRecent(limit?: number): CommunityReport[];
  create(report: Omit<CommunityReport, 'id' | 'createdAt' | 'expiresAt'>): CommunityReport;
  pruneExpired(): void;
}

function ensureFile(): void {
  const dir = path.dirname(REPORTS_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(REPORTS_FILE)) fs.writeFileSync(REPORTS_FILE, '[]');
}

function readAll(): CommunityReport[] {
  ensureFile();
  return JSON.parse(fs.readFileSync(REPORTS_FILE, 'utf-8')) as CommunityReport[];
}

function writeAll(reports: CommunityReport[]): void {
  ensureFile();
  fs.writeFileSync(REPORTS_FILE, JSON.stringify(reports, null, 2));
}

function isActive(report: CommunityReport, now = Date.now()): boolean {
  return new Date(report.expiresAt).getTime() > now;
}

class JsonReportRepository implements ReportRepository {
  findByChargerId(chargerId: number, activeOnly = true): CommunityReport[] {
    this.pruneExpired();
    const reports = readAll().filter((r) => r.chargerId === chargerId);
    if (!activeOnly) return reports.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return reports
      .filter((r) => isActive(r))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  findRecent(limit = 50): CommunityReport[] {
    this.pruneExpired();
    return readAll()
      .filter((r) => isActive(r))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  }

  create(input: Omit<CommunityReport, 'id' | 'createdAt' | 'expiresAt'>): CommunityReport {
    this.pruneExpired();
    const now = new Date();
    const report: CommunityReport = {
      ...input,
      id: `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + REPORT_TTL_MS).toISOString(),
    };
    const all = readAll();
    all.push(report);
    writeAll(all);
    return report;
  }

  pruneExpired(): void {
    const all = readAll();
    const active = all.filter((r) => isActive(r));
    if (active.length !== all.length) writeAll(active);
  }
}

let instance: ReportRepository | null = null;

export function getReportRepository(): ReportRepository {
  if (!instance) instance = new JsonReportRepository();
  return instance;
}

export function summarizeReports(reports: CommunityReport[]): {
  reportCount: number;
  latestType: CommunityReportType | null;
  latestAt: string | null;
  summary: string | null;
} {
  if (reports.length === 0) {
    return { reportCount: 0, latestType: null, latestAt: null, summary: null };
  }

  const latest = reports[0];
  const typeLabels: Record<CommunityReportType, string> = {
    available: 'Available',
    busy: 'Busy',
    closed: 'Closed',
    wrong_location: 'Wrong location',
    working: 'Working',
  };

  const mins = Math.round((Date.now() - new Date(latest.createdAt).getTime()) / 60000);
  const timeLabel = mins < 1 ? 'just now' : mins < 60 ? `${mins}m ago` : `${Math.round(mins / 60)}h ago`;

  return {
    reportCount: reports.length,
    latestType: latest.type,
    latestAt: latest.createdAt,
    summary: `${reports.length} driver report${reports.length === 1 ? '' : 's'}: ${typeLabels[latest.type]} · ${timeLabel}`,
  };
}
