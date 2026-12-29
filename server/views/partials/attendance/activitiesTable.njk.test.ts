import * as cheerio from 'cheerio'
import { compile, Template } from 'nunjucks'
import { registerNunjucks } from '../../../nunjucks/nunjucksSetup'

describe('Activities table macro', () => {
  let compiledTemplate: Template

  const njkEnv = registerNunjucks()

  const activity = {
    summary: 'English level 1',
    session: 'AM',
    scheduledInstanceId: 1,
    allowSelection: true,
    attendanceRequired: true,
    startTime: '09:00',
    endTime: '12:00',
    internalLocation: { description: 'Education 1' },
    attendanceSummary: {
      attendees: 1,
      allocations: 1,
      attended: 0,
      notRecorded: 1,
      absences: 0,
    },
  }

  beforeEach(() => {
    const view = `
      {% from "partials/attendance/activitiesTable.njk" import activitiesTable %}
      {{ activitiesTable(activities, activityDate, filterParams, now, isUncancelPage, roles) }}
    `

    compiledTemplate = compile(view, njkEnv)
  })

  const render = (roles: string[] = [], activityDate = new Date('2026-08-22'), activities = [activity]) =>
    cheerio.load(
      compiledTemplate.render({
        activities,
        activityDate,
        filterParams: '',
        now: new Date('2026-08-22'),
        isUncancelPage: false,
        roles,
        user: { externalActivitiesRolledOut: false },
      }),
    )

  it('should count all displayed sessions in the page heading and caption without making every row selectable', () => {
    const $ = cheerio.load(
      njkEnv.render('pages/activities/record-attendance/activities.njk', {
        activityRows: [activity, { ...activity, scheduledInstanceId: 2, allowSelection: false }],
        activityDate: new Date('2026-08-22'),
        now: new Date('2026-08-22'),
        user: { roles: [], externalActivitiesRolledOut: false },
      }),
    )

    expect($('.govuk-heading-s').first().text()).toBe('Showing 2 sessions')
    expect($('caption').text()).toBe('(2) Activity sessions')
    expect($('tbody tr')).toHaveLength(2)
    expect($('tbody input[type="checkbox"][name="selectedInstanceIds"]')).toHaveLength(1)
  })

  it('should not render select all for users without the Activity Hub role', () => {
    const $ = render()

    expect($('#select-all')).toHaveLength(0)
  })

  it('should render select all for Activity Hub users', () => {
    const $ = render(['ROLE_ACTIVITY_HUB'])

    expect($('#select-all')).toHaveLength(1)
  })

  it('should limit finding attendees to mark as not required to one selected activity', () => {
    const $ = render(['ROLE_ACTIVITY_HUB'], new Date('2026-08-23'))

    const action = $('button').filter(
      (_, element) => $(element).text().trim() === 'Find attendees to mark as not required',
    )

    expect(action).toHaveLength(1)
    expect(action.attr('data-max-items')).toBe('1')
  })
})
