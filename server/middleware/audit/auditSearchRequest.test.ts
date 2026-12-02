import type { Request, Response } from 'express'
import auditSearchRequest from './auditSearchRequest'
import type { AuditDependencies } from './logAuditEvent'

describe('auditSearchRequest', () => {
  const logAuditEvent = jest.fn()
  const next = jest.fn()
  const services = {
    auditService: { logAuditEvent },
    applicationInfo: { gitRef: 'abc123' },
  } as unknown as AuditDependencies
  const middleware = auditSearchRequest({
    services,
    page: 'SEARCH_PRISONERS',
    phrase: 'search for prisoners',
    dataTypes: ['prisoner names', 'prisoner numbers'],
  })
  const res = {
    locals: { user: { username: 'BLOGGSJ', roles: ['ROLE_ACTIVITY_HUB'], activeCaseLoadId: 'RSI' } },
  } as unknown as Response

  beforeEach(() => {
    jest.resetAllMocks()
    logAuditEvent.mockResolvedValue(undefined)
  })

  it('audits a string search term and continues the request', async () => {
    const req = { id: 'request-123', body: { searchTerm: 'A1234BC' } } as Request

    await middleware(req, res, next)

    expect(logAuditEvent).toHaveBeenCalledTimes(1)
    expect(logAuditEvent).toHaveBeenCalledWith({
      correlationId: 'request-123',
      who: 'BLOGGSJ',
      what: 'SEARCH_PRISONERS_ATTEMPT',
      subjectType: 'SEARCH_TERM',
      subjectId: 'A1234BC',
      details: {
        build: 'abc123',
        userRoles: ['ROLE_ACTIVITY_HUB'],
        description: 'User attempted to search for prisoners (prisoner names, prisoner numbers) at RSI.',
      },
    })
    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith()
  })

  it.each([
    { description: 'missing', body: {} },
    { description: 'empty', body: { searchTerm: '' } },
    { description: 'whitespace only', body: { searchTerm: '  ' } },
    { description: 'an array', body: { searchTerm: ['first', 'second'] } },
    { description: 'an object', body: { searchTerm: { value: 'A1234BC' } } },
    { description: 'only in the query string', body: undefined, query: { searchTerm: 'A1234BC' } },
  ])('continues without auditing when the search term is $description', async ({ body, query }) => {
    const req = { body, query } as unknown as Request

    await middleware(req, res, next)

    expect(logAuditEvent).not.toHaveBeenCalled()
    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith()
  })

  it('propagates an audit failure without continuing the request', async () => {
    const req = { id: 'request-123', body: { searchTerm: 'A1234BC' } } as Request
    const error = new Error('Audit unavailable')
    logAuditEvent.mockRejectedValueOnce(error)

    await expect(middleware(req, res, next)).rejects.toBe(error)

    expect(next).not.toHaveBeenCalled()
  })
})
