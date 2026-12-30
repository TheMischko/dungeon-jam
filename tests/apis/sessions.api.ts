import {
  SessionData,
  SessionInsertQuery,
  SessionUpdateQuery,
} from '@shared/models/session.model';
import { Page } from 'playwright';

export async function createSession(
  page: Page,
  session: SessionInsertQuery
): Promise<SessionData> {
  return await page.evaluate(async (sessionData) => {
    return await (window as any).SESSION_API.insertSession(sessionData);
  }, session);
}

export async function updateSession(
  page: Page,
  session: SessionUpdateQuery
): Promise<SessionData> {
  return await page.evaluate(async (sessionData) => {
    return await (window as any).SESSION_API.updateSession(sessionData);
  }, session);
}
