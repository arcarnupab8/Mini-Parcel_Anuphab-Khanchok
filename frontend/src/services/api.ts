import axios from 'axios'
import type { Parcel, ParcelCreateInput, ParcelPage, ParcelStatus } from '../types'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  headers: { 'Content-Type': 'application/json' },
})

export async function getParcels(
  page = 1,
  pageSize = 10,
  status?: ParcelStatus,
  signal?: AbortSignal,
): Promise<ParcelPage> {
  const response = await api.get<ParcelPage>('/parcels', {
    params: { page, page_size: pageSize, status: status || undefined },
    signal,
  })
  return response.data
}

export async function getParcelById(id: string): Promise<Parcel> {
  const response = await api.get<Parcel>(`/parcels/${id}`)
  return response.data
}

export async function createParcel(input: ParcelCreateInput): Promise<Parcel> {
  const response = await api.post<Parcel>('/parcels', input)
  return response.data
}

export async function updateParcelStatus(
  id: string,
  status: ParcelStatus,
): Promise<Parcel> {
  const response = await api.patch<Parcel>(`/parcels/${id}/status`, { status })
  return response.data
}
