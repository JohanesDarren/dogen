// Types shared by API and web app.

export type DocType = 'order_list' | 'invoice' | 'delivery_note' | 'receipt'
export type NumberKey = DocType | 'order'
export type BankAccount = { bank: string; number: string; holder: string }
export type SigPosition = { x: number; y: number } // offset in mm inside the signature area
export type PaymentStatus = 'unpaid' | 'partial' | 'paid'
export type ShipmentStatus = 'scheduled' | 'shipped' | 'delivered'

export const DOC_LABEL: Record<DocType, string> = {
  order_list: 'List Pemesanan',
  invoice: 'Invoice',
  delivery_note: 'Surat Jalan',
  receipt: 'Kwitansi',
}

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'Belum Bayar',
  partial: 'Sebagian',
  paid: 'Lunas',
}

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  scheduled: 'Dijadwalkan',
  shipped: 'Dikirim',
  delivered: 'Diterima',
}

export type Settings = {
  companyName: string
  address: string
  city: string
  phone: string
  email: string
  logoUrl: string | null
  bankAccounts: BankAccount[]
  signerName: string
  signerTitle: string
  signatureUrl: string | null
  defaultSigPosition: SigPosition
  numberFormats: Record<NumberKey, string>
  footerNote: string
}

export type CustomerSnapshot = { name: string; address: string; phone: string; email: string }

export type Customer = CustomerSnapshot & { id: number; notes: string }

export type Product = {
  id: number
  sku: string
  name: string
  unit: string
  defaultPrice: number
  description: string
  active: boolean
}

export type OrderItem = {
  id?: number
  productId: number | null
  sku: string
  name: string
  unit: string
  qty: number
  price: number
  subtotal: number
}

export type Payment = { id: number; orderId: number; date: string; amount: number; method: string; note: string }

export type Shipment = {
  id: number
  orderId: number
  date: string
  driver: string
  vehicleNo: string
  address: string
  status: ShipmentStatus
  notes: string
}

export type DocSummary = {
  id: number
  type: DocType
  number: string
  orderId: number
  shipmentId: number | null
  paymentId: number | null
  issuedDate: string
}

export type OrderSummary = {
  id: number
  number: string
  date: string
  customer: CustomerSnapshot
  total: number
  paid: number
  paymentStatus: PaymentStatus
}

export type OrderDetail = OrderSummary & {
  customerId: number | null
  notes: string
  items: OrderItem[]
  payments: Payment[]
  shipments: Shipment[]
  documents: DocSummary[]
}

/** Frozen data rendered by a document template. */
export type DocSnapshot = {
  company: Omit<Settings, 'numberFormats' | 'defaultSigPosition'>
  customer: CustomerSnapshot
  order: { number: string; date: string; notes: string }
  items: OrderItem[]
  total: number
  paid: number
  remaining: number
  paymentStatus: PaymentStatus
  invoiceNumber?: string
  shipment?: Omit<Shipment, 'id' | 'orderId'>
  payment?: Omit<Payment, 'id' | 'orderId'> & { installment: number; paidToDate: number; remainingAfter: number }
}

export type DocumentFull = DocSummary & { snapshot: DocSnapshot; sigPosition: SigPosition | null }
