import { format } from 'date-fns'

import getInternalLocationEvents from '../../../../../integration_tests/fixtures/activitiesApi/getInteralLocationEvents.json'
import externalMovements from '../../../../../integration_tests/fixtures/activitiesApi/externalMovements.json'
import locationGroups from '../../../../../integration_tests/fixtures/activitiesApi/getLocationGroups.json'
import categories from '../../../../../integration_tests/fixtures/activitiesApi/getCategoriesIncludingRotl.json'
import getInmateDetailsForMovementList from '../../../../../integration_tests/fixtures/prisonerSearchApi/getInmateDetailsForMovementList.json'
import prisoners from '../../../../../integration_tests/fixtures/prisonerSearchApi/getPrisonPrisoners-MDI-A1350DZ-A8644DY.json'
import getScheduledEventsForMovementList from '../../../../../integration_tests/fixtures/activitiesApi/getScheduleEvents-MDI-A1350DZ-A8644DY.json'
import { stubEndpoint } from '../../../../../integration_tests/mockApis/wiremock'

const today = (): string => format(new Date(), 'yyyy-MM-dd')

export const setupUnlockList = async (eventName: string): Promise<void> => {
  const events = structuredClone(getScheduledEventsForMovementList)
  events.appointments[0].summary = eventName

  await Promise.all([
    stubEndpoint('GET', '/locations/prison/MDI/location-groups', locationGroups),
    stubEndpoint('GET', '/activity-categories\\?includeRotl=true', categories),
    stubEndpoint('GET', '/locations/prison/MDI/location-prefix\\?groupName=Houseblock%201', {
      locationPrefix: 'MDI-1-.+',
    }),
    stubEndpoint('POST', '/locations/prison/MDI/location-prefixes\\?locationKey=Houseblock%201', [
      { locationPrefix: 'MDI-1-.+', subLocation: 'A-Wing' },
    ]),
    stubEndpoint(
      'GET',
      '/prison/MDI/prisoners\\?page=0&size=1024&cellLocationPrefix=MDI-1-&sort=cellLocation',
      prisoners,
    ),
    stubEndpoint(
      'POST',
      `/scheduled-events/prison/MDI\\?date=${today()}&timeSlot=AM&includeExternalMovements=true`,
      events,
    ),
  ])
}

const setupOutsideMovementList = async (): Promise<void> => {
  const date = today()

  await Promise.all([
    stubEndpoint('GET', `/locations/prison/MDI/events-summaries\\?date=${date}&timeSlot=AM`, getInternalLocationEvents),
    stubEndpoint(
      'GET',
      `/scheduled-events/prison/MDI/scheduled-external-movements\\?date=${date}&timeSlot=AM`,
      externalMovements,
    ),
    stubEndpoint('POST', '/prisoner-search/prisoner-numbers', getInmateDetailsForMovementList),
    stubEndpoint('POST', `/scheduled-events/prison/MDI\\?date=${date}`, getScheduledEventsForMovementList),
  ])
}
export default setupOutsideMovementList
