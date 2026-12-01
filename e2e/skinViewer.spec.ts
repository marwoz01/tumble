import { visibleSkins } from '../src/scene/skins';
import { expect, openApp, test } from './helpers';

/** The skins a new player can browse, in the order of the skins screen. */
const BROWSABLE = visibleSkins([]);

test('the skin viewer turns the block, goes through the skins and returns to the shop', async ({ page }) => {
  await openApp(page);
  await page.getByRole('button', { name: 'Skórki' }).click();
  await page.getByRole('button', { name: 'Obejrzyj skórkę' }).click();

  const name = page.getByTestId('viewer-name');
  await expect(name).toHaveText('Klasyczny');
  await expect(page.getByText(`1/${BROWSABLE.length}`, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Założona' })).toBeDisabled();

  // Turn the block with a drag (and a flick).
  const stage = await page.getByTestId('skin-stage').boundingBox();
  if (!stage) throw new Error('no stage');
  const cx = stage.x + stage.width / 2;
  const cy = stage.y + stage.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 120, cy + 20, { steps: 8 });
  await page.mouse.up();

  // The arrows go through the skins, wrapping around at both ends.
  await page.getByRole('button', { name: 'Następna skórka' }).click();
  await expect(name).toHaveText('Miętowy');
  await expect(page.getByRole('button', { name: /Brakuje/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Poprzednia skórka' }).click();
  await page.getByRole('button', { name: 'Poprzednia skórka' }).click();
  const last = BROWSABLE.at(-1);
  if (!last) throw new Error('no skins');
  await expect(name).toHaveText(last.name.pl);

  // Back in the shop, the last skin viewed is the one previewed.
  await page.getByRole('button', { name: 'Wróć' }).click();
  await expect(page.getByRole('heading').getByText('Skórki', { exact: true })).toBeVisible();
  await expect(page.getByTestId('preview-name')).toHaveText(last.name.pl);
});
