import { test, expect } from '@playwright/test'
import type { State } from '../../src/store/state'
import Player from '../../src/services/enum/Player'

for (const { resourceTrack, silver } of [
  { resourceTrack: 5, silver: 0 },
  { resourceTrack: 4, silver: 1 }
]) {
  test(`Caliph consolation triggers sixth track benefit from position ${resourceTrack + 1}`, async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Play Game' }).click()
    await page.getByRole('button', { name: 'Setup AI' }).click()
    await page.getByRole('button', { name: 'Start Game' }).click()

    await page.evaluate(({ resourceTrack, player }) => {
      const key = '@brdgm/south-tigris-scholars-solo-helper.state'
      const saved = localStorage.getItem(key)
      if (!saved) {
        throw new Error('Game state not found')
      }
      const state: State = JSON.parse(saved)
      if (!state.setup.initialCardDeck) {
        throw new Error('Initial card deck not found')
      }
      state.turns = [{
        turn: 0,
        player,
        botPersistence: {
          cardDeck: state.setup.initialCardDeck,
          botResources: { resourceTrack, resourceTrackBenefitsClaimed: 5, diceSum: 1 }
        }
      }]
      localStorage.setItem(key, JSON.stringify(state))
    }, { resourceTrack, player: Player.BOT })
    await page.reload()

    await page.locator('#inputSilverValue').fill(String(silver))
    const benefit = page.locator('.actionItem .cost.researchMarker')
    await expect(benefit).toHaveCount(0)
    await page.getByRole('button', { name: 'Caliph Card' }).click()
    await page.locator('#caliphCardModal input[type="checkbox"]').nth(4).check()
    await page.locator('#caliphCardModal').getByRole('button', { name: 'Apply' }).click()
    await expect(benefit).toBeVisible()

    await page.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.locator('.sidebar .metric').nth(2)).toHaveText('6')
    const resources = await page.evaluate(() => {
      const saved = localStorage.getItem('@brdgm/south-tigris-scholars-solo-helper.state')
      if (!saved) {
        throw new Error('Game state not found')
      }
      const state: State = JSON.parse(saved)
      return state.turns.at(-1)?.botPersistence.botResources
    })
    expect(resources?.resourceTrack).toBe(0)
    expect(resources?.resourceTrackBenefitsClaimed).toBe(6)
  })
}
