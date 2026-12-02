import { Request, Response } from 'express'
import createHttpError from 'http-errors'
import { authRole } from './routeAuthMiddleware'
import { ServiceUser } from '../@types/express'

let res = {} as Response
let req = {} as Request
const next = jest.fn()

beforeEach(() => {
  jest.resetAllMocks()

  res = {
    locals: {
      user: {},
    },
  } as unknown as Response

  req = { session: {} } as Request
})

describe('authRoute', () => {
  it('should authorize user and call next if they have required role for route', () => {
    res.locals.user = {
      roles: ['ROLE_ACTIVITY_HUB'],
    } as ServiceUser

    authRole(['ROLE_ACTIVITY_HUB'])(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith()
  })

  it('should authorize user when they have one of multiple permitted roles', () => {
    res.locals.user = {
      roles: ['ROLE_MIGRATE_APPOINTMENTS'],
    } as ServiceUser

    authRole(['ROLE_MIGRATE_ACTIVITIES', 'ROLE_MIGRATE_APPOINTMENTS'])(req, res, next)

    expect(next).toHaveBeenCalledTimes(1)
    expect(next).toHaveBeenCalledWith()
  })

  it("should deny user if they don't have required role for route", () => {
    res.locals.user = {
      roles: ['ANOTHER_ROLE'],
    } as ServiceUser

    authRole(['ROLE_ACTIVITY_HUB'])(req, res, next)

    expect(next).toHaveBeenCalledWith(createHttpError.Forbidden())
  })
})
