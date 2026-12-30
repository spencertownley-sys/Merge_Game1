// CLAUDE.md Step 9 E2E: complete a Journey level (level 1: reach tier 4), see stars, and
// find level 2 unlocked on the map afterwards.
import { expect, test } from '@playwright/test';

test('completing Journey level 1 awards stars and unlocks level 2', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Journey' }).click();
  // First visit plays the intro story; step through it once, then skip the rest.
  await expect(page.getByTestId('intro-cutscene')).toBeVisible();
  await expect(page.getByTestId('intro-text')).toContainText('Skylight');
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('intro-text')).toContainText('cracked');
  await page.getByTestId('intro-skip').click();
  await expect(page.getByTestId('intro-cutscene')).toBeHidden();
  await expect(page.getByTestId('journey-map')).toBeVisible();
  await expect(page.getByTestId('level-2')).toBeDisabled();
  await page.getByTestId('level-1').click();
  await page.getByTestId('start-level').click();

  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('warming-up')).toBeHidden({ timeout: 30_000 });
  await expect(page.getByTestId('goal-strip')).toBeVisible();

  const box = (await canvas.boundingBox())!;
  const deadline = Date.now() + 110_000;
  let i = 0;
  while (Date.now() < deadline) {
    if (await page.getByTestId('results-title').isVisible()) break;
    // Alternate around the centre so same-tier motes meet.
    const x = box.x + box.width * (0.5 + 0.08 * ((i % 3) - 1));
    const y = box.y + box.height * 0.5;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 2, y);
    await page.mouse.up();
    i++;
    await page.waitForTimeout(470);
  }
  await expect(page.getByTestId('results-title')).toHaveText('Light restored!');
  await expect(page.getByTestId('results-primary')).toHaveText('Next level');
  expect(errors, errors.join('\n')).toEqual([]);

  // Back on the map, level 2 is now playable and level 1 shows stars.
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByTestId('journey-map')).toBeVisible();
  await expect(page.getByTestId('intro-cutscene')).toBeHidden(); // the story only plays once
  await expect(page.getByTestId('level-2')).toBeEnabled();
  await expect(page.getByTestId('level-1')).toContainText('★');
});

test('the ?story=1 link opens straight into the intro story, even after it was seen', async ({
  page,
}) => {
  for (let visit = 0; visit < 2; visit++) {
    await page.goto('/?story=1');
    await expect(page.getByTestId('intro-cutscene')).toBeVisible();
    await expect(page.getByTestId('intro-text')).toContainText('Skylight');
    await page.getByTestId('intro-skip').click();
    await expect(page.getByTestId('journey-map')).toBeVisible();
    expect(new URL(page.url()).searchParams.has('story')).toBe(false);
  }
  // A reload after the story lands on the map, not back in the story.
  await page.reload();
  await expect(page.getByTestId('intro-cutscene')).toBeHidden();
});

test("a land story link plays that land's arrival story with Wick", async ({ page }) => {
  await page.goto('/?story=mistvale-marsh');
  // A first-time visitor sees the opening first; skipping it moves on to the land's story.
  await page.getByTestId('intro-skip').click();
  await expect(page.getByTestId('intro-cutscene')).toBeVisible();
  await expect(page.getByTestId('intro-text')).toContainText('Mistvale Marsh');
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('intro-text')).toContainText('fog hides which mote comes next');
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('intro-next')).toHaveAttribute('aria-label', 'Into the fog');
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('intro-cutscene')).toBeHidden();
  await expect(page.getByTestId('journey-map')).toBeVisible();
  expect(new URL(page.url()).searchParams.has('story')).toBe(false);
});

test('the ?story=finale link plays the ending and returns to the map', async ({ page }) => {
  await page.goto('/?story=finale');
  // A first-time visitor sees the opening first; skipping it moves on to the finale.
  await page.getByTestId('intro-skip').click();
  await expect(page.getByTestId('intro-cutscene')).toBeVisible();
  await expect(page.getByTestId('intro-text')).toContainText('Skylight shines again');
  await page.getByTestId('intro-next').click();
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('intro-next')).toHaveAttribute('aria-label', 'The end');
  await page.getByTestId('intro-next').click();
  await expect(page.getByTestId('intro-cutscene')).toBeHidden();
  await expect(page.getByTestId('journey-map')).toBeVisible();
  // Not won yet, so the map does not offer the finale on its own.
  await expect(page.getByTestId('watch-finale')).toHaveCount(0);
});

test('Starlight remixes stay locked until the Journey is finished, then open with their story', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Journey' }).click();
  await page.getByTestId('intro-skip').click();
  await page.getByTestId('view-starlight').click();
  await expect(page.getByTestId('starlight-locked')).toBeVisible();
  await expect(page.getByTestId('level-1001')).toHaveCount(0);

  // Finish the Journey (as saved progress) and come back.
  await page.evaluate(async () => {
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open('merge-game');
      open.onsuccess = () => {
        const tx = open.result.transaction(['journeyProgress', 'settings'], 'readwrite');
        for (let id = 1; id <= 41; id++)
          tx.objectStore('journeyProgress').put({ levelId: id, stars: 1, bestScore: 1 });
        tx.objectStore('settings').put({ key: 'finaleSeen', value: true });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      };
      open.onerror = () => reject(open.error);
    });
  });
  await page.reload();
  await page.getByRole('button', { name: 'Journey' }).click();
  await page.getByTestId('view-starlight').click();
  await expect(page.getByTestId('intro-text')).toContainText('starlight');
  await page.getByTestId('intro-skip').click();
  await expect(page.getByTestId('twist-sunmeadow-hollow')).toContainText('Fog');
  await expect(page.getByTestId('level-1002')).toBeDisabled();
  await page.getByTestId('level-1001').click();
  await expect(page.getByRole('dialog')).toContainText('Starlight Fog');
  await expect(page.getByRole('dialog')).toContainText('✦1. First Light');
});
