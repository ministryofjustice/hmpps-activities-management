import type { AuditEvent } from '@ministryofjustice/hmpps-audit-client'
import type { Request, Response } from 'express'
import type { ServiceUser } from '../../@types/express'
import type { Services } from '../../services'

export type AuditDependencies = {
  auditService: Services['auditService']
  applicationInfo: Services['applicationInfo']
}

type EventDescription = {
  phrase: string
  dataTypes: readonly string[]
  counts?: Readonly<Record<string, number>>
} & ({ outcome: 'ATTEMPT' | 'SUCCESS' } | { outcome: 'FAILURE'; status: number })

type RequestAuditEvent = {
  name: string
  subjectType?: AuditEvent['subjectType']
  subjectId?: AuditEvent['subjectId']
  description: EventDescription
}

function describeEvent(description: EventDescription, prisonCode?: string): string {
  const { outcome, phrase, dataTypes, counts = {} } = description
  const data = [...dataTypes, ...Object.entries(counts).map(([label, count]) => `${label}: ${count}`)]
  const context = `${data.length ? ` (${data.join(', ')})` : ''}${prisonCode ? ` at ${prisonCode}` : ''}`

  if (outcome === 'FAILURE') {
    const reason = description.status === 403 ? 'access denied' : `error ${description.status}`
    return `User attempted to ${phrase}${context} but it failed (${reason}).`
  }

  return outcome === 'SUCCESS' ? `User ${phrase}${context}.` : `User attempted to ${phrase}${context}.`
}

export default function logAuditEvent(
  { auditService, applicationInfo }: AuditDependencies,
  req: Request,
  res: Response,
  { name, subjectType, subjectId, description }: RequestAuditEvent,
): Promise<void> {
  const { user } = res.locals
  const { username, roles, activeCaseLoadId }: ServiceUser = user

  return auditService.logAuditEvent({
    what: `${name}_${description.outcome}`,
    who: username,
    correlationId: req.id,
    subjectType,
    subjectId,
    details: {
      build: applicationInfo.gitRef,
      userRoles: roles,
      description: describeEvent(description, activeCaseLoadId),
    },
  })
}
