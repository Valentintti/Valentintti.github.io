import { z } from 'zod';
import type { AppSettings, UserConfig } from '../types/config';
import type { LabReport } from '../types/report';
import type { Session } from '../types/training';
import { getReports, getSessions, putReport, putSession } from './indexedDb';
export interface ExportEnvelope {
  schemaVersion: 1;
  appVersion: string;
  exportedAt: string;
  settings: AppSettings;
  userConfig: UserConfig | null;
  sessions: Session[];
  reports: LabReport[];
}
const sessionSchema = z.custom<Session>((value) =>
  Boolean(value && typeof value === 'object' && 'id' in value && 'trials' in value),
);
const reportSchema = z.custom<LabReport>((value) =>
  Boolean(value && typeof value === 'object' && 'id' in value && 'recommendation' in value),
);
const envelopeSchema = z.object({
  schemaVersion: z.literal(1),
  appVersion: z.string(),
  exportedAt: z.string(),
  settings: z.object({ reducedMotion: z.boolean(), soundEnabled: z.boolean() }),
  userConfig: z.custom<UserConfig | null>(),
  sessions: z.array(sessionSchema),
  reports: z.array(reportSchema),
});
export async function createExport(
  settings: AppSettings,
  userConfig: UserConfig | null,
): Promise<ExportEnvelope> {
  return {
    schemaVersion: 1,
    appVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    settings,
    userConfig,
    sessions: await getSessions(),
    reports: await getReports(),
  };
}
export function downloadExport(data: ExportEnvelope) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tt-aiming-${new Date().toISOString().slice(0, 10)}.json`;
  link.click();
  URL.revokeObjectURL(url);
}
export async function importExport(text: string) {
  const parsed = envelopeSchema.parse(JSON.parse(text));
  const existingSessions = new Set((await getSessions()).map((item) => item.id));
  const existingReports = new Set((await getReports()).map((item) => item.id));
  let sessionsAdded = 0,
    reportsAdded = 0;
  for (const session of parsed.sessions)
    if (!existingSessions.has(session.id)) {
      await putSession(session);
      sessionsAdded += 1;
    }
  for (const report of parsed.reports)
    if (!existingReports.has(report.id)) {
      await putReport(report);
      reportsAdded += 1;
    }
  return { sessionsAdded, reportsAdded, settings: parsed.settings, userConfig: parsed.userConfig };
}
