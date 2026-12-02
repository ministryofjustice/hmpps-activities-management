import type { RequestHandler } from 'express'
import type { Services } from '../../services'
import logAuditEvent from './logAuditEvent'

export default function auditSearchRequest({
  services,
  page,
  phrase,
  dataTypes,
}: {
  services: Pick<Services, 'auditService' | 'applicationInfo'>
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
