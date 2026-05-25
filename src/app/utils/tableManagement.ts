import { Order, OrderItem, TableTransfer, SplitPayment, QuantityAllocation, QuantitySplitRecord } from './mockData';

// Generate unique item IDs for all items in an order
export function addItemIdsToOrder(order: Order): Order {
  return {
    ...order,
    items: order.items.map((item, index) => ({
      ...item,
      itemId: item.itemId || `ITEM-${order.id}-${index}-${Date.now()}`,
    })),
    remainingBalance: order.remainingBalance ?? order.total,
  };
}

// Merge multiple orders into one
export function mergeOrders(
  orders: Order[],
  targetOrderId: string,
  mergedBy: string
): Order {
  const targetOrder = orders.find(o => o.id === targetOrderId);
  if (!targetOrder) {
    throw new Error('Target order not found');
  }

  // Collect all items from all orders
  const allItems: OrderItem[] = [];
  const originalTables: string[] = [];
  const mergedTableIds: string[] = [];

  orders.forEach(order => {
    // Add items with unique IDs
    order.items.forEach((item, index) => {
      allItems.push({
        ...item,
        itemId: item.itemId || `ITEM-${order.id}-${index}-${Date.now()}`,
        isPaid: item.isPaid || false,
      });
    });

    // Track original tables
    if (order.isMerged && order.originalTables) {
      originalTables.push(...order.originalTables);
    } else {
      originalTables.push(`${order.tableNumber} ${order.tableColor}`);
    }

    // Track merged order IDs
    if (order.id !== targetOrderId) {
      mergedTableIds.push(order.id);
      if (order.mergedTableIds) {
        mergedTableIds.push(...order.mergedTableIds);
      }
    }
  });

  const totalAmount = allItems.reduce((sum, item) => sum + item.total, 0);
  const paidAmount = allItems
    .filter(item => item.isPaid)
    .reduce((sum, item) => sum + item.total, 0);

  return {
    ...targetOrder,
    items: allItems,
    total: totalAmount,
    remainingBalance: totalAmount - paidAmount,
    isMerged: true,
    mergedTableIds,
    originalTables,
    mergedBy,
    mergedAt: new Date(),
  };
}

// Transfer order to new table
export function transferTable(
  order: Order,
  newTableNumber: string,
  newTableColor: string,
  transferredBy: string,
  reason?: string
): Order {
  const oldTable = `${order.tableNumber} ${order.tableColor}`;
  const newTable = `${newTableNumber} ${newTableColor}`;

  const transfer: TableTransfer = {
    id: `TRF-${Date.now()}`,
    fromTable: oldTable,
    toTable: newTable,
    transferredBy,
    transferredAt: new Date(),
    reason,
  };

  return {
    ...order,
    tableNumber: newTableNumber,
    tableColor: newTableColor,
    transferHistory: [...(order.transferHistory || []), transfer],
  };
}

// Process split payment
export function processSplitPayment(
  order: Order,
  selectedItems: OrderItem[],
  paymentMethod: string,
  processedBy: string,
  customerName?: string
): { updatedOrder: Order; splitPayment: SplitPayment; receiptId: string } {
  const paymentId = `SPLIT-${Date.now()}`;
  const receiptId = `RCP-${Date.now()}`;
  
  const paymentAmount = selectedItems.reduce((sum, item) => sum + item.total, 0);

  // Mark selected items as paid
  const updatedItems = order.items.map(item => {
    const isPaidNow = selectedItems.some(si => si.itemId === item.itemId);
    if (isPaidNow) {
      return {
        ...item,
        isPaid: true,
        paidBy: customerName,
        paidAt: new Date(),
        paymentId,
      };
    }
    return item;
  });

  // Calculate remaining balance
  const totalPaid = updatedItems
    .filter(item => item.isPaid)
    .reduce((sum, item) => sum + item.total, 0);
  const remainingBalance = order.total - totalPaid;

  const splitPayment: SplitPayment = {
    id: paymentId,
    orderId: order.id,
    paidBy: customerName,
    items: selectedItems.map(item => ({
      ...item,
      isPaid: true,
      paidBy: customerName,
      paidAt: new Date(),
      paymentId,
    })),
    amount: paymentAmount,
    paymentMethod,
    paidAt: new Date(),
    processedBy,
    receiptId,
  };

  const updatedOrder: Order = {
    ...order,
    items: updatedItems,
    remainingBalance,
    splitPayments: [...(order.splitPayments || []), splitPayment],
    paidItemIds: [
      ...(order.paidItemIds || []),
      ...selectedItems.map(i => i.itemId || '').filter(Boolean),
    ],
  };

  return { updatedOrder, splitPayment, receiptId };
}

