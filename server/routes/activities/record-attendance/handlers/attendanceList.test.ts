import { Request, Response } from 'express'
import { when } from 'jest-when'
import { format, startOfYesterday, subDays } from 'date-fns'
import ActivitiesService from '../../../../services/activitiesService'
import {
  PrisonerScheduledEvents,
  ScheduledActivity,
  ScheduledAttendee,
  ScheduledEvent,
} from '../../../../@types/activitiesAPI/types'
import PrisonService from '../../../../services/prisonService'
import AttendanceListRoutes, { ScheduledInstanceAttendance } from './attendanceList'
import { Prisoner } from '../../../../@types/prisonerOffenderSearchImport/types'
import { toDateString } from '../../../../utils/utils'
import { AppointmentFrequency } from '../../../../@types/appointments'
import UserService from '../../../../services/userService'
import atLeast from '../../../../../jest.setup'
import { UserDetails } from '../../../../@types/manageUsersApiImport/types'
import TimeSlot from '../../../../enum/timeSlot'

jest.mock('../../../../services/activitiesService')
jest.mock('../../../../services/prisonService')
jest.mock('../../../../services/userService')

const activitiesService = new ActivitiesService(null)
const prisonService = new PrisonService(null, null, null)
const userService = new UserService(null)

describe('Route Handlers - Attendance List', () => {
  const handler = new AttendanceListRoutes(activitiesService, prisonService, userService)
  const today = format(new Date(), 'yyyy-MM-dd')

  let req: Request
  let res: Response

  const prisoners = [
    {
      prisonerNumber: 'ABC123',
      firstName: 'Joe',
      lastName: 'Bloggs',
      cellLocation: 'MDI-1-001',
      alerts: [{ alertCode: 'HA' }, { alertCode: 'XCU' }],
      category: 'A',
    },
    {
      prisonerNumber: 'ABC321',
      firstName: 'Alan',
      lastName: 'Key',
      cellLocation: 'MDI-1-002',
      alerts: [],
      category: 'A',
    },
    {
      prisonerNumber: 'ZXY123',
      firstName: 'Mr',
      lastName: 'Blobby',
      cellLocation: 'MDI-1-003',
      alerts: [],
      category: 'A',
    },
  ] as Prisoner[]

  const sameActivityEvent: ScheduledEvent = {
    autoSuspended: false,
    cancelled: false,
    inCell: false,
    offWing: false,
    onWing: false,
    outsidePrison: false,
    priority: 0,
    suspended: false,
    scheduledInstanceId: 1,
    eventType: 'ACTIVITY',
    eventSource: 'SAA',
    summary: 'Maths',
    startTime: '10:00',
    endTime: '11:00',
    prisonerNumber: 'ABC123',
    paidActivity: true,
    issuePayment: true,
    attendanceStatus: 'COMPLETED',
    attendanceReasonCode: 'ATTENDED',
  }

  const otherActivityEvent: ScheduledEvent = {
    autoSuspended: false,
    cancelled: false,
    inCell: false,
    offWing: false,
    onWing: false,
    outsidePrison: false,
    priority: 0,
    suspended: false,
    scheduledInstanceId: 2,
    eventType: 'ACTIVITY',
    eventSource: 'SAA',
    summary: 'English',
    startTime: '10:00',
    endTime: '11:00',
    prisonerNumber: 'ABC123',
    paidActivity: true,
    issuePayment: true,
    attendanceStatus: 'COMPLETED',
    attendanceReasonCode: 'ATTENDED',
  }

  const appointmentEvent = {
    appointmentSeriesId: 2,
    appointmentId: 2,
    appointmentAttendeeId: 2,
    eventType: 'APPOINTMENT',
    eventSource: 'SAA',
    summary: 'Appointment with the guv',
    startTime: '15:00',
    endTime: '16:00',
    prisonerNumber: 'ABC123',
  }

  const courtHearingEvent = {
    eventId: 3,
    eventType: 'COURT_HEARING',
    eventSource: 'NOMIS',
    summary: 'Court hearing',
    startTime: '10:30',
    endTime: '11:00',
    prisonerNumber: 'ABC321',
  }

  const visitEvent = {
    eventId: 4,
    eventType: 'VISIT',
    eventSource: 'NOMIS',
    summary: 'Visit',
    startTime: '10:30',
    endTime: '11:00',
    prisonerNumber: 'ABC123',
  }

  const displayableCancelledAppointment: ScheduledEvent = {
    autoSuspended: false,
    cancelled: true,
    inCell: false,
    offWing: false,
    onWing: false,
    outsidePrison: false,
    priority: 0,
    suspended: false,
    appointmentSeriesId: 3,
    appointmentId: 3,
    appointmentAttendeeId: 2,
    eventType: 'APPOINTMENT',
    eventSource: 'SAA',
    summary: 'Appointment with the guv',
    startTime: '10:30',
    endTime: '11:00',
    prisonerNumber: 'ABC123',
    date: toDateString(subDays(new Date(), 2)),
    appointmentSeriesCancellationStartDate: toDateString(subDays(new Date(), 3)),
    appointmentSeriesFrequency: AppointmentFrequency.DAILY,
    paidActivity: null,
    issuePayment: null,
    attendanceStatus: null,
    attendanceReasonCode: null,
  }

  const appointmentDate = subDays(new Date(), 2)
  const twoDaysBefore = subDays(appointmentDate, 2)

  const expiredCancelledAppointment: ScheduledEvent = {
    autoSuspended: false,
    cancelled: true,
    inCell: false,
    offWing: false,
    onWing: false,
    outsidePrison: false,
    priority: 0,
    suspended: false,
    appointmentSeriesId: 3,
    appointmentId: 3,
    appointmentAttendeeId: 2,
    eventType: 'APPOINTMENT',
    eventSource: 'SAA',
    summary: 'Appointment with the guv',
    startTime: '10:30',
    endTime: '11:00',
    prisonerNumber: 'ABC123',
    date: toDateString(appointmentDate),
    appointmentSeriesCancellationStartDate: toDateString(twoDaysBefore),
    appointmentSeriesFrequency: AppointmentFrequency.DAILY,
    paidActivity: null,
    issuePayment: null,
    attendanceStatus: null,
    attendanceReasonCode: null,
  }

  const adjudicationsEvent = {
    eventId: 5,
    eventType: 'ADJUDICATION_HEARING',
    eventSource: 'NOMIS',
    summary: 'Adujication Hearing',
    startTime: '10:30',
    endTime: '11:00',
    prisonerNumber: 'ABC123',
  }

  const scheduledEvents = {
    activities: [sameActivityEvent, otherActivityEvent],
    appointments: [appointmentEvent, expiredCancelledAppointment, displayableCancelledAppointment],
    courtHearings: [courtHearingEvent],
    visits: [visitEvent],
    adjudications: [adjudicationsEvent],
  } as PrisonerScheduledEvents

  const instanceA = {
    id: 1,
    date: today,
    startTime: '10:00',
    endTime: '11:00',
    timeSlot: TimeSlot.AM,
    activitySchedule: {
      id: 2,
      activity: {
        id: 10,
        summary: 'Maths level 1',
        inCell: false,
        paid: true,
      },
      internalLocation: { description: 'Houseblock 1' },
    },
    attendances: [
      { id: 1001, prisonerNumber: 'ABC123', status: 'WAITING' },
      { id: 1002, prisonerNumber: 'ABC321', status: 'COMPLETED', attendanceReason: { code: 'ATTENDED' } },
      { id: 1003, prisonerNumber: 'ZXY123', status: 'COMPLETED', attendanceReason: { code: 'SICK' } },
    ],
    advanceAttendances: [],
  } as unknown as ScheduledActivity

  const instanceAAttendanceSummary = {
    attendanceCount: 3,
    attended: 1,
    attendedPercentage: '33',
    notAttended: 1,
    notAttendedPercentage: '33',
    notRecorded: 1,
    notRecordedPercentage: '33',
  }

  beforeEach(() => {
    res = {
      locals: {
        user: {
          username: 'joebloggs',
          activeCaseLoadId: 'LEI',
        },
      },
      render: jest.fn(),
      redirectWithSuccess: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response

    req = {
      params: { id: 1 },
      journeyData: {
        recordAttendanceJourney: {},
      },
      body: {},
      query: {},
    } as unknown as Request

    when(activitiesService.getScheduledActivity).calledWith(1, res.locals.user).mockResolvedValue(instanceA)

    when(userService.getUserMap)
      .calledWith(atLeast([null]))
      .mockResolvedValue(new Map([]) as Map<string, UserDetails>)

    when(activitiesService.getAttendees)
      .calledWith(1, res.locals.user)
      .mockResolvedValue([
        { prisonerNumber: 'ABC123' },
        { prisonerNumber: 'ABC321' },
        { prisonerNumber: 'ZXY123' },
      ] as ScheduledAttendee[])

    when(activitiesService.getScheduledEventsForPrisoners)
      .calledWith(expect.any(Date), ['ABC123', 'ABC321', 'ZXY123'], res.locals.user)
      .mockResolvedValue(scheduledEvents)

    when(prisonService.searchInmatesByPrisonerNumbers)
      .calledWith(['ABC123', 'ABC321', 'ZXY123'], res.locals.user)
      .mockResolvedValue(prisoners)
  })

  afterEach(() => {
    jest.resetAllMocks()
  })

  describe('GET', () => {
    const attendance = [
      {
        prisoner: {
          ...prisoners[0],
          alerts: [{ alertCode: 'HA' }],
        },
        attendance: { id: 1001, prisonerNumber: 'ABC123', status: 'WAITING' },
        otherEvents: [otherActivityEvent, displayableCancelledAppointment, visitEvent, adjudicationsEvent],
      },
      {
        prisoner: prisoners[1],
        attendance: { id: 1002, prisonerNumber: 'ABC321', status: 'COMPLETED', attendanceReason: { code: 'ATTENDED' } },
        otherEvents: [courtHearingEvent],
      },
      {
        prisoner: prisoners[2],
        attendance: { id: 1003, prisonerNumber: 'ZXY123', status: 'COMPLETED', attendanceReason: { code: 'SICK' } },
        otherEvents: [],
      },
    ] as unknown as ScheduledInstanceAttendance[]

    it('should render with the expected view when there are no time sessions saved', async () => {
      await handler.GET(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/attendance-list-single', {
        instance: {
          ...instanceA,
          isAmendable: true,
          isInFuture: false,
        },
        attendance,
        attendanceSummary: instanceAAttendanceSummary,
        isPayable: true,
        selectedSessions: [],
      })
    })

    it('should render with the expected view when there are time sessions saved', async () => {
      req.journeyData.recordAttendanceJourney.sessionFilters = ['AM', 'ED']

      await handler.GET(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/attendance-list-single', {
        instance: {
          ...instanceA,
          isAmendable: true,
          isInFuture: false,
        },
        attendance,
        attendanceSummary: instanceAAttendanceSummary,
        isPayable: true,
        selectedSessions: ['AM', 'ED'],
      })
    })

    it("shouldn't be amendable if session is in the past", async () => {
      const activityDate = format(startOfYesterday(), 'yyyy-MM-dd')

      when(activitiesService.getScheduledActivity)
        .calledWith(1, res.locals.user)
        .mockResolvedValue({
          ...instanceA,
          date: activityDate,
        } as ScheduledActivity)

      await handler.GET(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/attendance-list-single', {
        instance: {
          ...instanceA,
          isAmendable: false,
          isInFuture: false,
          date: activityDate,
        },
        attendance,
        attendanceSummary: instanceAAttendanceSummary,
        isPayable: true,
        selectedSessions: [],
      })
    })

    it('Should not clear session data', async () => {
      req.query.mode = 'unknown'
      req.journeyData.recordAttendanceJourney.sessionFilters = ['AM']

      await handler.GET(req, res)

      expect(req.journeyData.recordAttendanceJourney.sessionFilters).toEqual(['AM'])

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/attendance-list-single', {
        instance: {
          ...instanceA,
          isAmendable: true,
          isInFuture: false,
        },
        attendance,
        attendanceSummary: instanceAAttendanceSummary,
        isPayable: true,
        selectedSessions: ['AM'],
      })
    })
  })

  describe('ATTENDED', () => {
    it('should update attendance then redirect to the attendance list page', async () => {
      req.body = {
        selectedAttendances: ['999-1', '999-2'],
      }

      await handler.ATTENDED(req, res)

      expect(activitiesService.updateAttendances).toHaveBeenCalledWith(
        [
          {
            id: 1,
            status: 'COMPLETED',
            attendanceReason: 'ATTENDED',
            issuePayment: true,
            prisonCode: 'LEI',
          },
          {
            id: 2,
            status: 'COMPLETED',
            attendanceReason: 'ATTENDED',
            issuePayment: true,
            prisonCode: 'LEI',
          },
        ],
        res.locals.user,
      )

      expect(res.redirectWithSuccess).toHaveBeenCalledWith(
        'attendance-list',
        'Attendance recorded',
        "You've saved attendance details for 2 attendees",
      )
    })

    it('should not issue payment on unpaid activity', async () => {
      const noPayInstance = {
        ...instanceA,
        activitySchedule: {
          ...instanceA.activitySchedule,
          activity: {
            ...instanceA.activitySchedule.activity,
            paid: false,
          },
        },
      }
      when(activitiesService.getScheduledActivity).calledWith(1, res.locals.user).mockResolvedValue(noPayInstance)

      const selectedPrisoner = {
        prisonerNumber: 'A1234BC',
        firstName: 'Aldgorse',
        lastName: 'Ashlinda',
      } as Prisoner
      when(prisonService.getInmateByPrisonerNumber)
        .calledWith('A123', res.locals.user)
        .mockResolvedValue(selectedPrisoner)

      req.body = {
        selectedAttendances: ['999-1-A123'],
      }

      await handler.ATTENDED(req, res)

      expect(activitiesService.updateAttendances).toHaveBeenCalledWith(
        [
          {
            id: 1,
            status: 'COMPLETED',
            attendanceReason: 'ATTENDED',
            issuePayment: false,
            prisonCode: 'LEI',
          },
        ],
        res.locals.user,
      )

      expect(res.redirectWithSuccess).toHaveBeenCalledWith(
        'attendance-list',
        'Attendance recorded',
        "You've saved attendance details for Aldgorse Ashlinda",
      )
    })
  })

  describe('Attend multiple instances', () => {
    const instanceB = {
      id: 2,
      date: today,
      startTime: '13:00',
      endTime: '14:00',
      timeSlot: TimeSlot.PM,
      activitySchedule: {
        id: 2,
        activity: {
          id: 20,
          summary: 'Maths level 2',
          inCell: false,
          paid: true,
        },
        internalLocation: { description: 'Houseblock 1' },
      },
      attendances: [
        { id: 2001, prisonerNumber: 'ABC123', status: 'WAITING' },
        { id: 2002, prisonerNumber: 'XYZ345', status: 'COMPLETED', attendanceReason: { code: 'ATTENDED' } },
      ],
      advanceAttendances: [],
    } as unknown as ScheduledActivity

    const prisonersToAttend = [
      {
        prisonerNumber: 'ABC123',
        firstName: 'Joe',
        lastName: 'Bloggs',
      },
      {
        prisonerNumber: 'ABC321',
        firstName: 'Sally',
        lastName: 'Bowles',
      },
      {
        prisonerNumber: 'ZXY123',
        firstName: 'Steve',
        lastName: 'McQueen',
      },
      {
        prisonerNumber: 'XYZ345',
        firstName: 'Mary',
        lastName: 'Smith',
      },
    ]

    beforeEach(() => {
      req.journeyData.recordAttendanceJourney = {
        selectedInstanceIds: ['1', '2'],
        sessionFilters: ['AM', 'PM'],
      }

      when(activitiesService.getScheduledActivities)
        .calledWith([1, 2], res.locals.user)
        .mockResolvedValue([instanceA, instanceB])

      when(prisonService.searchInmatesByPrisonerNumbers)
        .calledWith(['ABC123', 'ABC321', 'ZXY123', 'XYZ345'], res.locals.user)
        .mockResolvedValue(prisonersToAttend as Prisoner[])

      when(activitiesService.getScheduledEventsForPrisoners)
        .calledWith(expect.any(Date), ['ABC123', 'ABC321', 'ZXY123', 'XYZ345'], res.locals.user)
        .mockResolvedValue({
          activities: [
            {
              prisonerNumber: 'ABC123',
              cancelled: true,
              scheduledInstanceId: 344,
              startTime: '09:00',
              endTime: '12:00',
            },
          ],
          appointments: [
            {
              prisonerNumber: 'ABC123',
              cancelled: false,
              scheduledInstanceId: null,
              startTime: '09:00',
              endTime: '12:00',
            },
          ],
          courtHearings: [
            {
              prisonerNumber: 'ABC123',
              cancelled: false,
              scheduledInstanceId: null,
              startTime: '14:00',
              endTime: '15:00',
            },
          ],
          visits: [
            {
              prisonerNumber: 'XYZ345',
              cancelled: false,
              scheduledInstanceId: null,
              startTime: '19:00',
              endTime: '12:00',
            },
          ],
          adjudications: [],
        } as PrisonerScheduledEvents)
    })

    it('should retrieve attendances', async () => {
      await handler.GET_ATTENDANCES(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/attendance-list-multiple', {
        attendanceRows: [
          {
            instance: instanceA,
            session: 'AM',
            prisoner: prisonersToAttend[0],
            attendance: instanceA.attendances[0],
            otherEvents: [
              {
                prisonerNumber: 'ABC123',
                cancelled: true,
                scheduledInstanceId: 344,
                startTime: '09:00',
                endTime: '12:00',
              },
              {
                prisonerNumber: 'ABC123',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '09:00',
                endTime: '12:00',
              },
            ],
            isAmendable: true,
            userMap: undefined,
          },
          {
            instance: instanceA,
            session: 'AM',
            prisoner: prisonersToAttend[1],
            attendance: instanceA.attendances[1],
            otherEvents: [],
            isAmendable: true,
            userMap: undefined,
          },
          {
            instance: instanceA,
            session: 'AM',
            prisoner: prisonersToAttend[2],
            attendance: instanceA.attendances[2],
            otherEvents: [],
            isAmendable: true,
            userMap: undefined,
          },
          {
            instance: instanceB,
            session: 'PM',
            prisoner: prisonersToAttend[0],
            attendance: instanceB.attendances[0],
            otherEvents: [],
            isAmendable: true,
            userMap: undefined,
          },
          {
            instance: instanceB,
            session: 'PM',
            prisoner: prisonersToAttend[3],
            attendance: instanceB.attendances[1],
            otherEvents: [
              {
                prisonerNumber: 'XYZ345',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '19:00',
                endTime: '12:00',
              },
            ],
            isAmendable: true,
            userMap: undefined,
          },
        ],
        sessionCount: 2,
        attendanceSummary: {
          attendanceCount: 5,
          attended: 2,
          attendedPercentage: '40',
          notAttended: 1,
          notAttendedPercentage: '20',
          notRecorded: 2,
          notRecordedPercentage: '40',
        },
        selectedDate: instanceA.date,
        selectedSessions: ['AM', 'PM'],
        selectedTimePeriods: ['AM', 'PM'],
      })
    })

    it('should retrieve filtered attendances', async () => {
      req.query.searchTerm = 'jOe'

      await handler.GET_ATTENDANCES(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/attendance-list-multiple', {
        attendanceRows: [
          {
            instance: instanceA,
            session: 'AM',
            prisoner: prisonersToAttend[0],
            attendance: instanceA.attendances[0],
            otherEvents: [
              {
                prisonerNumber: 'ABC123',
                cancelled: true,
                scheduledInstanceId: 344,
                startTime: '09:00',
                endTime: '12:00',
              },
              {
                prisonerNumber: 'ABC123',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '09:00',
                endTime: '12:00',
              },
            ],
            isAmendable: true,
            userMap: undefined,
          },
          {
            instance: instanceB,
            session: 'PM',
            prisoner: prisonersToAttend[0],
            attendance: instanceB.attendances[0],
            otherEvents: [],
            isAmendable: true,
            userMap: undefined,
          },
        ],
        sessionCount: 2,
        attendanceSummary: {
          attendanceCount: 2,
          attended: 0,
          attendedPercentage: '0',
          notAttended: 0,
          notAttendedPercentage: '0',
          notRecorded: 2,
          notRecordedPercentage: '100',
        },
        selectedDate: instanceA.date,
        selectedSessions: ['AM', 'PM'],
        selectedTimePeriods: ['AM', 'PM'],
      })
    })

    it('uses the activity name and actual time periods even when no attendees match the search', async () => {
      req.query.searchTerm = 'no matching attendees'
      req.journeyData.recordAttendanceJourney.sessionFilters = ['AM', 'PM', 'ED']
      const afternoonInstance = {
        ...instanceB,
        activitySchedule: instanceA.activitySchedule,
      }
      when(activitiesService.getScheduledActivities)
        .calledWith([1, 2], res.locals.user)
        .mockResolvedValue([instanceA, afternoonInstance])

      await handler.GET_ATTENDANCES(req, res)

      expect(res.render).toHaveBeenCalledWith(
        'pages/activities/record-attendance/attendance-list-multiple',
        expect.objectContaining({
          activityName: 'Maths level 1',
          attendanceRows: [],
          selectedSessions: ['AM', 'PM', 'ED'],
          selectedTimePeriods: ['AM', 'PM'],
        }),
      )
    })

    it('counts each selected session when the selection includes different activities with the same name', async () => {
      req.journeyData.recordAttendanceJourney.selectedInstanceIds = ['1', '2', '3']
      const sameNameInstance = {
        ...instanceB,
        activitySchedule: {
          ...instanceB.activitySchedule,
          activity: { ...instanceB.activitySchedule.activity, summary: instanceA.activitySchedule.activity.summary },
        },
      }
      const secondInstanceOfFirstActivity = { ...instanceA, id: 3, timeSlot: TimeSlot.PM }
      when(activitiesService.getScheduledActivities)
        .calledWith([1, 2, 3], res.locals.user)
        .mockResolvedValue([instanceA, sameNameInstance, secondInstanceOfFirstActivity])

      await handler.GET_ATTENDANCES(req, res)

      expect(res.render).toHaveBeenCalledWith(
        'pages/activities/record-attendance/attendance-list-multiple',
        expect.objectContaining({
          activityName: undefined,
          sessionCount: 3,
          selectedTimePeriods: ['AM', 'PM'],
        }),
      )
    })

    it('should attend instances', async () => {
      const scheduledActivityA = {
        ...instanceA,
        activitySchedule: {
          ...instanceA.activitySchedule,
          activity: {
            ...instanceA.activitySchedule.activity,
            paid: false,
          },
        },
      }

      const scheduledActivityB = {
        ...instanceB,
        activitySchedule: {
          ...instanceB.activitySchedule,
          activity: {
            ...instanceB.activitySchedule.activity,
            paid: true,
          },
        },
      }

      when(activitiesService.getScheduledActivities)
        .calledWith([1, 2], res.locals.user)
        .mockResolvedValue([scheduledActivityA, scheduledActivityB])

      req.body = {
        selectedAttendances: ['1-111', '2-222'],
      }

      await handler.ATTENDED_MULTIPLE(req, res)

      expect(activitiesService.updateAttendances).toHaveBeenCalledWith(
        [
          {
            id: 111,
            status: 'COMPLETED',
            attendanceReason: 'ATTENDED',
            issuePayment: false,
            prisonCode: 'LEI',
          },
          {
            id: 222,
            status: 'COMPLETED',
            attendanceReason: 'ATTENDED',
            issuePayment: true,
            prisonCode: 'LEI',
          },
        ],
        res.locals.user,
      )

      expect(res.redirectWithSuccess).toHaveBeenCalledWith(
        'attendance-list',
        'Attendance recorded',
        "You've saved attendance details for 2 attendees",
      )
    })

    it.each([
      [true, '../not-attended-reason'],
      [false, 'not-attended-reason'],
    ])(
      'should update session with for selected non-attendance prisoners when singleInstanceSelected = %s',
      async (singleInstanceSelected: boolean, url: string) => {
        req = {
          body: {
            selectedAttendances: ['1-111-ABC123', '2-333-XYZ345'],
          },
          journeyData: {
            recordAttendanceJourney: {
              singleInstanceSelected,
            },
          },
        } as unknown as Request

        const scheduledActivityA = {
          ...instanceA,
          activitySchedule: {
            ...instanceA.activitySchedule,
            activity: {
              ...instanceA.activitySchedule.activity,
              paid: false,
            },
          },
        }

        const scheduledActivityB = {
          ...instanceB,
          activitySchedule: {
            ...instanceB.activitySchedule,
            activity: {
              ...instanceB.activitySchedule.activity,
              paid: true,
            },
          },
        }

        when(activitiesService.getScheduledActivity)
          .calledWith(1, res.locals.user)
          .mockResolvedValue(scheduledActivityA)
        when(activitiesService.getScheduledActivity)
          .calledWith(2, res.locals.user)
          .mockResolvedValue(scheduledActivityB)

        when(activitiesService.getScheduledEventsForPrisoners)
          .calledWith(expect.any(Date), ['ABC123', 'XYZ345'], res.locals.user)
          .mockResolvedValue({
            activities: [
              {
                prisonerNumber: 'ABC123',
                cancelled: true,
                scheduledInstanceId: 344,
                startTime: '09:00',
                endTime: '12:00',
              },
            ],
            appointments: [
              {
                prisonerNumber: 'ABC123',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '09:00',
                endTime: '12:00',
              },
            ],
            courtHearings: [
              {
                prisonerNumber: 'ABC123',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '14:00',
                endTime: '15:00',
              },
            ],
            visits: [
              {
                prisonerNumber: 'XYZ345',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '19:00',
                endTime: '12:00',
              },
            ],
            adjudications: [],
          } as PrisonerScheduledEvents)

        when(prisonService.searchInmatesByPrisonerNumbers)
          .calledWith(['ABC123', 'XYZ345'], res.locals.user)
          .mockResolvedValue([
            {
              prisonerNumber: 'ABC123',
              firstName: 'Joe',
              lastName: 'Bloggs',
            },
            {
              prisonerNumber: 'XYZ345',
              firstName: 'Mary',
              lastName: 'Smith',
            },
          ] as Prisoner[])

        await handler.NOT_ATTENDED(req, res)

        expect(req.journeyData.recordAttendanceJourney.notAttended.selectedPrisoners).toEqual([
          {
            instanceId: 1,
            attendanceId: 1001,
            prisonerNumber: 'ABC123',
            prisonerName: 'Joe Bloggs',
            firstName: 'Joe',
            lastName: 'Bloggs',
            otherEvents: [
              {
                prisonerNumber: 'ABC123',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '09:00',
                endTime: '12:00',
              },
            ],
          },
          {
            instanceId: 2,
            attendanceId: 2002,
            prisonerNumber: 'XYZ345',
            prisonerName: 'Mary Smith',
            firstName: 'Mary',
            lastName: 'Smith',
            otherEvents: [
              {
                prisonerNumber: 'XYZ345',
                cancelled: false,
                scheduledInstanceId: null,
                startTime: '19:00',
                endTime: '12:00',
              },
            ],
          },
        ])

        expect(res.redirect).toHaveBeenCalledWith(url)
      },
    )

    it('should clear the not attended journey and redirect when an attendance is no longer available', async () => {
      req.body = {
        selectedAttendances: ['1-111-ABC123'],
      }
      req.journeyData.recordAttendanceJourney.notAttended = {
        selectedPrisoners: [
          {
            instanceId: 99,
            attendanceId: 999,
            prisonerNumber: 'OLD123',
            prisonerName: 'Old Prisoner',
            firstName: 'Old',
            lastName: 'Prisoner',
            otherEvents: [],
          },
        ],
      }

      when(activitiesService.getScheduledActivities)
        .calledWith([1], res.locals.user)
        .mockResolvedValue([{ ...instanceA, attendances: [] }])

      when(activitiesService.getScheduledEventsForPrisoners)
        .calledWith(expect.any(Date), ['ABC123'], res.locals.user)
        .mockResolvedValue({
          activities: [],
          appointments: [],
          courtHearings: [],
          visits: [],
          adjudications: [],
        })

      when(prisonService.searchInmatesByPrisonerNumbers)
        .calledWith(['ABC123'], res.locals.user)
        .mockResolvedValue([prisoners[0]])

      await handler.NOT_ATTENDED(req, res)

      expect(res.redirect).toHaveBeenCalledWith('/activities/attendance')
      expect(req.journeyData.recordAttendanceJourney.notAttended).toBeUndefined()

      expect(activitiesService.getScheduledActivities).toHaveBeenCalledWith([1], res.locals.user)
    })
  })

  describe('Not required or excused', () => {
    it('should store the selected prisoners and redirect to the paid or not page', async () => {
      req.body = {
        selectedAttendances: ['1-undefined-ABC123', '1-undefined-ABC321'],
      }

      when(prisonService.searchInmatesByPrisonerNumbers)
        .calledWith(['ABC123', 'ABC321'], res.locals.user)
        .mockResolvedValue([
          {
            prisonerNumber: 'ABC123',
            firstName: 'Joe',
            lastName: 'Bloggs',
          },
          {
            prisonerNumber: 'ABC321',
            firstName: 'Mary',
            lastName: 'Smith',
          },
        ] as Prisoner[])

      await handler.NOT_REQUIRED_OR_EXCUSED(req, res)

      expect(req.journeyData.recordAttendanceJourney.notRequiredOrExcused.selectedPrisoners).toEqual([
        {
          instanceId: 1,
          prisonerNumber: 'ABC123',
          prisonerName: 'Joe Bloggs',
        },
        {
          instanceId: 1,
          prisonerNumber: 'ABC321',
          prisonerName: 'Mary Smith',
        },
      ])

      expect(res.redirect).toHaveBeenCalledWith('not-required-or-excused/paid-or-not')
    })

    it('should skip the pay question when the activity is unpaid', async () => {
      req.body = {
        selectedAttendances: ['1-undefined-ABC123', '1-undefined-ABC321'],
      }

      const unpaidInstance = {
        ...instanceA,
        activitySchedule: {
          ...instanceA.activitySchedule,
          activity: {
            ...instanceA.activitySchedule.activity,
            paid: false,
          },
        },
      } as ScheduledActivity

      when(activitiesService.getScheduledActivity).calledWith(1, res.locals.user).mockResolvedValue(unpaidInstance)

      when(activitiesService.getScheduledActivity).calledWith(1, res.locals.user).mockResolvedValue(unpaidInstance)

      when(prisonService.searchInmatesByPrisonerNumbers)
        .calledWith(['ABC123', 'ABC321'], res.locals.user)
        .mockResolvedValue([
          {
            prisonerNumber: 'ABC123',
            firstName: 'Joe',
            lastName: 'Bloggs',
          },
          {
            prisonerNumber: 'ABC321',
            firstName: 'Mary',
            lastName: 'Smith',
          },
        ] as Prisoner[])

      await handler.NOT_REQUIRED_OR_EXCUSED(req, res)

      expect(req.journeyData.recordAttendanceJourney.notRequiredOrExcused).toEqual({
        selectedPrisoners: [
          {
            instanceId: 1,
            prisonerNumber: 'ABC123',
            prisonerName: 'Joe Bloggs',
          },
          {
            instanceId: 1,
            prisonerNumber: 'ABC321',
            prisonerName: 'Mary Smith',
          },
        ],
        isPaid: false,
      })

      expect(res.redirect).toHaveBeenCalledWith('not-required-or-excused/check-and-confirm')
    })
  })

  it('should skip the pay question when the activity is unpaid', async () => {
    req.body = {
      selectedAttendances: ['1-undefined-ABC123', '1-undefined-ABC321'],
    }

    const unpaidInstance = {
      ...instanceA,
      activitySchedule: {
        ...instanceA.activitySchedule,
        activity: {
          ...instanceA.activitySchedule.activity,
          paid: false,
        },
      },
    } as ScheduledActivity

    when(activitiesService.getScheduledActivity).calledWith(1, res.locals.user).mockResolvedValue(unpaidInstance)

    when(prisonService.searchInmatesByPrisonerNumbers)
      .calledWith(['ABC123', 'ABC321'], res.locals.user)
      .mockResolvedValue([
        {
          prisonerNumber: 'ABC123',
          firstName: 'Joe',
          lastName: 'Bloggs',
        },
        {
          prisonerNumber: 'ABC321',
          firstName: 'Mary',
          lastName: 'Smith',
        },
      ] as Prisoner[])

    await handler.NOT_REQUIRED_OR_EXCUSED(req, res)

    expect(req.journeyData.recordAttendanceJourney.notRequiredOrExcused).toEqual({
      selectedPrisoners: [
        {
          instanceId: 1,
          prisonerNumber: 'ABC123',
          prisonerName: 'Joe Bloggs',
        },
        {
          instanceId: 1,
          prisonerNumber: 'ABC321',
          prisonerName: 'Mary Smith',
        },
      ],
      isPaid: false,
    })

    expect(res.redirect).toHaveBeenCalledWith('not-required-or-excused/check-and-confirm')
  })
})
