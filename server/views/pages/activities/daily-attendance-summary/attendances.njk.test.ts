import * as cheerio from 'cheerio'
import { compile, Template } from 'nunjucks'
import fs from 'fs'

import { registerNunjucks } from '../../../../nunjucks/nunjucksSetup'

const view = fs.readFileSync('server/views/pages/activities/daily-attendance-summary/attendances.njk')

describe('Views - Daily attendance summary - Attendances', () => {
  let compiledTemplate: Template

  const njkEnv = registerNunjucks()

  beforeEach(() => {
    compiledTemplate = compile(view.toString(), njkEnv)
  })

  it('should render the outside activity category without the activity type filters', () => {
    const $ = cheerio.load(
      compiledTemplate.render({
        status: 'Absences',
        activityDate: new Date('2026-08-17'),
        now: new Date('2026-08-17T12:00:00'),
        absenceReasons: [],
        uniqueCategories: [{ value: 'SAA_ROTL', text: 'Outside activity' }],
        attendees: [],
        showRefusalsLink: false,
        csrfToken: 'csrf',
        tier: null,

        attendanceSummaryJourney: {
          absenceReasonFilters: [],
          payFilters: [],
          categoryFilters: ['SAA_ROTL'],
          searchTerm: '',
        },

        user: {
          activeCaseLoadId: 'MDI',
          externalActivitiesRolledOut: true,
        },

        AbsencePayFilter: {
          ANY_PAY: 'ANY_PAY',
          NO_PAY: 'NO_PAY',
        },

        EventTier: {
          TIER_1: 'TIER_1',
          TIER_2: 'TIER_2',
          FOUNDATION: 'FOUNDATION',
        },
      }),
    )

    expect($('input[name="activityTypeFilters"]')).toHaveLength(0)
    expect($('input[name="categoryFilters"][value="SAA_ROTL"]')).toHaveLength(1)
    expect($('label').text()).toContain('Outside activity')
  })

  it.each([
    ['Attended', '0 attended'],
    ['NotAttended', '0 not attended yet'],
    ['Absences', '0 absences'],
  ])('should caption the %s table with its count and sorting instructions', (status, heading) => {
    const $ = cheerio.load(
      compiledTemplate.render({
        status,
        activityDate: new Date('2026-08-17'),
        now: new Date('2026-08-17T12:00:00'),
        attendees: [],
        attendanceSummaryJourney: { payFilters: [] },
      }),
    )

    const captions = $('[data-qa="attendance-table"] > caption')
    expect(captions).toHaveLength(4)
    captions.each((_, caption) => {
      expect($(caption).children('h2').text()).toBe(heading)
      expect($(caption).children('span.govuk-visually-hidden').text().trim()).toBe(
        '(column headers with buttons are sortable).',
      )
    })
  })
})
