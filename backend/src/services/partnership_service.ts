import {
  listPartnerships as queryPartnerships,
  type PartnershipFilter,
  type PartnershipOptions,
} from '../analytics/partnerships.js'

export async function listPartnerships(
  filter: PartnershipFilter,
  options: PartnershipOptions,
) {
  return queryPartnerships(filter, options)
}