// Check if order is fully paid
export function isOrderFullyPaid(order: Order): boolean {
  if (!order.items || order.items.length === 0) return false;
  return order.items.every(item => item.isPaid);
}

// Get unpaid items from order
export function getUnpaidItems(order: Order): OrderItem[] {
  return order.items.filter(item => !item.isPaid);
}

// Get paid items from order
export function getPaidItems(order: Order): OrderItem[] {
  return order.items.filter(item => item.isPaid);
}

// Process quantity-based split payment
export interface CustomerPayment {
  customerName: string;
  allocations: QuantityAllocation[];
  total: number;
  paymentMethod: string;
}

export function processQuantitySplitPayment(
  order: Order,
  customerPayments: CustomerPayment[],
  processedBy: string
): { updatedOrder: Order; splitPayments: SplitPayment[]; receiptIds: Map<string, string> } {
  const splitPayments: SplitPayment[] = [];
  const receiptIds = new Map<string, string>();

  // Clone the order items
  let updatedItems = [...order.items];

  // Process each customer payment
  customerPayments.forEach(customerPayment => {
    const paymentId = `QSPLIT-${Date.now()}-${Math.random()}`;
    const receiptId = `RCP-${Date.now()}-${Math.random()}`;

    receiptIds.set(customerPayment.customerName, receiptId);

    // Update items based on quantity allocations
    customerPayment.allocations.forEach(allocation => {
      const itemIndex = updatedItems.findIndex(item => item.itemId === allocation.itemId);
      if (itemIndex === -1) return;

      const item = updatedItems[itemIndex];
      const quantityPaid = (item.quantityPaid ?? 0) + allocation.quantity;
      const quantityRemaining = item.quantity - quantityPaid;

      // Create quantity split record
      const splitRecord: QuantitySplitRecord = {
        id: paymentId,
        quantity: allocation.quantity,
        paidBy: customerPayment.customerName,
        paymentMethod: customerPayment.paymentMethod,
        amount: allocation.total,
        paidAt: new Date(),
        processedBy,
        receiptId,
      };

      // Update the item
      updatedItems[itemIndex] = {
        ...item,
        quantityPaid,
        quantityRemaining,
        isPaid: quantityRemaining === 0,
        quantitySplits: [...(item.quantitySplits ?? []), splitRecord],
      };

      // If fully paid, set paidBy and paidAt
      if (quantityRemaining === 0) {
        updatedItems[itemIndex] = {
          ...updatedItems[itemIndex],
          paidBy: customerPayment.customerName,
          paidAt: new Date(),
          paymentId,
        };
      }
    });

    // Create split payment record
    const splitPayment: SplitPayment = {
      id: paymentId,
      orderId: order.id,
      paidBy: customerPayment.customerName,
      items: [], // No full items for quantity splits
      amount: customerPayment.total,
      paymentMethod: customerPayment.paymentMethod,
      paidAt: new Date(),
      processedBy,
      receiptId,
      isQuantityBased: true,
      quantityAllocations: customerPayment.allocations,
    };

    splitPayments.push(splitPayment);
  });

  // Calculate remaining balance
  const totalPaid = updatedItems.reduce((sum, item) => {
    const quantityPaid = item.quantityPaid ?? 0;
    return sum + (quantityPaid * item.price);
  }, 0);
  const remainingBalance = order.total - totalPaid;

  const updatedOrder: Order = {
    ...order,
    items: updatedItems,
    remainingBalance,
    splitPayments: [...(order.splitPayments || []), ...splitPayments],
  };

  return { updatedOrder, splitPayments, receiptIds };
}

// Calculate order statistics
export function getOrderStats(order: Order) {
  const totalItems = order.items.length;
  const paidItems = getPaidItems(order);
  const unpaidItems = getUnpaidItems(order);

  // Calculate paid amount considering quantity splits
  let paidAmount = 0;
  order.items.forEach(item => {
    const quantityPaid = item.quantityPaid ?? (item.isPaid ? item.quantity : 0);
    paidAmount += quantityPaid * item.price;
  });

  const totalAmount = order.total;
  const remainingAmount = order.remainingBalance ?? totalAmount - paidAmount;

  return {
    totalItems,
    paidItemsCount: paidItems.length,
    unpaidItemsCount: unpaidItems.length,
    totalAmount,
    paidAmount,
    remainingAmount,
    isFullyPaid: isOrderFullyPaid(order),
    isPartiallyPaid: paidAmount > 0 && remainingAmount > 0,
  };
}

// Check if an item is fully paid (considering quantity splits)
export function isItemFullyPaid(item: OrderItem): boolean {
  if (item.isPaid) return true;
  const quantityPaid = item.quantityPaid ?? 0;
  return quantityPaid >= item.quantity;
}
