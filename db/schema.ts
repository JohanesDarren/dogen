import {
  pgTable, serial, integer, text, varchar, boolean, date, timestamp, jsonb, numeric, bigint,
  uniqueIndex, index,
} from 'drizzle-orm/pg-core'

// Rupiah amounts are stored as whole rupiah (bigint). Quantities allow decimals (e.g. 2.5 kg).
const money = (name: string) => bigint(name, { mode: 'number' })
const created = () => timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
const updated = () => timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()

export type BankAccount = { bank: string; number: string; holder: string }
export type SigPosition = { x: number; y: number }
export type DocType = 'order_list' | 'invoice' | 'delivery_note' | 'receipt'
export type NumberKey = DocType | 'order'

export const DEFAULT_NUMBER_FORMATS: Record<NumberKey, string> = {
  order: 'PO/{YYYY}/{MM}/{SEQ:3}',
  order_list: 'LP/{YYYY}/{MM}/{SEQ:3}',
  invoice: 'INV/{YYYY}/{MM}/{SEQ:3}',
  delivery_note: 'SJ/{YYYY}/{MM}/{SEQ:3}',
  receipt: 'KW/{YYYY}/{MM}/{SEQ:3}',
}

/** Single row (id = 1): company profile + document defaults. */
export const settings = pgTable('settings', {
  id: integer('id').primaryKey().default(1),
  companyName: text('company_name').notNull().default(''),
  address: text('address').notNull().default(''),
  phone: text('phone').notNull().default(''),
  email: text('email').notNull().default(''),
  logoUrl: text('logo_url'),
  bankAccounts: jsonb('bank_accounts').$type<BankAccount[]>().notNull().default([]),
  signerName: text('signer_name').notNull().default(''),
  signerTitle: text('signer_title').notNull().default(''),
  signatureUrl: text('signature_url'),
  defaultSigPosition: jsonb('default_sig_position').$type<SigPosition>().notNull().default({ x: 0, y: 0 }),
  numberFormats: jsonb('number_formats').$type<Record<NumberKey, string>>().notNull().default(DEFAULT_NUMBER_FORMATS),
  footerNote: text('footer_note').notNull().default(''),
  updatedAt: updated(),
})

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  address: text('address').notNull().default(''),
  phone: text('phone').notNull().default(''),
  email: text('email').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: created(),
  updatedAt: updated(),
})

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  sku: varchar('sku', { length: 64 }).notNull().default(''),
  name: text('name').notNull(),
  unit: varchar('unit', { length: 32 }).notNull().default('pcs'),
  defaultPrice: money('default_price').notNull().default(0),
  description: text('description').notNull().default(''),
  active: boolean('active').notNull().default(true),
  createdAt: created(),
  updatedAt: updated(),
})

export type CustomerSnapshot = { name: string; address: string; phone: string; email: string }

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  number: varchar('number', { length: 64 }).notNull().unique(),
  date: date('date').notNull(),
  customerId: integer('customer_id').references(() => customers.id, { onDelete: 'set null' }),
  customer: jsonb('customer_snapshot').$type<CustomerSnapshot>().notNull(),
  notes: text('notes').notNull().default(''),
  // Reserved for PPN/discount later; v1 keeps 0.
  discount: money('discount').notNull().default(0),
  taxPercent: numeric('tax_percent', { precision: 5, scale: 2, mode: 'number' }).notNull().default(0),
  status: varchar('status', { length: 24 }).notNull().default('open'),
  createdAt: created(),
  updatedAt: updated(),
})

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  productId: integer('product_id').references(() => products.id, { onDelete: 'set null' }),
  position: integer('position').notNull().default(0),
  sku: varchar('sku', { length: 64 }).notNull().default(''),
  name: text('name').notNull(),
  unit: varchar('unit', { length: 32 }).notNull().default('pcs'),
  qty: numeric('qty', { precision: 12, scale: 3, mode: 'number' }).notNull(),
  price: money('price').notNull(),
  subtotal: money('subtotal').notNull(),
}, (t) => [index('order_items_order_idx').on(t.orderId)])

export const shipments = pgTable('shipments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  driver: text('driver').notNull().default(''),
  vehicleNo: varchar('vehicle_no', { length: 32 }).notNull().default(''),
  address: text('address').notNull().default(''),
  status: varchar('status', { length: 24 }).notNull().default('scheduled'), // scheduled | shipped | delivered
  notes: text('notes').notNull().default(''),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [index('shipments_order_idx').on(t.orderId), index('shipments_date_idx').on(t.date)])

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  date: date('date').notNull(),
  amount: money('amount').notNull(),
  method: varchar('method', { length: 32 }).notNull().default('transfer'),
  note: text('note').notNull().default(''),
  createdAt: created(),
}, (t) => [index('payments_order_idx').on(t.orderId)])

export const documents = pgTable('documents', {
  id: serial('id').primaryKey(),
  type: varchar('type', { length: 24 }).$type<DocType>().notNull(),
  number: varchar('number', { length: 64 }).notNull(),
  orderId: integer('order_id').notNull().references(() => orders.id, { onDelete: 'cascade' }),
  shipmentId: integer('shipment_id').references(() => shipments.id, { onDelete: 'set null' }),
  paymentId: integer('payment_id').references(() => payments.id, { onDelete: 'set null' }),
  issuedDate: date('issued_date').notNull(),
  snapshot: jsonb('snapshot').$type<Record<string, unknown>>().notNull(),
  sigPosition: jsonb('sig_position').$type<SigPosition>(),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => [
  uniqueIndex('documents_type_number_uq').on(t.type, t.number),
  index('documents_order_idx').on(t.orderId),
])

/** Atomic per-period counters for document numbers. */
export const numberSequences = pgTable('number_sequences', {
  key: varchar('key', { length: 24 }).notNull(),
  period: varchar('period', { length: 8 }).notNull(),
  lastSeq: integer('last_seq').notNull().default(0),
}, (t) => [uniqueIndex('number_sequences_uq').on(t.key, t.period)])
