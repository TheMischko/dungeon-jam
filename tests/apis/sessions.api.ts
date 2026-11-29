import {
  SessionData,
  SessionInsertQuery,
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
