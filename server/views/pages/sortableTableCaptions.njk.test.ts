import * as cheerio from 'cheerio'
import { registerNunjucks } from '../../nunjucks/nunjucksSetup'

describe('Sortable table captions', () => {
  const njkEnv = registerNunjucks()
  const date = '2026-08-17'

  it.each([
    {
      view: 'activities/movement-list/locations',
      context: { date, locations: [{ description: 'Library' }] },
      titles: ['Locations'],
      hidden: true,
    },
    {
      view: 'activities/manage-allocations/allocateMultiplePeople/reviewSearchPrisonerList',
      context: { inmates: [], allocateJourney: { activity: { name: 'Barbering' } } },
      titles: ['People you’re allocating'],
      hidden: true,
    },
    {
      view: 'activities/daily-attendance-summary/suspended-prisoners',
      context: { suspendedAttendancesByPrisoner: [] },
      titles: Array(4).fill('0 prisoners suspended'),
      hidden: false,
    },
    {
      view: 'activities/daily-attendance-summary/refusals',
      context: { refusedSessions: [] },
      titles: Array(4).fill('0 refusals'),
      hidden: false,
    },
    {
      view: 'activities/daily-attendance-summary/cancelled-sessions',
      context: { cancelledSessions: [] },
      titles: [
        '0 sessions cancelled',
        ...['morning', 'afternoon', 'evening'].map(slot => `0 ${slot} sessions cancelled`),
      ],
      hidden: false,
    },
  ])('renders the sortable captions in $view', ({ view, context, titles, hidden }) => {
    const $ = cheerio.load(
      njkEnv.render(`pages/${view}.njk`, {
        activityDate: new Date(date),
        now: new Date(`${date}T12:00:00`),
        ...context,
      }),
    )

    const captions = $('table[data-module="moj-sortable-table"] > caption.govuk-table__caption')
    expect(captions).toHaveLength(titles.length)
    captions.each((index, element) => {
      const caption = $(element)
      expect(caption.hasClass('govuk-visually-hidden')).toBe(hidden)
      expect(caption.text()).toBe(`${titles[index]}\u2008(column headers with buttons are sortable).`)
      if (!hidden) expect(caption.children('h2').text()).toBe(titles[index])
    })
  })
})
