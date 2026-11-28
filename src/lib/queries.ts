import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import type { Customer, DocType, DocumentFull, OrderDetail, OrderSummary, Product, Settings, CustomerSnapshot, ShipmentStatus } from '../../shared/types'

export const useSettings = () => useQuery({ queryKey: ['settings'], queryFn: () => api<Settings>('/settings') })
export const useProducts = () => useQuery({ queryKey: ['products'], queryFn: () => api<Product[]>('/products') })
export const useCustomers = () => useQuery({ queryKey: ['customers'], queryFn: () => api<Customer[]>('/customers') })
export const useOrders = () => useQuery({ queryKey: ['orders'], queryFn: () => api<OrderSummary[]>('/orders') })
export const useOrder = (id: number) => useQuery({ queryKey: ['orders', id], queryFn: () => api<OrderDetail>(`/orders/${id}`), enabled: id > 0 })
export const useDocument = (id: number) => useQuery({ queryKey: ['documents', id], queryFn: () => api<DocumentFull>(`/documents/${id}`) })

export type ShipmentRow = {
  id: number; orderId: number; date: string; driver: string; vehicleNo: string; address: string
  status: ShipmentStatus; notes: string; orderNumber: string; customer: CustomerSnapshot
  documentId: number | null; documentNumber: string | null
}
export const useShipments = () => useQuery({ queryKey: ['shipments'], queryFn: () => api<ShipmentRow[]>('/shipments') })

export type DocRow = {
  id: number; type: DocType; number: string; orderId: number; issuedDate: string; orderNumber: string; customer: CustomerSnapshot
}
export const useDocuments = (type?: DocType) =>
  useQuery({ queryKey: ['documents', 'list', type ?? 'all'], queryFn: () => api<DocRow[]>(`/documents${type ? `?type=${type}` : ''}`) })

/** Generic mutation that refreshes everything afterwards (small single-user app). */
export function useApiMutation<TVars, TResult = unknown>(fn: (vars: TVars) => Promise<TResult>) {
  const qc = useQueryClient()
  return useMutation({ mutationFn: fn, onSuccess: () => qc.invalidateQueries() })
}

export function useGenerateDocument() {
  return useApiMutation((b: { type: DocType; orderId: number; shipmentId?: number; paymentId?: number }) =>
    api<DocumentFull>('/documents', { method: 'POST', json: b }))
}
