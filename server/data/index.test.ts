import dataAccess from './index'
import ManageUsersApiClient from './manageUsersApiClient'
import PrisonApiClient from './prisonApiClient'
import PrisonerSearchApiClient from './prisonerSearchApiClient'
import ActivitiesApiClient from './activitiesApiClient'
import ActivitiesOrchestratorApiClient from './activitiesOrchestratorApiClient'
import IncentivesApiClient from './incentivesApiClient'
import CaseNotesApiClient from './caseNotesApiClient'
import BookAVideoLinkApiClient from './bookAVideoLinkApiClient'
import NonAssociationsApiClient from './nonAssociationsApiClient'
import AlertsApiClient from './alertsApiClient'
import LocationsInsidePrisonApiClient from './locationsInsidePrisonApiClient'
import TokenStore from './tokenStore'

jest.mock('./redisClient', () => ({
  createRedisClient: () => ({ on: jest.fn() }),
}))

describe('DataAccess', () => {
  test('The correct rest clients are instantiated', () => {
    const clients = dataAccess()
    expect(Object.values(clients).length).toBe(14)
    expect(clients.activitiesApiClient).toBeInstanceOf(ActivitiesApiClient)
    expect(clients.activitiesOrchestratorApiClient).toBeInstanceOf(ActivitiesOrchestratorApiClient)
    expect(clients.manageUsersApiClient).toBeInstanceOf(ManageUsersApiClient)
    expect(clients.caseNotesApiClient).toBeInstanceOf(CaseNotesApiClient)
    expect(clients.prisonApiClient).toBeInstanceOf(PrisonApiClient)
    expect(clients.prisonerSearchApiClient).toBeInstanceOf(PrisonerSearchApiClient)
    expect(clients.incentivesApiClient).toBeInstanceOf(IncentivesApiClient)
    expect(clients.activitiesApiClient).toBeInstanceOf(ActivitiesApiClient)
    expect(clients.bookAVideoLinkApiClient).toBeInstanceOf(BookAVideoLinkApiClient)
    expect(clients.nonAssociationsApiClient).toBeInstanceOf(NonAssociationsApiClient)
    expect(clients.alertsApiClient).toBeInstanceOf(AlertsApiClient)
    expect(clients.locationsInsidePrisonApiClient).toBeInstanceOf(LocationsInsidePrisonApiClient)
    expect(clients.tokenStore).toBeInstanceOf(TokenStore)
    expect(clients.applicationInfo.applicationName).toBe('hmpps-activities-management')
  })
})
