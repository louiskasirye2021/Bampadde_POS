// Mock data for the POS system

export interface Product {
  id: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  lowStockThreshold: number;
  image?: string;
}

export interface DaySession {
  id: string;
  date: Date; // The date "Begin Day" was clicked
  startTime: Date;
  endTime?: Date;
  staffName: string;
  staffId: string;
  status: 'active' | 'ended';
}

export interface Order {
  id: string;
  tableNumber: string;
  tableColor: string;
  waiterName: string;
  items: OrderItem[];
  total: number;
  status: 'waiting' | 'paid' | 'cancelled' | 'voided';
  timestamp: Date;
  paymentMethod?: string;
  sessionId?: string; // Link to DaySession
  sessionDate?: Date; // Date of the session, not clock date
  amountPaid?: number;
  change?: number;
  discount?: number;
  discountReason?: string;
  // Advanced table management
  isMerged?: boolean; // True if this table is merged with others
  mergedTableIds?: string[]; // IDs of orders that were merged into this one
  originalTables?: string[]; // Original table numbers for merged tables (e.g., ["12 WHITE", "13 BLUE"])
  mergedBy?: string; // Staff who merged the tables
  mergedAt?: Date;
  transferHistory?: TableTransfer[]; // History of table transfers
  splitPayments?: SplitPayment[]; // History of split/partial payments
  paidItemIds?: string[]; // IDs of items that have been paid for
  remainingBalance?: number; // Balance still owed after partial payments
}

export interface OrderItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  total: number;
  itemId?: string; // Unique ID for this item instance
  isPaid?: boolean; // True if this item has been paid for
  paidBy?: string; // Customer name or identifier who paid for this item
  paidAt?: Date;
  paymentId?: string; // Links to the split payment record
  // Quantity-based split payment support
  quantityPaid?: number; // How many units have been paid for (used for quantity splits)
  quantityRemaining?: number; // How many units are still unpaid
  quantitySplits?: QuantitySplitRecord[]; // Track individual quantity allocations
}

export interface QuantitySplitRecord {
  id: string;
  quantity: number; // How many units this customer paid for
  paidBy?: string; // Customer name
  paymentMethod: string;
  amount: number; // Amount paid for this quantity
  paidAt: Date;
  processedBy: string;
  receiptId?: string;
}

export interface TableTransfer {
  id: string;
  fromTable: string; // e.g., "12 WHITE"
  toTable: string; // e.g., "15 BLUE"
  transferredBy: string;
  transferredAt: Date;
  reason?: string;
}

export interface SplitPayment {
  id: string;
  orderId: string;
  paidBy?: string; // Customer name or identifier
  items: OrderItem[]; // Items paid in this split (full items for traditional split)
  amount: number;
  paymentMethod: string;
  paidAt: Date;
  processedBy: string; // Staff who processed this payment
  receiptId?: string; // Link to receipt
  // Quantity-based split support
  isQuantityBased?: boolean; // True if this is a quantity-based split
  quantityAllocations?: QuantityAllocation[]; // Detailed quantity allocations
}

export interface QuantityAllocation {
  itemId: string;
  productId: string;
  productName: string;
  quantity: number; // Quantity allocated to this payment
  pricePerUnit: number;
  total: number;
}

export interface User {
  id: string;
  name: string;
  role: 'admin' | 'waiter';
  pin: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  items: { productId: string; quantity: number; cost: number }[];
  total: number;
  status: 'pending' | 'received' | 'cancelled';
  date: Date;
}

export interface PaymentHistory {
  id: string;
  expenseId: string;
  paymentType: 'Partial' | 'Full';
  previousAmountPaid: number;
  additionalAmountPaid: number;
  newTotalAmountPaid: number;
  balanceAfterPayment: number;
  dateOfTransaction: Date;
  recordedBy: string;
  appliesTo?: string; // Description of what this payment covers
}

