// CLAUDE.md Step 5 smoke test: play a full Classic run start to game-over with no console
// errors, then land on the results screen.
import { expect, test } from '@playwright/test';

test('a full Classic run reaches the results screen with no console errors', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));

  // ?debug=fill drops only tier-5 motes so the board overflows within a minute.
  await page.goto('/?debug=fill');
  await expect(page.getByTestId('best-score')).toBeVisible();
  await page.getByTestId('play-classic').click();
  const canvas = page.locator('canvas').first();
  await expect(canvas).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('warming-up')).toBeHidden({ timeout: 30_000 });

  const box = (await canvas.boundingBox())!;
  // One centre column: the all-tier-5 bag consolidates into a tower that overflows within
  // ~120 accepted drops. Drive drops off the sim's own cooldown gate (canDrop) rather than a
  // wall-clock cadence so the test stays robust when the CPU-rendered browser runs slowly.
  const x = box.x + box.width * 0.5;
  const y = box.y + box.height * 0.5;
  const deadline = Date.now() + 130_000;
  let drops = 0;
  while (Date.now() < deadline) {
    const st = await page.evaluate(() => {
      const g = window.__smoosh!.game.getState();
      return { over: g.gameOver, canDrop: g.canDrop };
    });
    if (st.over) break;
    if (!st.canDrop) {
      await page.waitForTimeout(40);
      continue;
    }
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 2, y);
    await page.mouse.up();
    drops++;
    await page.waitForTimeout(60);
  }
  expect(drops).toBeGreaterThan(20);
  await expect(page.getByTestId('results-title')).toBeVisible();
  const score = Number(await page.getByTestId('final-score').textContent());
  expect(score).toBeGreaterThan(0);
  expect(errors, errors.join('\n')).toEqual([]);

  // Share falls back to a PNG download where the Web Share API is unavailable.
  const download = page.waitForEvent('download', { timeout: 20_000 });
  await page.getByTestId('share').click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  // The card is also shown in-page (for hosts that block downloads); dismiss it.
  await expect(page.getByTestId('share-preview')).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();

  // Play again starts a fresh run.
  await page.getByTestId('results-primary').click();
  await expect(page.getByTestId('results-title')).toBeHidden();
  await expect(page.locator('canvas').first()).toBeVisible();
});

test('a Daily Glow run counts toward today and the days played', async ({ page }) => {
  test.setTimeout(150_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  // ?debug=fill (all tier-5 drops) overflows the box quickly, as in the Classic smoke test.
  await page.goto('/?debug=fill');
  await expect(page.getByTestId('play-daily')).toContainText('new today');
  await expect(page.getByTestId('days-played')).toHaveCount(0);
  await page.getByTestId('play-daily').click();
  await expect(page.getByTestId('daily-strip')).toContainText('Daily Glow');
  const canvas = page.locator('canvas').first();
  await expect(page.getByTestId('warming-up')).toBeHidden({ timeout: 30_000 });
  const box = (await canvas.boundingBox())!;
  const x = box.x + box.width * 0.5;
  const y = box.y + box.height * 0.5;
  const deadline = Date.now() + 130_000;
  while (Date.now() < deadline) {
    const st = await page.evaluate(() => {
      const g = window.__smoosh!.game.getState();
      return { over: g.gameOver, canDrop: g.canDrop };
    });
    if (st.over) break;
    if (!st.canDrop) {
      await page.waitForTimeout(40);
      continue;
    }
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 2, y);
    await page.mouse.up();
    await page.waitForTimeout(60);
  }
  await expect(page.getByTestId('results-title')).toHaveText("Today's best glow!");
  await expect(page.getByTestId('daily-summary')).toContainText('played on 1 day');
  expect(errors, errors.join('\n')).toEqual([]);
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(page.getByTestId('play-daily')).toContainText("today's best");
  await expect(page.getByTestId('days-played')).toContainText('1 day');
});
