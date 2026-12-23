import { expect, Page, test } from '@playwright/test'

import stubs from '../../../integration_tests/mockApis/stubs'
import { resetStubs } from '../../../integration_tests/mockApis/wiremock'
import setupRecordAppointmentAttendanceScenario from '../helpers/appointments/recordAttendance'
import { signIn } from '../helpers/auth'
import { clickButton, clickLink, expectSummaryRow } from '../helpers/govuk'
import verifyPage, { expectPage } from '../helpers/page'

test.beforeEach(async ({ page }) => {
  await resetStubs()
  await stubs.stubSignIn()
  await setupRecordAppointmentAttendanceScenario()
  await signIn(page)
})

const openAppointmentSelection = async (page: Page): Promise<void> => {
  await page.goto('/appointments')
  await verifyPage(page, true)

  await clickLink(page, /Record appointment attendance/)
  await verifyPage(page, true)

  await page.getByRole('radio', { name: /^Today/ }).check()
  await clickButton(page, 'Continue')

  await expectPage(page, 'Find an appointment to record or edit attendance', true)
}

test('a user can clear selected appointments using the keyboard without submitting', async ({ page }) => {
  await openAppointmentSelection(page)

  const form = page.locator('#filter-form')
  const appointments = form.getByRole('table')
  const gym = appointments.getByRole('checkbox', { name: 'Select Gym', exact: true })
  const chaplaincy = appointments.getByRole('checkbox', { name: 'Select Chaplaincy', exact: true })
  const toolbar = form.getByRole('toolbar', { includeHidden: true })
  const clear = toolbar.getByRole('button', { name: 'Clear', exact: true })

  await expect(toolbar).toBeHidden()
  await chaplaincy.focus()
  await page.keyboard.press('Space')
  await expect(chaplaincy).toBeChecked()
  await expect(gym).not.toBeChecked()
  await expect(toolbar).toBeVisible()

  const selectionUrl = page.url()
  await form.evaluate(element => {
    element.addEventListener('submit', () => {
      element.setAttribute('data-submitted', 'true')
    })
  })

  await appointments.getByRole('link').last().focus()
  await page.keyboard.press('Tab')
  await expect(clear).toBeFocused()
  await page.keyboard.press('Enter')

  await expect(appointments.getByRole('checkbox', { checked: true })).toHaveCount(0)
  await expect(toolbar).toBeHidden()
  await expect(gym).toBeFocused()
  await expect(form).not.toHaveAttribute('data-submitted', 'true')
  await expect(page).toHaveURL(selectionUrl)
})

test('a user can record and edit appointment attendance', async ({ page }) => {
  await openAppointmentSelection(page)

  await page.getByRole('checkbox', { name: 'Select Gym' }).check()

  await page.getByRole('checkbox', { name: 'Select Chaplaincy' }).check()

  await clickButton(page, 'Record or edit attendance')

  await expectPage(page, 'Record attendance at 2 appointments', true)

  const adalieRow = page.getByRole('row').filter({ hasText: 'Adalie, Izrmonntas' })

  const augevieveRow = page.getByRole('row').filter({ hasText: 'Augevieve, Uhohew' })

  await adalieRow.getByRole('checkbox').check()
  await augevieveRow.getByRole('checkbox').check()

  await clickButton(page, 'Mark as attended')

  await expectPage(page, 'Attendance recorded', true)

  await expect(page.getByText("You've saved attendance details for 2 attendees")).toBeVisible()

  const existingAttendanceRow = page
    .getByRole('row')
    .filter({ hasText: 'Alfres, Bumahwaju' })
    .filter({ hasText: 'Gym' })

  await clickLink(existingAttendanceRow, /View or edit/)

  await expectPage(page, 'Attendance record for Bumahwaju Alfres', true)

  await expectSummaryRow(page, 'Attendance', 'Attended')
  await expectSummaryRow(page, 'Recorded by', 'jsmith - J. Smith')

  await clickLink(page, /^Change/)

  await expectPage(page, 'Change attendance details for Bumahwaju Alfres', true)

  await page.getByRole('radio', { name: 'No', exact: true }).check()
  await clickButton(page, 'Continue')

  await expectPage(page, 'Non-attendance recorded', true)

  await expect(page.getByText("You've saved details for Bumahwaju Alfres.")).toBeVisible()
})
