import {
  Scene,
  SceneInsertQuery,
  SceneUpdateQuery,
} from '@shared/models/scene.model';
import { Page } from 'playwright';

export async function createScene(
  page: Page,
  scene: SceneInsertQuery
): Promise<Scene> {
  return await page.evaluate(async (sceneData) => {
    return await (window as any).SCENE_API.insertScene(sceneData);
  }, scene);
}

export async function updateScene(
  page: Page,
  scene: SceneUpdateQuery
): Promise<Scene> {
  return await page.evaluate(async (sceneData) => {
    return await (window as any).SCENE_API.updateScene(sceneData);
  }, scene);
}

export async function getScenes(page: Page): Promise<Scene[]> {
  return await page.evaluate(async () => {
    return await (window as any).SCENE_API.getAllScenes({});
  });
}
