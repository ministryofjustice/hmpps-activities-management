import * as cheerio from 'cheerio'
import { compile, Template } from 'nunjucks'
import fs from 'fs'
import { format, startOfToday } from 'date-fns'
import { registerNunjucks } from '../../../../nunjucks/nunjucksSetup'
import attendanceListCancelledContext from '../../../fixtures/pages/record-attendance/attendance-list-cancelled.json'
import attendanceListContext from '../../../fixtures/pages/record-attendance/attendance-list.json'
import attendanceListNotEditableContext from '../../../fixtures/pages/record-attendance/attendance-list-not-editable.json'
import { UserDetails } from '../../../../@types/manageUsersApiImport/types'

const snippet = fs.readFileSync('server/views/pages/activities/record-attendance/attendance-list-single.njk')

const today = format(startOfToday(), 'yyyy-MM-dd')

describe('Views - Attendance list', () => {
  let compiledTemplate: Template

  const njkEnv = registerNunjucks()

  beforeEach(() => {
    attendanceListContext.instance.date = today
    attendanceListContext.instance.isAmendable = true
    attendanceListCancelledContext.instance.date = today
    compiledTemplate = compile(snippet.toString(), njkEnv)
  })

  it('should be able to mark attendance of session', () => {
    const $ = cheerio.load(compiledTemplate.render(attendanceListContext))
    expect($('input[name="selectedAttendances"]')).toHaveLength(2)
  })

  it.each(['single', 'multiple'])('should label the actions column on the %s activity attendance list', view => {
    const context = structuredClone(attendanceListContext)
    const [recorded, unrecorded] = context.attendance
    unrecorded.attendance.attendanceHistory = []

    const $ = cheerio.load(
      njkEnv.render(`pages/activities/record-attendance/attendance-list-${view}.njk`, {
        ...context,
        attendance: [recorded, unrecorded],
        attendanceRows: [recorded, unrecorded].map(row => ({ ...row, instance: context.instance })),
        recordAttendanceJourney: { activityDate: today },
        selectedSessions: ['AM'],
        numActivities: 1,
      }),
    )

    const headers = $('#attendanceList thead th')
    expect(headers.filter('[colspan]')).toHaveLength(0)
    expect(headers.last().children('.govuk-visually-hidden').text()).toBe('Actions')

    const rows = $('#attendanceList tbody tr')
    expect(rows).toHaveLength(2)
    rows.each((_, row) => {
      expect($(row).children('td')).toHaveLength(headers.length)
    })
    expect(rows.find('td:last-child > a[href$="attendance-details/11"]')).toHaveLength(1)
    expect(rows.find('td:last-child > span.govuk-visually-hidden').text()).toBe(
      'View or edit available once attendance is recorded',
    )
  })

  it('should not be able to mark attendance not WAITING', () => {
    const $ = cheerio.load(compiledTemplate.render(attendanceListContext))
    expect($('input[name="selectedAttendances"][value="2-G9584VP"]')).toHaveLength(0)
  })

  it('should not be able to mark attendance `WAITING` but not `editable`', () => {
    const $ = cheerio.load(compiledTemplate.render(attendanceListNotEditableContext))
    expect($('input[name="selectedAttendances"][value="2-G9584VP"]')).toHaveLength(0)
  })

  it('should not be able to mark attendance of cancelled session', () => {
    const $ = cheerio.load(
      compiledTemplate.render({
        instance: attendanceListCancelledContext.instance,
        userMap: new Map([['joebloggs', { name: 'Joe Bloggs' }]]) as unknown as Map<string, UserDetails>,
      }),
    )
    expect($('input[name="selectedAttendances"]')).toHaveLength(0)
  })

  it('should allow an amendable session to be cancelled', () => {
    const $ = cheerio.load(compiledTemplate.render(attendanceListContext))

    expect($('a[href="cancel"]:contains("Cancel this session")')).toHaveLength(1)
  })

  it('should not be able to cancel session a when instance.isAmendable is flagged false', () => {
    attendanceListContext.instance.isAmendable = false
    const $ = cheerio.load(compiledTemplate.render(attendanceListContext))
    expect($('a[href="cancel"]')).toHaveLength(0)
  })

  it('should display cancellation details and actions for a cancelled session', () => {
    const instance = {
      ...attendanceListCancelledContext.instance,
      cancelledBy: 'USER1',
      cancelledTime: '2023-02-02T10:15:23',
      cancelledReason: 'Location unavailable',
      comment: 'this is a comment',
      isAmendable: true,
    }

    const userMap = new Map([
      [
        'USER1',
        {
          username: 'USER1',
          name: 'John Smith',
        } as UserDetails,
      ],
    ])

    const $ = cheerio.load(
      compiledTemplate.render({
        instance,
        userMap,
      }),
    )

    const notification = $('.govuk-notification-banner')
    const notificationText = notification.text().replace(/\s+/g, ' ').trim()

    expect(notification.find('.govuk-notification-banner__heading').text().trim()).toBe('Session cancelled')

    expect(notificationText).toContain(
      'This activity session has been cancelled by USER1 - J. Smith on Thursday, 2 February 2023',
    )

    expect(notificationText).toContain('Location unavailable - this is a comment')

    expect(notification.find('a:contains("View or edit cancellation")')).toHaveLength(1)
    expect(notification.find('a:contains("uncancel this session")')).toHaveLength(1)
  })

  it('should display Employer-paid tag when outside work flag is set', () => {
    attendanceListContext.isPayable = false
    attendanceListContext.instance.activitySchedule.activity.outsideWork = true
    attendanceListContext.user.externalActivitiesRolledOut = true

    const $ = cheerio.load(compiledTemplate.render(attendanceListContext))
    expect($('strong:contains("Employer-paid")')).toHaveLength(1)
  })

  it('should treat attendance as not required when the activity does not require attendance', () => {
    const context = structuredClone(attendanceListContext)
    context.instance.activitySchedule.activity.attendanceRequired = false

    const $ = cheerio.load(compiledTemplate.render(context))
    const attendanceCells = $('[data-qa="attendance"]')

    expect(attendanceCells).toHaveLength(context.attendance.length)

    attendanceCells.each((_, element) => {
      expect($(element).text()).toContain('Not required')
    })

    expect($('input[name="selectedAttendances"]')).toHaveLength(0)
    expect($('h2.govuk-heading-m').next('ul.govuk-list')).toHaveLength(0)
  })
})

