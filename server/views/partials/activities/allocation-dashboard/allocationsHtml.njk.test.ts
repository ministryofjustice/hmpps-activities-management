import * as cheerio from 'cheerio'
import { compile, Template } from 'nunjucks'
import { registerNunjucks } from '../../../../nunjucks/nunjucksSetup'

describe('Views - Prisoner allocation dashboard - allocations', () => {
  let compiledTemplate: Template

  const njkEnv = registerNunjucks()

  beforeEach(() => {
    const view = `
      {% from "govuk/components/button/macro.njk" import govukButton %}
      {% from "govuk/components/table/macro.njk" import govukTable %}
      {% include "partials/activities/allocation-dashboard/allocationsHtml.njk" %}
    `

    compiledTemplate = compile(view, njkEnv)
  })

  const baseContext = {
    prisoner: {
      prisonerNumber: 'A1234BC',
      firstName: 'Joe',
      lastName: 'Bloggs',
    },
    session: {
      req: {
        params: {
          prisonerNumber: 'A1234BC',
        },
      },
    },
    allocationsData: [],
    activeAllocationIdsForSuspending: [],
    prisonerUrl: '',
  }

  it.each([
    [null, '/activities/allocations/remove/end-date?allocationIds=1&scheduleId=2'],
    ['2026-07-01', '/activities/allocations/edit/1/remove-end-date-option'],
  ])('should group the allocation links in one cell with an end date of %s', (endDate, removeHref) => {
    const $ = cheerio.load(
      compiledTemplate.render({
        ...baseContext,
        approvedApplications: [],
        pendingApplications: [],
        allocationsData: [{ id: 1, scheduleId: 2, activitySummary: 'Barbering', startDate: '2026-06-01', endDate }],
      }),
    )

    expect($('thead th')).toHaveLength(4)
    expect($('thead th:last-child > .govuk-visually-hidden').text()).toBe('Actions')
    expect($('tbody td')).toHaveLength(4)

    const actions = $(
      'tbody td:last-child > ul.govuk-summary-list__actions-list > li.govuk-summary-list__actions-list-item > a',
    )
    expect(actions.map((_, link) => $(link).attr('href')).get()).toEqual(['/activities/allocations/view/1', removeHref])
  })

  it('should label the suspended allocations link column with visually hidden Action text', () => {
    const $ = cheerio.load(
      compiledTemplate.render({
        ...baseContext,
        approvedApplications: [],
        pendingApplications: [],
        allocationsData: [
          {
            id: 1,
            activityId: 2,
            activitySummary: 'Barbering',
            startDate: '2026-06-01',
            plannedSuspension: { plannedStartDate: '2026-06-15', plannedEndDate: null, paid: false },
          },
        ],
      }),
    )

    expect($('[data-qa="suspended-allocations"] thead th:last-child > .govuk-visually-hidden').text()).toBe('Action')
  })

  it.each([
    ['approved', [{ id: 1 }], []],
    ['pending', [], [{ id: 2 }]],
  ])(
    'should link to waitlist allocation when the prisoner has a %s application',
    (_, approvedApplications, pendingApplications) => {
      const $ = cheerio.load(
        compiledTemplate.render({
          ...baseContext,
          approvedApplications,
          pendingApplications,
        }),
      )

      const allocateButton = $('a.govuk-button').filter(
        (_index, element) => $(element).text().trim() === 'Allocate to an activity',
      )

      expect(allocateButton.attr('href')).toBe('/activities/prisoner-allocations/allocate/A1234BC/waitlist-allocation')
    },
  )

  it('should link to activity search when the prisoner has no approved or pending applications', () => {
    const $ = cheerio.load(
      compiledTemplate.render({
        ...baseContext,
        approvedApplications: [],
        pendingApplications: [],
      }),
    )

    const allocateButton = $('a.govuk-button').filter(
      (_, element) => $(element).text().trim() === 'Allocate to an activity',
    )

    expect(allocateButton.attr('href')).toBe('/activities/prisoner-allocations/A1234BC/select-activity')
  })
})
