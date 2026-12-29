import * as cheerio from 'cheerio'
import { compile } from 'nunjucks'
import fs from 'fs'
import { registerNunjucks } from '../../../../nunjucks/nunjucksSetup'

const view = fs.readFileSync('server/views/pages/activities/create-an-activity/session-times.njk')

describe('Views - Activity session times', () => {
  const compiledTemplate = compile(view.toString(), registerNunjucks())
  const sessionSlots = {
    1: [
      { dayOfWeek: 'MONDAY', timeSlot: 'AM', start: '08:30', finish: '11:45' },
      { dayOfWeek: 'TUESDAY', timeSlot: 'PM', start: '13:00', finish: '16:30' },
    ],
    2: [{ dayOfWeek: 'FRIDAY', timeSlot: 'ED', start: '17:30', finish: '19:00' }],
  }

  it.each(['create', 'edit'])('labels every time select with its session context in %s mode', mode => {
    const $ = cheerio.load(
      compiledTemplate.render({
        session: { req: { routeContext: { mode } } },
        sessionSlots,
        formResponses: { startTimes: {}, endTimes: {} },
      }),
    )

    expect($('select')).toHaveLength(12)
    Object.entries(sessionSlots).forEach(([week, slots]) => {
      slots.forEach(slot => {
        const day = slot.dayOfWeek.charAt(0) + slot.dayOfWeek.slice(1).toLowerCase()
        for (const time of ['start', 'end']) {
          for (const unit of ['hour', 'minute']) {
            const id = `${time}Times-${week}-${slot.dayOfWeek}-${slot.timeSlot}-${unit}`
            expect($(`select[id="${id}"]`).attr('aria-label')).toEqual(`${day} ${slot.timeSlot} ${time} time ${unit}`)
            expect($(`label[for="${id}"]`).text().trim()).toEqual(unit === 'hour' ? 'Hour' : 'Minute')
          }
        }
      })
    })
    expect($('select[id="startTimes-1-MONDAY-AM-hour"]').val()).toEqual('8')
    expect($('select[id="startTimes-1-MONDAY-AM-minute"]').val()).toEqual('30')
  })
})
