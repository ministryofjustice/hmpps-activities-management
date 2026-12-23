import { Request, Response } from 'express'
import { when } from 'jest-when'
import { addDays, format, parse } from 'date-fns'
import ActivitiesRoutes from './activities'
import ActivitiesService from '../../../../services/activitiesService'
import { ActivityCategory } from '../../../../@types/activitiesAPI/types'
import TimeSlot from '../../../../enum/timeSlot'
import LocationType from '../../../../enum/locationType'
import LocationsService, { LocationWithDescription } from '../../../../services/locationsService'

jest.mock('../../../../services/activitiesService')
jest.mock('../../../../services/locationsService')

const activitiesService = new ActivitiesService(null) as jest.Mocked<ActivitiesService>
const locationsService = new LocationsService(null) as jest.Mocked<LocationsService>

const attendanceSummaryResponse = [
  {
    scheduledInstanceId: 144,
    activityId: 1,
    activityScheduleId: 1,
    summary: 'Math 1',
    categoryId: 1,
    sessionDate: '2023-08-22',
    startTime: '13:00',
    endTime: '16:30',
    inCell: true,
    onWing: false,
    offWing: false,
    outsideWork: false,
    timeSlot: TimeSlot.PM,
    attendanceRequired: true,
    cancelled: false,
    attendanceSummary: {
      allocations: 1,
      attendees: 1,
      notRecorded: 0,
      attended: 1,
      absences: 0,
      paid: 1,
    },
  },
  {
    scheduledInstanceId: 189,
    activityId: 5,
    activityScheduleId: 5,
    summary: 'Packing',
    categoryId: 2,
    sessionDate: '2023-08-22',
    startTime: '09:00',
    endTime: '12:00',
    timeSlot: TimeSlot.AM,
    inCell: false,
    onWing: false,
    offWing: false,
    outsideWork: false,
    attendanceRequired: false,
    internalLocation: {
      id: 100,
      code: 'MDI-WORK-1',
      description: 'WORKSHOP 1',
    },
    cancelled: false,
    attendanceSummary: {
      allocations: 2,
      attendees: 2,
      notRecorded: 1,
      attended: 1,
      absences: 0,
      paid: 1,
    },
  },
  {
    scheduledInstanceId: 236,
    activityId: 10,
    activityScheduleId: 10,
    summary: 'English 2',
    categoryId: 1,
    sessionDate: '2023-08-22',
    startTime: '13:00',
    endTime: '16:30',
    timeSlot: TimeSlot.PM,
    inCell: false,
    onWing: true,
    offWing: false,
    outsideWork: false,
    attendanceRequired: true,
    cancelled: true,
    attendanceSummary: {
      allocations: 4,
      attendees: 4,
      notRecorded: 3,
      attended: 1,
      absences: 2,
      paid: 1,
    },
  },
  {
    scheduledInstanceId: 444,
    activityId: 11,
    activityScheduleId: 11,
    summary: 'Math 2',
    categoryId: 1,
    sessionDate: '2023-08-22',
    startTime: '18:00',
    endTime: '19:00',
    timeSlot: TimeSlot.ED,
    inCell: false,
    onWing: false,
    offWing: true,
    outsideWork: false,
    attendanceRequired: true,
    cancelled: false,
    attendanceSummary: {
      allocations: 5,
      attendees: 4,
      notRecorded: 3,
      attended: 1,
      absences: 2,
      paid: 1,
    },
  },
]

