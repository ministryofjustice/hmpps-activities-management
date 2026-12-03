import { AuditServiceFactory } from '@ministryofjustice/hmpps-audit-client'
import dataAccess from '../data'
import UserService from './userService'
import PrisonService from './prisonService'
import ActivitiesService from './activitiesService'
import ActivitiesOrchestratorService from './activitiesOrchestratorService'
import BankHolidayService from './bankHolidayService'
import UnlockListService from './unlockListService'
import MetricsService from './metricsService'
import CaseNotesService from './caseNotesService'
import AlertsFilterService from './alertsFilterService'
import BookAVideoLinkService from './bookAVideoLinkService'
import NonAssociationsService from './nonAssociationsService'
import AlertsService from './alertsService'
import LocationsService from './locationsService'
import CourtBookingService from './courtBookingService'
import ProbationBookingService from './probationBookingService'
import logger from '../../logger'
import config from '../config'

export default function services() {
  const {
    applicationInfo,
    manageUsersApiClient,
    prisonApiClient,
    prisonerSearchApiClient,
    incentivesApiClient,
    activitiesApiClient,
    activitiesOrchestratorApiClient,
    bookAVideoLinkApiClient,
    caseNotesApiClient,
    nonAssociationsApiClient,
    alertsApiClient,
    locationsInsidePrisonApiClient,
    tokenStore,
    bankHolidaysClient,
  } = dataAccess()

  const alertsFilterService = new AlertsFilterService()
  const prisonService = new PrisonService(prisonApiClient, prisonerSearchApiClient, incentivesApiClient)
  const alertsService = new AlertsService(alertsApiClient)
  const auditService = AuditServiceFactory.createInstance(config.sqs.audit, logger)

  return {
    applicationInfo,
    auditService,
    userService: new UserService(manageUsersApiClient),
    prisonService,
    activitiesService: new ActivitiesService(activitiesApiClient),
    bookAVideoLinkService: new BookAVideoLinkService(bookAVideoLinkApiClient),
    activitiesOrchestratorService: new ActivitiesOrchestratorService(activitiesOrchestratorApiClient),
    courtBookingService: new CourtBookingService(bookAVideoLinkApiClient),
    probationBookingService: new ProbationBookingService(bookAVideoLinkApiClient),
    caseNotesService: new CaseNotesService(caseNotesApiClient),
    ukBankHolidayService: new BankHolidayService(bankHolidaysClient, tokenStore),
    alertsFilterService,
    unlockListService: new UnlockListService(prisonerSearchApiClient, activitiesApiClient, alertsFilterService),
    metricsService: new MetricsService(),
    nonAssociationsService: new NonAssociationsService(nonAssociationsApiClient, prisonService),
    alertsService,
    locationsService: new LocationsService(locationsInsidePrisonApiClient),
    tokenStore,
  }
}

export type Services = ReturnType<typeof services>