describe('Views - Attendance list for multiple sessions', () => {
  const njkEnv = registerNunjucks()

  it.each([
    ['Gardens', 'Gardens'],
    [undefined, '3 activity sessions'],
  ])('renders the activity name or session count with both captions inside the heading', (activityName, title) => {
    const $ = cheerio.load(
      njkEnv.render('pages/activities/record-attendance/attendance-list-multiple.njk', {
        recordAttendanceJourney: { activityDate: '2023-02-02' },
        selectedDate: '2023-02-02',
        selectedSessions: ['AM', 'PM', 'ED'],
        selectedTimePeriods: ['AM', 'PM'],
        activityName,
        sessionCount: 3,
        attendanceRows: [],
        attendanceSummary: { attendanceCount: 0 },
      }),
    )

    const heading = $('h1.govuk-heading-xl.govuk-\\!-margin-bottom-4')
    expect(heading).toHaveLength(1)
    expect(heading.children('.govuk-caption-l')).toHaveLength(2)
    expect(heading.find('.govuk-visually-hidden').text()).toBe('for')
    expect(heading.text().replace(/\s+/g, ' ').trim()).toBe(
      `Record activity attendance for ${title} Thursday, 2 February 2023 – AM and PM`,
    )
  })
})

describe('Views - Attendance by residential location', () => {
  it('uses the location name without repeating the attendance caption', () => {
    const $ = cheerio.load(
      registerNunjucks().render(
        'pages/activities/record-attendance/attend-all/select-people-by-residential-location.njk',
        {
          location: { name: 'Houseblock 1', children: [] },
          activityDate: '2023-02-02',
          timePeriodFilter: 'AM',
          attendanceRows: [],
          user: { roles: ['ROLE_ACTIVITY_HUB'] },
        },
      ),
    )

    expect($('h1').text().replace(/\s+/g, ' ').trim()).toBe(
      'Record activity attendance for Houseblock 1 Thursday, 2 February 2023 - AM',
    )
  })
})
