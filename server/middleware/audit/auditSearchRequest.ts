import type { RequestHandler } from 'express'
import logAuditEvent, { type AuditDependencies } from './logAuditEvent'

export default function auditSearchRequest({
  services,
  page,
  phrase,
  dataTypes,
}: {
  services: AuditDependencies
  page: string
  phrase: string
  dataTypes: readonly string[]
}): RequestHandler {
  return async (req, res, next) => {
    const searchTerm = req.body?.searchTerm
    if (typeof searchTerm === 'string' && searchTerm.trim()) {
      await logAuditEvent(services, req, res, {
        name: page,
        subjectType: 'SEARCH_TERM',
        subjectId: searchTerm,
        description: {
          outcome: 'ATTEMPT',
          phrase,
          dataTypes,
        },
      })
    }

    next()
  }
}
