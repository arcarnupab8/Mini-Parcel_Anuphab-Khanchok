import axios from 'axios'
import type { TFunction } from 'i18next'

export function getLocalizedError(error: unknown, t: TFunction): string {
  if (!axios.isAxiosError(error)) return t('errors.unexpected')

  const detail: unknown = error.response?.data?.detail
  if (typeof detail === 'string') {
    const duplicate = detail.match(/^Tracking number '(.+)' already exists\.$/)
    if (duplicate) return t('errors.duplicateTracking', { trackingNumber: duplicate[1] })
    if (detail.startsWith('Cannot transition parcel status')) return t('errors.invalidTransition')
    if (detail === 'Parcel not found.') return t('errors.notFound')
  }

  if (error.response?.status === 422) return t('errors.validation')
  if (error.response) return t('errors.requestFailed', { status: error.response.status })
  return t('errors.network')
}
