import * as cheerio from 'cheerio'
import { registerNunjucks } from '../../../../nunjucks/nunjucksSetup'

describe('Views - Record attendance - Absence reasons', () => {
  const njkEnv = registerNunjucks()

  it.each(['not-attended-reason', 'not-attended-reason-multiple', 'attend-all/multiple-not-attended-reason'])(
    'should group each conditional radio question in %s',
    view => {
      const prisoner = {
        firstName: 'Joe',
        lastName: 'Bloggs',
        prisonerNumber: 'A1234BC',
        activityName: 'Barbering',
        session: 'AM',
        isPayable: true,
        instances: [{ id: 1 }],
      }

      const $ = cheerio.load(
        njkEnv.render(`pages/activities/record-attendance/${view}.njk`, {
          rows: [prisoner],
          attendanceDetails: [prisoner],
          notAttendedReasons: [
            { code: 'REST', description: 'Rest day' },
            { code: 'SICK', description: 'Sick' },
            { code: 'OTHER', description: 'Other', captureOtherText: true },
          ],
        }),
      )

      const followUps = [
        { reason: 'REST', field: 'restPay', question: 'Should they be paid?' },
        { reason: 'SICK', field: 'sickPay', question: 'Should they be paid?' },
        { reason: 'OTHER', field: 'otherAbsencePay', question: 'Was the absence acceptable?' },
      ]

      for (const { reason, field, question } of followUps) {
        const conditionalId = $(`input[name="notAttendedData[0][notAttendedReason]"][value="${reason}"]`).attr(
          'data-aria-controls',
        )
        const radios = $(`#${conditionalId} input[type="radio"][name="notAttendedData[0][${field}]"]`)

        expect(radios).toHaveLength(2)
        const fieldsets = radios.closest('fieldset')
        expect(fieldsets).toHaveLength(1)
        expect(fieldsets.children('legend').text().trim()).toBe(question)
      }
    },
  )
})