export interface Expense {
  id: string;
  date: Date;
  itemPurchased: string;
  quantity: number;
  costPerItem: number;
  currentExpenseCost: number; // Just this expense (quantity × costPerItem)
  carriedForwardBalance: number; // Previous unpaid balance from same supplier
  previousExpenseIds: string[]; // IDs of expenses whose balances were carried forward
  totalCost: number; // currentExpenseCost + carriedForwardBalance
  amountPaid: number;
  balanceRemaining: number; // totalCost - amountPaid
  supplier: string;
  paymentStatus: 'Paid' | 'Not Paid' | 'Partial';
  category: string;
  addedBy: string;
  paymentHistory: PaymentHistory[];
  lastPaymentDate?: Date;
  isConsolidated: boolean; // True if this expense includes carried forward balance
  consolidatedFrom?: Date; // Date of the last consolidated expense
  // Legacy fields for backward compatibility
  description?: string;
  amount?: number;
}

export interface ActivityLog {
  id: string;
  userId: string;
  userName: string;
  action: string;
  timestamp: Date;
  details: string;
}

export interface DamagedProduct {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  reason: string;
  date: Date;
  recordedBy: string;
}

export interface CreditSale {
  id: string;
  customerName: string;
  customerContact: string;
  items: OrderItem[];
  total: number;
  amountPaid: number;
  amountOwed: number;
  date: Date;
  status: 'pending' | 'partial' | 'paid';
  recordedBy: string;
  tableInfo: string;
}

