import { Scene, SceneInsertQuery } from '@shared/models/scene.model';
import { Page } from 'playwright';

export async function createScene(
  page: Page,
  scene: SceneInsertQuery
): Promise<Scene> {
  return await page.evaluate(async (sceneData) => {
    return await (window as any).SCENE_API.insertScene(sceneData);
  }, scene);
}
