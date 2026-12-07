import type { Request, Response } from 'express'
import logAuditEvent, { type AuditDependencies } from './logAuditEvent'

describe('logAuditEvent', () => {
  const publish = jest.fn().mockResolvedValue(undefined)
  const services = {
    auditService: { logAuditEvent: publish },
    applicationInfo: { gitRef: 'abc123' },
  } as unknown as AuditDependencies
  const req = { id: 'request-123' } as Request
  const res = { locals: { user: { username: 'BLOGGSJ', activeCaseLoadId: 'RSI' } } } as unknown as Response

  beforeEach(() => {
    publish.mockClear()
  })

  it('describes a successful view using the past tense, data types, prison and count', async () => {
    await logAuditEvent(services, req, res, {
      name: 'VIEW_ALLOCATIONS',
      subjectType: 'PRISONER_ID',
      subjectId: 'A1234BC',
      description: {
        outcome: 'SUCCESS',
        phrase: 'viewed the allocations of prisoner A1234BC',
        dataTypes: ['activity names', 'pay rates', 'start dates'],
        counts: { allocations: 0 },
      },
    })

    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        what: 'VIEW_ALLOCATIONS_SUCCESS',
        details: expect.objectContaining({
          description:
            'User viewed the allocations of prisoner A1234BC (activity names, pay rates, start dates, allocations: 0) at RSI.',
        }),
      }),
    )
  })

  it.each([
    [403, 'access denied'],
    [404, 'error 404'],
    [500, 'error 500'],
  ])('describes a failed view with status %i', async (status, reason) => {
    await logAuditEvent(services, req, res, {
      name: 'VIEW_ALLOCATIONS',
      subjectType: 'PRISONER_ID',
      subjectId: 'A1234BC',
      description: {
        outcome: 'FAILURE',
        status,
        phrase: 'view the allocations of prisoner A1234BC',
        dataTypes: ['activity names', 'pay rates', 'start dates'],
      },
    })

    expect(publish).toHaveBeenCalledWith(
      expect.objectContaining({
        what: 'VIEW_ALLOCATIONS_FAILURE',
        details: expect.objectContaining({
          description: `User attempted to view the allocations of prisoner A1234BC (activity names, pay rates, start dates) at RSI but it failed (${reason}).`,
        }),
      }),
    )
  })
})