export const mockProducts: Product[] = [
  // BEERS - Nile Breweries
  { id: 'p1', name: 'Nile', category: 'Beer', price: 5000, cost: 3500, stock: 120, lowStockThreshold: 30 },
  { id: 'p2', name: 'Club', category: 'Beer', price: 5000, cost: 3500, stock: 100, lowStockThreshold: 30 },
  { id: 'p3', name: 'Castle Lite', category: 'Beer', price: 5000, cost: 3500, stock: 80, lowStockThreshold: 30 },
  { id: 'p4', name: 'Eagle', category: 'Beer', price: 5000, cost: 3500, stock: 90, lowStockThreshold: 30 },

  // BEERS - East African Breweries
  { id: 'p5', name: 'Guinness Stout', category: 'Beer', price: 5000, cost: 3500, stock: 60, lowStockThreshold: 25 },
  { id: 'p6', name: 'Guinness Smooth', category: 'Beer', price: 5000, cost: 3500, stock: 50, lowStockThreshold: 25 },
  { id: 'p7', name: 'Tusker Lager', category: 'Beer', price: 5000, cost: 3500, stock: 70, lowStockThreshold: 30 },
  { id: 'p8', name: 'Tusker Malt', category: 'Beer', price: 5000, cost: 3500, stock: 60, lowStockThreshold: 25 },
  { id: 'p9', name: 'Tusker Lite', category: 'Beer', price: 5000, cost: 3500, stock: 55, lowStockThreshold: 25 },
  { id: 'p10', name: 'Bell', category: 'Beer', price: 5000, cost: 3500, stock: 80, lowStockThreshold: 30 },
  { id: 'p11', name: 'Bell Citrus', category: 'Beer', price: 5000, cost: 3500, stock: 60, lowStockThreshold: 25 },
  { id: 'p12', name: 'Smirnoff Black', category: 'Beer', price: 6000, cost: 4000, stock: 50, lowStockThreshold: 20 },
  { id: 'p13', name: 'Smirnoff Red', category: 'Beer', price: 6000, cost: 4000, stock: 50, lowStockThreshold: 20 },
  { id: 'p14', name: 'Smirnoff Guarana', category: 'Beer', price: 6000, cost: 4000, stock: 45, lowStockThreshold: 20 },
  { id: 'p15', name: 'Chairman ESB', category: 'Beer', price: 5000, cost: 3500, stock: 40, lowStockThreshold: 20 },
  { id: 'p16', name: 'Pilsner', category: 'Beer', price: 5000, cost: 3500, stock: 50, lowStockThreshold: 25 },

  // BEERS - Imported
  { id: 'p17', name: 'Heineken Bottle', category: 'Beer', price: 10000, cost: 7000, stock: 30, lowStockThreshold: 15 },
  { id: 'p18', name: 'Heineken Can', category: 'Beer', price: 15000, cost: 10500, stock: 25, lowStockThreshold: 10 },
  { id: 'p19', name: '8.6 Can', category: 'Beer', price: 12000, cost: 8400, stock: 20, lowStockThreshold: 10 },

  // CIDERS
  { id: 'p20', name: 'Tusker Cider', category: 'Ciders', price: 6000, cost: 4000, stock: 40, lowStockThreshold: 15 },
  { id: 'p21', name: 'Savanna', category: 'Ciders', price: 10000, cost: 7000, stock: 30, lowStockThreshold: 10 },
  { id: 'p22', name: 'Hunter\'s Dry', category: 'Ciders', price: 10000, cost: 7000, stock: 25, lowStockThreshold: 10 },

  // WHISKEY - Bond 7
  { id: 'p23', name: 'Bond 7 (PET)', category: 'Spirits', price: 10000, cost: 7000, stock: 15, lowStockThreshold: 5 },
  { id: 'p24', name: 'Bond 7 1/4', category: 'Spirits', price: 15000, cost: 10500, stock: 12, lowStockThreshold: 5 },
  { id: 'p25', name: 'Bond 7 1/2', category: 'Spirits', price: 30000, cost: 21000, stock: 10, lowStockThreshold: 5 },
  { id: 'p26', name: 'Bond 7 750ml', category: 'Spirits', price: 55000, cost: 38500, stock: 8, lowStockThreshold: 3 },
  { id: 'p27', name: 'Bond 7 Honey 750ml', category: 'Spirits', price: 60000, cost: 42000, stock: 6, lowStockThreshold: 3 },

  // WHISKEY - Premium
  { id: 'p28', name: 'Jack Daniels 750ml (Shot)', category: 'Spirits', price: 8000, cost: 5000, stock: 50, lowStockThreshold: 15 },
  { id: 'p29', name: 'Jack Daniels 750ml (Bottle)', category: 'Spirits', price: 180000, cost: 126000, stock: 4, lowStockThreshold: 2 },
  { id: 'p30', name: 'Jameson 1/2 (Shot)', category: 'Spirits', price: 8000, cost: 5000, stock: 50, lowStockThreshold: 15 },
  { id: 'p31', name: 'Jameson 1/2 (Bottle)', category: 'Spirits', price: 75000, cost: 52500, stock: 6, lowStockThreshold: 3 },
  { id: 'p32', name: 'Jameson 750ml', category: 'Spirits', price: 140000, cost: 98000, stock: 5, lowStockThreshold: 2 },
  { id: 'p33', name: 'Jameson 1ltr', category: 'Spirits', price: 165000, cost: 115500, stock: 4, lowStockThreshold: 2 },
  { id: 'p34', name: 'Jameson Black Barrel', category: 'Spirits', price: 200000, cost: 140000, stock: 3, lowStockThreshold: 1 },
  { id: 'p35', name: 'Singleton (12-Yrs)', category: 'Spirits', price: 200000, cost: 140000, stock: 3, lowStockThreshold: 1 },

  // WHISKEY - Johnnie Walker
  { id: 'p36', name: 'JW Red Label 1/2 (Shot)', category: 'Spirits', price: 8000, cost: 5000, stock: 50, lowStockThreshold: 15 },
  { id: 'p37', name: 'JW Red Label 1/2 (Bottle)', category: 'Spirits', price: 80000, cost: 56000, stock: 6, lowStockThreshold: 3 },
  { id: 'p38', name: 'JW Red Label 750ml', category: 'Spirits', price: 120000, cost: 84000, stock: 5, lowStockThreshold: 2 },
  { id: 'p39', name: 'JW Black Label 1/2 (Shot)', category: 'Spirits', price: 8000, cost: 5000, stock: 50, lowStockThreshold: 15 },
  { id: 'p40', name: 'JW Black Label 1/2 (Bottle)', category: 'Spirits', price: 90000, cost: 63000, stock: 5, lowStockThreshold: 3 },
  { id: 'p41', name: 'JW Black Label 750ml', category: 'Spirits', price: 150000, cost: 105000, stock: 4, lowStockThreshold: 2 },
  { id: 'p42', name: 'JW Double Black', category: 'Spirits', price: 260000, cost: 182000, stock: 2, lowStockThreshold: 1 },

  // WHISKEY - Other
  { id: 'p43', name: 'Black & White 1/2', category: 'Spirits', price: 35000, cost: 24500, stock: 8, lowStockThreshold: 3 },
  { id: 'p44', name: 'Black & White 750ml', category: 'Spirits', price: 65000, cost: 45500, stock: 6, lowStockThreshold: 3 },
  { id: 'p45', name: 'The Famous Grouse', category: 'Spirits', price: 65000, cost: 45500, stock: 6, lowStockThreshold: 3 },
  { id: 'p46', name: 'Capt. Morgan 1/4', category: 'Spirits', price: 15000, cost: 10500, stock: 10, lowStockThreshold: 5 },
  { id: 'p47', name: 'Capt. Morgan 750ml', category: 'Spirits', price: 55000, cost: 38500, stock: 6, lowStockThreshold: 3 },

  // GIN - UG Premium
  { id: 'p48', name: 'UG Prem (PET)', category: 'Spirits', price: 8000, cost: 5600, stock: 15, lowStockThreshold: 5 },
  { id: 'p49', name: 'UG Prem 1/4', category: 'Spirits', price: 10000, cost: 7000, stock: 12, lowStockThreshold: 5 },
  { id: 'p50', name: 'UG Prem 1/2', category: 'Spirits', price: 25000, cost: 17500, stock: 10, lowStockThreshold: 5 },
  { id: 'p51', name: 'UG Prem 750ml', category: 'Spirits', price: 50000, cost: 35000, stock: 8, lowStockThreshold: 3 },

  // GIN - UG Coconut
  { id: 'p52', name: 'UG Coconut (PET)', category: 'Spirits', price: 8000, cost: 5600, stock: 15, lowStockThreshold: 5 },
  { id: 'p53', name: 'UG Coconut 1/4', category: 'Spirits', price: 10000, cost: 7000, stock: 12, lowStockThreshold: 5 },
  { id: 'p54', name: 'UG Coconut 1/2', category: 'Spirits', price: 25000, cost: 17500, stock: 10, lowStockThreshold: 5 },
  { id: 'p55', name: 'UG Coconut 750ml', category: 'Spirits', price: 50000, cost: 35000, stock: 8, lowStockThreshold: 3 },

  // GIN - Other
  { id: 'p56', name: 'UG Lemon & Ginger 1/4', category: 'Spirits', price: 15000, cost: 10500, stock: 10, lowStockThreshold: 5 },
  { id: 'p57', name: 'UG Lemon & Ginger 750ml', category: 'Spirits', price: 60000, cost: 42000, stock: 6, lowStockThreshold: 3 },
  { id: 'p58', name: 'Gilbey\'s 1/4', category: 'Spirits', price: 15000, cost: 10500, stock: 10, lowStockThreshold: 5 },
  { id: 'p59', name: 'Gilbey\'s 750ml', category: 'Spirits', price: 55000, cost: 38500, stock: 6, lowStockThreshold: 3 },
  { id: 'p60', name: 'Tanqueray', category: 'Spirits', price: 120000, cost: 84000, stock: 4, lowStockThreshold: 2 },
  { id: 'p61', name: 'Gordons 750', category: 'Spirits', price: 80000, cost: 56000, stock: 5, lowStockThreshold: 3 },

  // VODKA
  { id: 'p62', name: 'Smirnoff Vodka 1/4', category: 'Spirits', price: 15000, cost: 10500, stock: 12, lowStockThreshold: 5 },
  { id: 'p63', name: 'Smirnoff Vodka 1/2', category: 'Spirits', price: 25000, cost: 17500, stock: 10, lowStockThreshold: 5 },
  { id: 'p64', name: 'Smirnoff Vodka 750ml', category: 'Spirits', price: 50000, cost: 35000, stock: 8, lowStockThreshold: 3 },

  // TEQUILA
  { id: 'p65', name: 'Olmeca Silver (Shot)', category: 'Spirits', price: 8000, cost: 5000, stock: 50, lowStockThreshold: 15 },
  { id: 'p66', name: 'Olmeca Silver (Bottle)', category: 'Spirits', price: 180000, cost: 126000, stock: 3, lowStockThreshold: 1 },
  { id: 'p67', name: 'Olmeca Gold (Shot)', category: 'Spirits', price: 8000, cost: 5000, stock: 50, lowStockThreshold: 15 },
  { id: 'p68', name: 'Olmeca Gold (Bottle)', category: 'Spirits', price: 180000, cost: 126000, stock: 3, lowStockThreshold: 1 },

  // SHERRYS
  { id: 'p69', name: 'V&A 1/4', category: 'Spirits', price: 15000, cost: 10500, stock: 10, lowStockThreshold: 5 },
  { id: 'p70', name: 'V&A 750ml', category: 'Spirits', price: 55000, cost: 38500, stock: 6, lowStockThreshold: 3 },

  // WINES - Sweet
  { id: 'p71', name: '4 Cousins Red (Glass)', category: 'Wine', price: 12000, cost: 7000, stock: 100, lowStockThreshold: 20 },
  { id: 'p72', name: '4 Cousins Red (Bottle)', category: 'Wine', price: 50000, cost: 30000, stock: 15, lowStockThreshold: 5 },
  { id: 'p73', name: '4 Cousins Red 1.5ltr', category: 'Wine', price: 100000, cost: 60000, stock: 8, lowStockThreshold: 3 },
  { id: 'p74', name: '4 Cousins White (Glass)', category: 'Wine', price: 12000, cost: 7000, stock: 100, lowStockThreshold: 20 },
  { id: 'p75', name: '4 Cousins White (Bottle)', category: 'Wine', price: 50000, cost: 30000, stock: 15, lowStockThreshold: 5 },
  { id: 'p76', name: 'Robertson Red', category: 'Wine', price: 60000, cost: 36000, stock: 10, lowStockThreshold: 3 },
  { id: 'p77', name: 'Robertson White', category: 'Wine', price: 60000, cost: 36000, stock: 10, lowStockThreshold: 3 },
  { id: 'p78', name: '4th Street Red (Glass)', category: 'Wine', price: 12000, cost: 7000, stock: 80, lowStockThreshold: 20 },
  { id: 'p79', name: '4th Street Red (Bottle)', category: 'Wine', price: 60000, cost: 36000, stock: 12, lowStockThreshold: 5 },
  { id: 'p80', name: 'Serengeti Red', category: 'Wine', price: 60000, cost: 36000, stock: 10, lowStockThreshold: 3 },
  { id: 'p81', name: 'Serengeti White', category: 'Wine', price: 60000, cost: 36000, stock: 10, lowStockThreshold: 3 },
  { id: 'p82', name: 'Sweet Lips Red', category: 'Wine', price: 55000, cost: 33000, stock: 10, lowStockThreshold: 3 },
  { id: 'p83', name: '7 Hills', category: 'Wine', price: 60000, cost: 36000, stock: 8, lowStockThreshold: 3 },
  { id: 'p84', name: 'JP Chenet', category: 'Wine', price: 80000, cost: 48000, stock: 6, lowStockThreshold: 2 },

  // WINES - Dry
  { id: 'p85', name: '4 Cousins Red Dry (Glass)', category: 'Wine', price: 15000, cost: 9000, stock: 80, lowStockThreshold: 20 },
  { id: 'p86', name: '4 Cousins Red Dry (Bottle)', category: 'Wine', price: 60000, cost: 36000, stock: 12, lowStockThreshold: 5 },
  { id: 'p87', name: '4 Cousins White Dry (Glass)', category: 'Wine', price: 15000, cost: 9000, stock: 80, lowStockThreshold: 20 },
  { id: 'p88', name: '4 Cousins White Dry (Bottle)', category: 'Wine', price: 60000, cost: 36000, stock: 12, lowStockThreshold: 5 },
  { id: 'p89', name: 'KWV Red (Glass)', category: 'Wine', price: 15000, cost: 9000, stock: 70, lowStockThreshold: 20 },
  { id: 'p90', name: 'KWV Red (Bottle)', category: 'Wine', price: 65000, cost: 39000, stock: 10, lowStockThreshold: 3 },
  { id: 'p91', name: 'Nederburg Red (Glass)', category: 'Wine', price: 15000, cost: 9000, stock: 70, lowStockThreshold: 20 },
  { id: 'p92', name: 'Nederburg Red (Bottle)', category: 'Wine', price: 70000, cost: 42000, stock: 8, lowStockThreshold: 3 },

  // CREAMS
  { id: 'p93', name: 'Bailey\'s', category: 'Wine', price: 130000, cost: 91000, stock: 5, lowStockThreshold: 2 },

  // SOFT DRINKS - Coca Cola
  { id: 'p94', name: 'Coke', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 150, lowStockThreshold: 40 },
  { id: 'p95', name: 'Fanta', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 120, lowStockThreshold: 40 },
  { id: 'p96', name: 'Sprite', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 130, lowStockThreshold: 40 },
  { id: 'p97', name: 'Stoney', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 100, lowStockThreshold: 30 },
  { id: 'p98', name: 'Krest', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 90, lowStockThreshold: 30 },
  { id: 'p99', name: 'Novida', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 80, lowStockThreshold: 30 },

  // SOFT DRINKS - Crown Beverages
  { id: 'p100', name: 'Pepsi', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 120, lowStockThreshold: 40 },
  { id: 'p101', name: 'Mirinda Fruity', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 90, lowStockThreshold: 30 },
  { id: 'p102', name: 'Mirinda Apple', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 80, lowStockThreshold: 30 },
  { id: 'p103', name: 'Mirinda Pineapple', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 85, lowStockThreshold: 30 },
  { id: 'p104', name: 'Mirinda Orange', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 95, lowStockThreshold: 30 },
  { id: 'p105', name: 'Mt. Dew', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 70, lowStockThreshold: 30 },
  { id: 'p106', name: 'Evervess', category: 'Soft Drinks', price: 2000, cost: 1200, stock: 75, lowStockThreshold: 30 },

  // ENERGY DRINKS
  { id: 'p107', name: 'Red Bull', category: 'Soft Drinks', price: 10000, cost: 6500, stock: 40, lowStockThreshold: 15 },
  { id: 'p108', name: 'Rock Boom', category: 'Soft Drinks', price: 3000, cost: 2000, stock: 60, lowStockThreshold: 20 },

  // JUICES
  { id: 'p109', name: 'Juice 300ml', category: 'Soft Drinks', price: 3000, cost: 1800, stock: 80, lowStockThreshold: 25 },
  { id: 'p110', name: 'Juice 500ml', category: 'Soft Drinks', price: 5000, cost: 3000, stock: 60, lowStockThreshold: 20 },
  { id: 'p111', name: 'Minute Maid', category: 'Soft Drinks', price: 3000, cost: 1800, stock: 70, lowStockThreshold: 25 },
  { id: 'p112', name: 'Oner', category: 'Soft Drinks', price: 3000, cost: 1800, stock: 65, lowStockThreshold: 20 },

  // WATER
  { id: 'p113', name: 'Rwenzori 500ml', category: 'Soft Drinks', price: 2000, cost: 1000, stock: 150, lowStockThreshold: 50 },
  { id: 'p114', name: 'Rwenzori 1.5 ltr', category: 'Soft Drinks', price: 3000, cost: 1500, stock: 100, lowStockThreshold: 30 },

  // TEA & COFFEE
  { id: 'p115', name: 'Black Tea', category: 'Soft Drinks', price: 5000, cost: 2000, stock: 100, lowStockThreshold: 20 },
  { id: 'p116', name: 'African Tea', category: 'Soft Drinks', price: 6000, cost: 2500, stock: 80, lowStockThreshold: 20 },
  { id: 'p117', name: 'Dawa Tea', category: 'Soft Drinks', price: 5000, cost: 2000, stock: 70, lowStockThreshold: 20 },
  { id: 'p118', name: 'Lemon Tea', category: 'Soft Drinks', price: 5000, cost: 2000, stock: 75, lowStockThreshold: 20 },
  { id: 'p119', name: 'Coffee', category: 'Soft Drinks', price: 10000, cost: 4000, stock: 60, lowStockThreshold: 15 },
  { id: 'p120', name: 'African Coffee', category: 'Soft Drinks', price: 10000, cost: 4000, stock: 50, lowStockThreshold: 15 },

  // COCKTAILS
  { id: 'p121', name: 'Classic Mojito', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p122', name: 'Passion of the Pearl', category: 'Cocktails', price: 30000, cost: 12000, stock: 999, lowStockThreshold: 0 },
  { id: 'p123', name: 'Margarita', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p124', name: 'Blue Lagoon', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p125', name: 'Long Island', category: 'Cocktails', price: 30000, cost: 12000, stock: 999, lowStockThreshold: 0 },
  { id: 'p126', name: 'Tequila Sunrise', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p127', name: 'Whiskey Sour', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p128', name: 'Rainbow Rush', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p129', name: 'Blue Island', category: 'Cocktails', price: 30000, cost: 12000, stock: 999, lowStockThreshold: 0 },
  { id: 'p130', name: 'Cosmopolitan', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p131', name: 'Appletini', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
  { id: 'p132', name: 'White Russian', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },

  // SHOOTERS
  { id: 'p133', name: 'B52', category: 'Cocktails', price: 15000, cost: 6000, stock: 999, lowStockThreshold: 0 },
  { id: 'p134', name: 'Jamaican Vodka', category: 'Cocktails', price: 15000, cost: 6000, stock: 999, lowStockThreshold: 0 },
  { id: 'p135', name: 'POP', category: 'Cocktails', price: 15000, cost: 6000, stock: 999, lowStockThreshold: 0 },

  // MOCKTAILS
  { id: 'p136', name: 'Classic Lemonade', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p137', name: 'Peach Lemonade', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p138', name: 'Blue Lagoon Lemonade', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p139', name: 'Strawberry Lemonade', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p140', name: 'Passion Fruit Nojito', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p141', name: 'Strawberry Nojito', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p142', name: 'Classic Nojito', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p143', name: 'Bubble Gum Nojito', category: 'Cocktails', price: 20000, cost: 8000, stock: 999, lowStockThreshold: 0 },
  { id: 'p144', name: 'Gummy Lagoon', category: 'Cocktails', price: 25000, cost: 10000, stock: 999, lowStockThreshold: 0 },
];

export const mockUsers: User[] = [
  { id: 'u1', name: 'Admin', role: 'admin', pin: '1234' },
  { id: 'u2', name: 'Rogers', role: 'waiter', pin: '5678' },
  { id: 'u3', name: 'Ivan', role: 'waiter', pin: '9012' },
  { id: 'u4', name: 'Brian', role: 'waiter', pin: '3456' },
  { id: 'u5', name: 'Louis', role: 'waiter', pin: '7890' },
  { id: 'u6', name: 'Ansel', role: 'waiter', pin: '2345' },
  { id: 'u7', name: 'Ruth', role: 'waiter', pin: '6789' },
];

export const mockSuppliers: Supplier[] = [
  { id: 's1', name: 'Uganda Breweries Ltd', contact: '+256 700 123456', email: 'sales@ubl.ug' },
  { id: 's2', name: 'East African Beverages', contact: '+256 700 234567', email: 'info@eab.ug' },
  { id: 's3', name: 'Quality Snacks Suppliers', contact: '+256 700 345678', email: 'sales@qss.ug' },
];

export const categories = ['Beer', 'Spirits', 'Wine', 'Cocktails', 'Soft Drinks'];
export const tableColors = ['WHITE', 'YELLOW', 'BROWN', 'BLUE'];
export const paymentMethods = ['Cash', 'Card', 'Mobile Money'];

export type View = 'pos' | 'waiting' | 'inventory' | 'reports' | 'admin' | 'damaged' | 'credit' | 'sales';