import * as cheerio from 'cheerio'
import { compile } from 'nunjucks'
import { registerNunjucks } from '../../../../nunjucks/nunjucksSetup'

describe('Views - Prisoner allocation dashboard - waitlists and applications', () => {
  const compiledTemplate = compile(
    `
      {% from "govuk/components/button/macro.njk" import govukButton %}
      {% from "govuk/components/table/macro.njk" import govukTable %}
      {% include "partials/activities/allocation-dashboard/prisonerWaitlistHtml.njk" %}
    `,
    registerNunjucks(),
  )

  it.each(['approved', 'pending', 'rejected', 'withdrawn'])(
    'should group the %s application links in one cell',
    status => {
      const originalUrl = '/activities/prisoner-allocations/A1234BC'
      const $ = cheerio.load(
        compiledTemplate.render({
          prisoner: { firstName: 'Joe', lastName: 'Bloggs' },
          session: { req: { originalUrl, params: { prisonerNumber: 'A1234BC' } } },
          [`${status}Applications`]: [
            {
              id: 1,
              activityId: 2,
              scheduleId: 3,
              activity: { activityName: 'Barbering' },
              requestedDate: '2026-06-01',
            },
          ],
        }),
      )

      expect($('thead th')).toHaveLength(4)
      expect($('thead th:last-child > .govuk-visually-hidden').text()).toBe('Actions')
      expect($('tbody td')).toHaveLength(4)

      const actions = $(
        'tbody td:last-child > ul.govuk-summary-list__actions-list > li.govuk-summary-list__actions-list-item > a',
      )
      const expectedHrefs = [
        '/activities/allocation-dashboard/2#waitlist-tab',
        `/activities/waitlist/view-and-edit/1/view?journeyEntry=${originalUrl}#prisoner-waitlist-tab`,
      ]
      if (status === 'approved') {
        expectedHrefs.push('/activities/allocations/create/prisoner/A1234BC?scheduleId=3')
      }
      expect(actions.map((_, link) => $(link).attr('href')).get()).toEqual(expectedHrefs)
    },
  )
})