describe('Route Handlers - Activities', () => {
  const handler = new ActivitiesRoutes(activitiesService, locationsService)

  const workshop = {
    id: '22222222-2222-2222-2222-222222222222',
    prisonId: 'RSI',
    code: 'MDI-WORK-1',
    locationType: 'LOCATION',
    description: 'WORKSHOP 1',
  }

  let req: Request
  let res: Response

  beforeEach(() => {
    res = {
      locals: {
        user: {
          username: 'joebloggs',
          activeCaseLoadId: 'MDI',
          externalActivitiesRolledOut: true,
        },
      },
      render: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response

    req = {
      query: {},
    } as unknown as Request
  })

  describe('GET', () => {
    const dateString = '2022-12-08'
    const date = parse(dateString, 'yyyy-MM-dd', new Date())

    const mockCategories = [
      {
        id: 1,
        code: 'SAA_EDUCATION',
        name: 'Education',
        description: 'Education',
      },
      {
        id: 2,
        code: 'SAA_INDUSTRIES',
        name: 'Packing',
        description: 'Packing',
      },
    ] as ActivityCategory[]

    beforeEach(() => {
      req = {
        session: {},
        journeyData: {},
      } as unknown as Request

      when(activitiesService.getActivityCategories).calledWith(res.locals.user, true).mockResolvedValue(mockCategories)

      when(activitiesService.getScheduledInstanceAttendanceSummary)
        .calledWith(res.locals.user.activeCaseLoadId, date, res.locals.user)
        .mockResolvedValue(attendanceSummaryResponse)
    })

    it('should render with the expected view', async () => {
      req.query = {
        date: dateString,
        sessionFilters: 'PM,ED',
        categoryFilters: 'SAA_EDUCATION',
        locationType: LocationType.IN_CELL,
        locationId: '100',
      }

      await handler.GET(req, res)

      expect(activitiesService.getActivityCategories).toHaveBeenCalledWith(res.locals.user, true)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/activities', {
        externalActivitiesRolledOut: true,
        filterItems: {
          categoryFilters: [
            { value: 'SAA_EDUCATION', text: 'Education', checked: true },
            { value: 'SAA_INDUSTRIES', text: 'Packing', checked: false },
          ],
          sessionFilters: [
            { value: 'AM', text: 'Morning (AM)', checked: false },
            { value: 'PM', text: 'Afternoon (PM)', checked: true },
            { value: 'ED', text: 'Evening (ED)', checked: true },
          ],
          locationType: LocationType.IN_CELL,
          locationId: null,
        },
        activityDate: date,
        now: expect.any(Date),
        selectedSessions: ['PM', 'ED'],
        selectableSessionCount: 1,
        activityRows: [
          {
            ...attendanceSummaryResponse[0],
            session: 'PM',
            allowSelection: true,
          },
        ],
        locations: [],
        hasCancelledSessions: false,
      })
    })

    it('should not request the ROTL category when external activities are not rolled out', async () => {
      res.locals.user.externalActivitiesRolledOut = false
      req.query = { date: dateString }

      when(activitiesService.getActivityCategories).calledWith(res.locals.user, false).mockResolvedValue(mockCategories)

      await handler.GET(req, res)

      expect(activitiesService.getActivityCategories).toHaveBeenCalledWith(res.locals.user, false)
    })

    it('should render with the expected view when multiple sessions are returned', async () => {
      req.query = {
        date: dateString,
        sessionFilters: 'AM,PM',
        categoryFilters: 'SAA_EDUCATION,SAA_INDUSTRIES',
      }

      await handler.GET(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/activities', {
        externalActivitiesRolledOut: true,
        filterItems: {
          categoryFilters: [
            { value: 'SAA_EDUCATION', text: 'Education', checked: true },
            { value: 'SAA_INDUSTRIES', text: 'Packing', checked: true },
          ],
          sessionFilters: [
            { value: 'AM', text: 'Morning (AM)', checked: true },
            { value: 'PM', text: 'Afternoon (PM)', checked: true },
            { value: 'ED', text: 'Evening (ED)', checked: false },
          ],
          locationType: 'ALL',
          locationId: null,
        },
        activityDate: date,
        now: expect.any(Date),
        selectedSessions: ['AM', 'PM'],
        selectableSessionCount: 1,
        activityRows: [
          {
            ...attendanceSummaryResponse[1],
            session: 'AM',
            allowSelection: false,
          },
          {
            ...attendanceSummaryResponse[0],
            session: 'PM',
            allowSelection: true,
          },
          {
            ...attendanceSummaryResponse[2],
            session: 'PM',
            allowSelection: false,
          },
        ],
        locations: [],
        hasCancelledSessions: true,
      })
    })

    it('should render without BOX locations when multiple sessions are returned', async () => {
      req.query = {
        date: dateString,
        sessionFilters: 'AM,PM',
        categoryFilters: 'SAA_EDUCATION,SAA_INDUSTRIES',
      }

      const box1 = {
        id: '33333333-3333-3333-3333-333333333333',
        prisonId: 'RSI',
        code: 'Box1',
        locationType: 'BOX',
        description: 'Box 1',
      }

      when(locationsService.fetchNonResidentialActivityLocations).mockResolvedValue([
        box1,
        workshop,
      ] as LocationWithDescription[])

      await handler.GET(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/activities', {
        externalActivitiesRolledOut: true,
        filterItems: {
          categoryFilters: [
            { value: 'SAA_EDUCATION', text: 'Education', checked: true },
            { value: 'SAA_INDUSTRIES', text: 'Packing', checked: true },
          ],
          sessionFilters: [
            { value: 'AM', text: 'Morning (AM)', checked: true },
            { value: 'PM', text: 'Afternoon (PM)', checked: true },
            { value: 'ED', text: 'Evening (ED)', checked: false },
          ],
          locationType: 'ALL',
          locationId: null,
        },
        activityDate: date,
        now: expect.any(Date),
        selectedSessions: ['AM', 'PM'],
        selectableSessionCount: 1,
        activityRows: [
          {
            ...attendanceSummaryResponse[1],
            session: 'AM',
            allowSelection: false,
          },
          {
            ...attendanceSummaryResponse[0],
            session: 'PM',
            allowSelection: true,
          },
          {
            ...attendanceSummaryResponse[2],
            session: 'PM',
            allowSelection: false,
          },
        ],
        locations: [workshop],
        hasCancelledSessions: true,
      })
    })

    it('should render only with activity locations when multiple sessions are returned', async () => {
      req.query = {
        date: dateString,
        sessionFilters: 'AM,PM',
        categoryFilters: 'SAA_EDUCATION,SAA_INDUSTRIES',
      }

      const aWing = {
        id: '11111111-1111-1111-1111-111111111111',
        prisonId: 'RSI',
        code: 'AWING',
        locationType: 'RESIDENTIAL_UNIT',
        localName: 'A Wing',
        description: 'A Wing',
      }

      when(locationsService.fetchNonResidentialActivityLocations).mockResolvedValue([
        workshop,
        aWing,
      ] as LocationWithDescription[])

      await handler.GET(req, res)

      expect(res.render).toHaveBeenCalledWith('pages/activities/record-attendance/activities', {
        externalActivitiesRolledOut: true,
        filterItems: {
          categoryFilters: [
            { value: 'SAA_EDUCATION', text: 'Education', checked: true },
            { value: 'SAA_INDUSTRIES', text: 'Packing', checked: true },
          ],
          sessionFilters: [
            { value: 'AM', text: 'Morning (AM)', checked: true },
            { value: 'PM', text: 'Afternoon (PM)', checked: true },
            { value: 'ED', text: 'Evening (ED)', checked: false },
          ],
          locationType: 'ALL',
          locationId: null,
        },
        activityDate: date,
        now: expect.any(Date),
        selectedSessions: ['AM', 'PM'],
        selectableSessionCount: 1,
        activityRows: [
          {
            ...attendanceSummaryResponse[1],
            session: 'AM',
            allowSelection: false,
          },
          {
            ...attendanceSummaryResponse[0],
            session: 'PM',
            allowSelection: true,
          },
          {
            ...attendanceSummaryResponse[2],
            session: 'PM',
            allowSelection: false,
          },
        ],
        locations: [workshop],
        hasCancelledSessions: true,
      })
    })

    it('should redirect back to select date page if selected date is out of range', async () => {
      req.query = {
        date: format(addDays(new Date(), 61), 'yyyy-MM-dd'),
      }

      await handler.GET(req, res)

      expect(res.redirect).toHaveBeenCalledWith('select-period')
    })

    it('should clear any session data for record attendance', async () => {
      req = {
        query: {
          date: dateString,
          sessionFilters: 'AM,PM',
          categoryFilters: 'SAA_EDUCATION,SAA_INDUSTRIES',
          locationType: LocationType.IN_CELL,
        },
        journeyData: {},
      } as unknown as Request

      await handler.GET(req, res)

      expect(req.journeyData.recordAttendanceJourney).toEqual({})
    })
  })

  describe('POST', () => {
    it('should redirect with the given search criteria', async () => {
      req = {
        body: {
          searchTerm: 'A & B test',
          sessionFilters: ['AM', 'PM'],
          categoryFilters: 'SAA_EDUCATION',
          locationId: '100',
          locationType: LocationType.IN_CELL,
        },
        query: {
          date: '2025-07-09',
        },
      } as unknown as Request

      await handler.POST(req, res)

      expect(res.redirect).toHaveBeenCalledWith(
        'activities?date=2025-07-09&searchTerm=A%20%26%20B%20test&sessionFilters=AM,PM&categoryFilters=SAA_EDUCATION&locationId=100&locationType=IN_CELL',
      )
    })
  })

  describe('POST_ATTENDANCES', () => {
    it('should save the selected instance ids and redirect when multiple instances are chosen', async () => {
      req = {
        body: {
          selectedInstanceIds: [345, 567],
          activityDate: '2024-01-24',
          sessionFilters: ['AM', 'ED'],
        },
        journeyData: {},
      } as unknown as Request

      await handler.POST_ATTENDANCES(req, res)

      expect(req.journeyData.recordAttendanceJourney).toEqual({
        selectedInstanceIds: [345, 567],
        activityDate: '2024-01-24',
        sessionFilters: ['AM', 'ED'],
      })

      expect(res.redirect).toHaveBeenCalledWith('attendance-list')
    })

    it('should save the selected instance ids and redirect when a single instance is chosen', async () => {
      req = {
        body: {
          selectedInstanceIds: [345],
        },
        journeyData: {},
      } as unknown as Request

      await handler.POST_ATTENDANCES(req, res)

      expect(req.journeyData.recordAttendanceJourney).toEqual({
        selectedInstanceIds: [345],
      })

      expect(res.redirect).toHaveBeenCalledWith('345/attendance-list')
    })
  })

  describe('POST_CANCELLATIONS', () => {
    it('should save the selected instance ids and redirect when multiple sessions are chosen', async () => {
      req = {
        body: {
          selectedInstanceIds: [789, 567],
          activityDate: '2024-03-24',
          sessionFilters: ['AM', 'PM'],
        },
        journeyData: {},
      } as unknown as Request

      await handler.POST_CANCELLATIONS(req, res)

      expect(req.journeyData.recordAttendanceJourney).toEqual({
        selectedInstanceIds: [789, 567],
        activityDate: '2024-03-24',
        sessionFilters: ['AM', 'PM'],
      })

      expect(res.redirect).toHaveBeenCalledWith('cancel-multiple/cancel-reason')
    })
  })
})
