export type ParcelStatus =
  | 'PENDING'
  | 'PACKED'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'CANCELLED'

export interface Parcel {
  id: string
  tracking_number: string
  sender_name: string
  receiver_name: string
  destination: string
  status: ParcelStatus
  allowed_transitions: ParcelStatus[]
  created_at: string
  updated_at: string
}

export interface ParcelPage {
  items: Parcel[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface ParcelCreateInput {
  tracking_number: string
  sender_name: string
  receiver_name: string
  destination: string
}
