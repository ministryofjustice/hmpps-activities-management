import { expect, test } from '@playwright/test'

import stubs from '../../../../integration_tests/mockApis/stubs'
import { resetStubs } from '../../../../integration_tests/mockApis/wiremock'

import setupOutsideMovementList, {
  setupUnlockList,
} from '../../helpers/activities/unlockAndMovementLists/unlockAndMovementLists'
import { signInEAEnabled } from '../../helpers/auth'
import { clickButton, clickLink } from '../../helpers/govuk'
import { expectPage } from '../../helpers/page'

test.beforeEach(async () => {
  await resetStubs()
  await stubs.stubSignIn()
})

test('unlock list event details fit their cell at narrow widths without changing the print columns', async ({
  page,
}) => {
  const eventName = 'VideoLinkAppointmentWithAVeryLongReferenceNumber1234567890'
  await setupUnlockList(eventName)
  await signInEAEnabled(page)
  await page.goto('/activities/unlock-list')
  await clickLink(page.locator('[data-qa="create-unlock-lists"]'), 'Create unlock lists')
  await page.getByRole('radio', { name: /^Today/ }).check()
  await page.getByRole('radio', { name: 'AM (morning)' }).check()
  await page.getByRole('radio', { name: 'Houseblock 1', exact: true }).check()
  await clickButton(page, 'Continue')
  await expectPage(page, 'Houseblock 1 - Unlock list', false)

  await page.setViewportSize({ width: 320, height: 900 })
  const table = page.getByRole('table', { name: 'Prisoners' })
  const event = table.getByRole('link', { name: new RegExp(eventName) })
  await expect
    .poll(() =>
      event.evaluate(link => {
        const cell = link.closest('td').getBoundingClientRect()
        const bounds = link.getBoundingClientRect()
        const textRange = link.ownerDocument.createRange()
        textRange.selectNodeContents(link.firstChild)

        return {
          wraps: textRange.getClientRects().length > 1,
          fits: bounds.left >= cell.left && bounds.right <= cell.right,
        }
      }),
    )
    .toEqual({ wraps: true, fits: true })
  await expect(table.getByRole('columnheader', { name: 'Refused' })).toBeHidden()

  await page.emulateMedia({ media: 'print' })
  await Promise.all(
    ['Refused', 'Rest in Cell', 'Unlocked'].map(name =>
      expect(table.getByRole('columnheader', { name })).toBeVisible(),
    ),
  )
})

test('a user can view the outside movement list', async ({ page }) => {
  await setupOutsideMovementList()
  await signInEAEnabled(page)

  await page.goto('/activities/unlock-list')

  await expectPage(page, 'Manage unlock and movement lists', false)

  await clickLink(page.locator('[data-qa="create-movement-lists"]'), 'Create movement lists')

  await expectPage(page, 'Choose movement list details', false)

  await page
    .getByRole('radio', {
      name: /^Today/,
    })
    .check()

  await page
    .getByRole('radio', {
      name: 'AM (morning)',
    })
    .check()

  await clickButton(page, 'Continue')

  await expectPage(page, 'Locations people are going to in this session', false)

  const outsideLocations = page.locator('[data-qa="outside-locations"]')

  await expect(outsideLocations).toContainText('Outside locations')

  await clickLink(outsideLocations, 'View movement list')

  await expect(
    page.getByRole('heading', {
      name: 'Outside - movement list',
    }),
  ).toBeVisible()

  await expect(page.locator('[data-qa="people-count"]')).toContainText('2 people going out')

  const movementTable = page.locator('[data-qa="location-prisoner-events"]')

  await expect(movementTable.getByRole('row')).toHaveCount(4)

  await expect(movementTable).toContainText('Paid work')

  await expect(movementTable).toContainText('Sentence or resettlement plan ROTL')

  await expect(movementTable).toContainText('Outside')

  await expect(movementTable).toContainText('Cancelled')
})
