import { useState, useMemo } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import {
  Scissors, User, CheckCircle2, History, CreditCard,
  AlertCircle, Trash2, Plus, Receipt as ReceiptIcon
} from 'lucide-react';
import { Order, OrderItem, paymentMethods, QuantityAllocation } from '../utils/mockData';
import { getOrderStats } from '../utils/tableManagement';
import { toast } from 'sonner';

interface QuantityAllocationState {
  itemId: string;
  productId: string;
  productName: string;
  pricePerUnit: number;
  totalQuantity: number;
  quantityPaid: number;
  quantityRemaining: number;
  allocations: {
    id: string;
    quantity: number;
    customerName: string;
  }[];
}

interface CustomerPayment {
  customerName: string;
  allocations: QuantityAllocation[];
  total: number;
  paymentMethod: string;
}

interface QuantitySplitBillingDialogProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
  onProcessQuantitySplit: (
    orderId: string,
    customerPayments: CustomerPayment[]
  ) => void;
}

export function QuantitySplitBillingDialog({
  open,
  onClose,
  order,
  onProcessQuantitySplit,
}: QuantitySplitBillingDialogProps) {
  const [activeTab, setActiveTab] = useState<'allocate' | 'review' | 'history'>('allocate');
  const [itemAllocations, setItemAllocations] = useState<Map<string, QuantityAllocationState>>(new Map());
  const [currentCustomerName, setCurrentCustomerName] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editingQuantity, setEditingQuantity] = useState('');

  // Initialize item allocations when order changes
  useMemo(() => {
    if (!order) return;
    const newAllocations = new Map<string, QuantityAllocationState>();

    order.items.forEach(item => {
      if (!item.itemId) return;

      const quantityPaid = item.quantityPaid ?? 0;
      const quantityRemaining = item.quantity - quantityPaid;

      newAllocations.set(item.itemId, {
        itemId: item.itemId,
        productId: item.productId,
        productName: item.productName,
        pricePerUnit: item.price,
        totalQuantity: item.quantity,
        quantityPaid,
        quantityRemaining,
        allocations: [],
      });
    });

    setItemAllocations(newAllocations);
  }, [order]);

  const handleAddAllocation = (itemId: string) => {
    const quantity = parseInt(editingQuantity);

    // Validation
    if (!quantity || quantity <= 0) {
      return;
    }

    if (!currentCustomerName.trim()) {
      return;
    }

    const allocation = itemAllocations.get(itemId);
    if (!allocation) return;

    // Calculate total allocated
    const totalAllocated = allocation.allocations.reduce((sum, a) => sum + a.quantity, 0);

    // Check if this would exceed remaining quantity
    if (totalAllocated + quantity > allocation.quantityRemaining) {
      return; // Validation handled by UI
    }

    const newAllocation = {
      id: `ALLOC-${Date.now()}-${Math.random()}`,
      quantity,
      customerName: currentCustomerName.trim(),
    };

    setItemAllocations(prev => {
      const updated = new Map(prev);
      const item = updated.get(itemId);
      if (item) {
        updated.set(itemId, {
          ...item,
          allocations: [...item.allocations, newAllocation],
        });
      }
      return updated;
    });

    setEditingItemId(null);
    setEditingQuantity('');
  };

  const handleRemoveAllocation = (itemId: string, allocationId: string) => {
    setItemAllocations(prev => {
      const updated = new Map(prev);
      const item = updated.get(itemId);
      if (item) {
        updated.set(itemId, {
          ...item,
          allocations: item.allocations.filter(a => a.id !== allocationId),
        });
      }
      return updated;
    });
  };

  const getCustomerPayments = (): Map<string, CustomerPayment> => {
    const customerMap = new Map<string, CustomerPayment>();

    itemAllocations.forEach(item => {
      item.allocations.forEach(allocation => {
        const customerName = allocation.customerName;

        if (!customerMap.has(customerName)) {
          customerMap.set(customerName, {
            customerName,
            allocations: [],
            total: 0,
            paymentMethod: '', // Will be set in review tab
          });
        }

        const customer = customerMap.get(customerName)!;
        const allocationTotal = allocation.quantity * item.pricePerUnit;

        customer.allocations.push({
          itemId: item.itemId,
          productId: item.productId,
          productName: item.productName,
          quantity: allocation.quantity,
          pricePerUnit: item.pricePerUnit,
          total: allocationTotal,
        });
        customer.total += allocationTotal;
      });
    });

    return customerMap;
  };

  const customerPayments = getCustomerPayments();
  const [customerPaymentMethods, setCustomerPaymentMethods] = useState<Map<string, string>>(new Map());

  const handleSetPaymentMethod = (customerName: string, method: string) => {
    setCustomerPaymentMethods(prev => {
      const updated = new Map(prev);
      updated.set(customerName, method);
      return updated;
    });
  };

  const handleProcessPayments = () => {
    if (!order) return;

    const payments: CustomerPayment[] = [];
    customerPayments.forEach((payment, customerName) => {
      const method = customerPaymentMethods.get(customerName);
      if (method) {
        payments.push({
          ...payment,
          paymentMethod: method,
        });
      }
    });

    // Validation
    if (payments.length === 0) {
      toast.error('No allocations to process');
      return;
    }

    if (payments.length !== customerPayments.size) {
      toast.error('Please select payment method for all customers');
      return;
    }

    // Process payments
    onProcessQuantitySplit(order.id, payments);
    toast.success(`Processing ${payments.length} payment${payments.length !== 1 ? 's' : ''}`);
    handleClose();
  };

  const handleClose = () => {
    setActiveTab('allocate');
    setItemAllocations(new Map());
    setCurrentCustomerName('');
    setEditingItemId(null);
    setEditingQuantity('');
    setCustomerPaymentMethods(new Map());
    onClose();
  };

  const canProceedToReview = () => {
    let hasAllocations = false;
    itemAllocations.forEach(item => {
      if (item.allocations.length > 0) {
        hasAllocations = true;
      }
    });
    return hasAllocations;
  };

  const canProcessPayments = () => {
    return customerPayments.size > 0 &&
           Array.from(customerPayments.keys()).every(name => customerPaymentMethods.has(name));
  };

  if (!order) return null;

  const stats = getOrderStats(order);
  const hasHistory = (order.splitPayments?.length ?? 0) > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-white max-w-4xl h-[90vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Scissors className="h-5 w-5 text-orange-600" />
            Quantity Split Billing — Table {order.tableNumber} {order.tableColor}
          </DialogTitle>
          <DialogDescription>
            Allocate item quantities to individual customers
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 flex flex-col min-h-0 px-6">
          {/* Balance summary */}
          <div className="grid grid-cols-3 gap-2 shrink-0 mb-3">
            <Card className="p-3 border-blue-200 bg-blue-50">
              <p className="text-[11px] text-gray-500 uppercase tracking-wide">Total Bill</p>
              <p className="font-bold text-gray-900 text-sm mt-0.5">
                UGX {stats.totalAmount.toLocaleString()}
              </p>
            </Card>
            <Card className="p-3 border-green-200 bg-green-50">
              <p className="text-[11px] text-gray-500 uppercase tracking-wide">Collected</p>
              <p className="font-bold text-green-700 text-sm mt-0.5">
                UGX {stats.paidAmount.toLocaleString()}
              </p>
            </Card>
            <Card className="p-3 border-amber-200 bg-amber-50">
              <p className="text-[11px] text-gray-500 uppercase tracking-wide">Remaining</p>
              <p className="font-bold text-amber-700 text-sm mt-0.5">
                UGX {stats.remainingAmount.toLocaleString()}
              </p>
            </Card>
          </div>

          {/* Tab switcher */}
          <div className="flex gap-1 bg-gray-100 p-1 rounded-lg shrink-0 mb-3">
          <button
            onClick={() => setActiveTab('allocate')}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
              activeTab === 'allocate'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Scissors className="h-3.5 w-3.5 inline mr-1.5" />
            Allocate Quantities
          </button>
          <button
            onClick={() => canProceedToReview() && setActiveTab('review')}
            disabled={!canProceedToReview()}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
              activeTab === 'review'
                ? 'bg-white text-gray-900 shadow-sm'
                : canProceedToReview()
                ? 'text-gray-500 hover:text-gray-700'
                : 'text-gray-300 cursor-not-allowed'
            }`}
          >
            <ReceiptIcon className="h-3.5 w-3.5 inline mr-1.5" />
            Review & Pay
            {customerPayments.size > 0 && (
              <Badge className="ml-1.5 bg-orange-600 text-white text-[10px] px-1 py-0 h-4">
                {customerPayments.size}
              </Badge>
            )}
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
              activeTab === 'history'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <History className="h-3.5 w-3.5 inline mr-1.5" />
            History
            {hasHistory && (
              <Badge className="ml-1.5 bg-gray-600 text-white text-[10px] px-1 py-0 h-4">
                {order.splitPayments!.length}
              </Badge>
            )}
          </button>
        </div>

          {/* Allocate Quantities Tab */}
          {activeTab === 'allocate' && (
            <div className="flex-1 overflow-hidden flex flex-col gap-3 min-h-0">
            {/* Customer name input */}
            <div className="shrink-0">
              <Label className="text-sm">Customer Name <span className="text-gray-400 font-normal">(optional)</span></Label>
              <div className="flex gap-2 mt-1">
                <div className="flex items-center justify-center w-9 h-9 bg-gray-100 rounded-md shrink-0">
                  <User className="h-4 w-4 text-gray-500" />
                </div>
                <Input
                  value={currentCustomerName}
                  onChange={e => setCurrentCustomerName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="border-gray-300"
                />
              </div>
            </div>

            {/* Items list */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <ScrollArea className="h-full">
                <div className="space-y-3 pr-4">
                {Array.from(itemAllocations.values()).map(item => {
                  const totalAllocated = item.allocations.reduce((sum, a) => sum + a.quantity, 0);
                  const stillRemaining = item.quantityRemaining - totalAllocated;
                  const isEditing = editingItemId === item.itemId;

                  return (
                    <Card key={item.itemId} className="p-3 border-gray-200">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 text-sm">{item.productName}</h4>
                          <p className="text-xs text-gray-500">
                            UGX {item.pricePerUnit.toLocaleString()} per unit
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">Available</p>
                          <p className="font-bold text-gray-900">
                            {stillRemaining} / {item.quantityRemaining}
                          </p>
                        </div>
                      </div>

                      {/* Existing allocations */}
                      {item.allocations.length > 0 && (
                        <div className="space-y-1.5 mb-2">
                          {item.allocations.map(allocation => (
                            <div
                              key={allocation.id}
                              className="flex items-center justify-between bg-green-50 border border-green-200 rounded-md p-2"
                            >
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                                <span className="text-xs font-medium text-gray-900">
                                  {allocation.customerName}
                                </span>
                                <Badge variant="outline" className="text-[10px]">
                                  {allocation.quantity} unit{allocation.quantity !== 1 ? 's' : ''}
                                </Badge>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-green-700">
                                  UGX {(allocation.quantity * item.pricePerUnit).toLocaleString()}
                                </span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveAllocation(item.itemId, allocation.id)}
                                  className="h-6 w-6 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Add allocation */}
                      {stillRemaining > 0 && (
                        <div>
                          {isEditing ? (
                            <div className="flex gap-2">
                              <Input
                                type="number"
                                min="1"
                                max={stillRemaining}
                                value={editingQuantity}
                                onChange={e => setEditingQuantity(e.target.value)}
                                placeholder={`Max ${stillRemaining}`}
                                className="flex-1 h-8 text-sm"
                                autoFocus
                              />
                              <Button
                                size="sm"
                                onClick={() => handleAddAllocation(item.itemId)}
                                disabled={
                                  !editingQuantity ||
                                  parseInt(editingQuantity) <= 0 ||
                                  parseInt(editingQuantity) > stillRemaining
                                }
                                className="h-8 bg-orange-600 hover:bg-orange-700 text-white"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                                Add
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEditingItemId(null);
                                  setEditingQuantity('');
                                }}
                                className="h-8"
                              >
                                Cancel
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setEditingItemId(item.itemId);
                                setEditingQuantity('');
                              }}
                              className="w-full h-8 border-dashed border-orange-300 text-orange-700 hover:bg-orange-50"
                            >
                              <Plus className="h-3.5 w-3.5 mr-1.5" />
                              Allocate to {currentCustomerName || 'Customer'}
                            </Button>
                          )}
                        </div>
                      )}

                      {stillRemaining === 0 && item.allocations.length > 0 && (
                        <div className="flex items-center gap-2 text-green-600 text-xs mt-2">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span className="font-medium">Fully allocated</span>
                        </div>
                      )}
                    </Card>
                  );
                })}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        {/* Review & Pay Tab */}
        {activeTab === 'review' && (
          <div className="flex-1 overflow-hidden flex flex-col gap-3 min-h-0">
            <div className="flex-1 min-h-0 overflow-hidden">
              <ScrollArea className="h-full">
              <div className="space-y-3 pr-4">
                {Array.from(customerPayments.entries()).map(([customerName, payment]) => {
                  const paymentMethod = customerPaymentMethods.get(customerName);

                  return (
                    <Card key={customerName} className="p-3 border-orange-200 bg-orange-50">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-orange-600 text-white flex items-center justify-center shrink-0">
                            <User className="h-4 w-4" />
                          </div>
                          <div>
                            <h4 className="font-semibold text-gray-900 text-sm">{customerName}</h4>
                            <p className="text-xs text-gray-600">
                              {payment.allocations.length} item{payment.allocations.length !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-600">Total</p>
                          <p className="font-bold text-orange-600 text-lg">
                            UGX {payment.total.toLocaleString()}
                          </p>
                        </div>
                      </div>

                      {/* Items breakdown */}
                      <div className="space-y-1 mb-3 pl-10">
                        {payment.allocations.map((alloc, idx) => (
                          <div key={idx} className="flex justify-between text-xs text-gray-700">
                            <span>
                              {alloc.quantity}× {alloc.productName}
                            </span>
                            <span className="font-medium">
                              UGX {alloc.total.toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Payment method */}
                      <div className="pl-10">
                        <Label className="text-xs">Payment Method</Label>
                        <Select
                          value={paymentMethod}
                          onValueChange={method => handleSetPaymentMethod(customerName, method)}
                        >
                          <SelectTrigger className="mt-1 h-8 text-sm border-gray-300 bg-white">
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            {paymentMethods.map(m => (
                              <SelectItem key={m} value={m}>{m}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </Card>
                  );
                })}
                </div>
              </ScrollArea>
            </div>

            {/* Total summary */}
            {customerPayments.size > 0 && (
              <Card className="p-3 bg-green-50 border-green-200 shrink-0">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-xs text-gray-600">Total to Collect</p>
                    <p className="text-sm text-gray-700 font-medium">
                      {customerPayments.size} customer{customerPayments.size !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <p className="text-2xl font-bold text-green-700">
                    UGX {Array.from(customerPayments.values()).reduce((sum, p) => sum + p.total, 0).toLocaleString()}
                  </p>
                </div>
              </Card>
            )}
          </div>
        )}

          {/* History Tab */}
          {activeTab === 'history' && (
            <div className="flex-1 min-h-0 overflow-hidden">
              <ScrollArea className="h-full">
            {!hasHistory ? (
              <div className="text-center py-12 text-gray-400">
                <History className="h-10 w-10 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No split payments recorded yet</p>
              </div>
            ) : (
              <div className="space-y-3 pr-4">
                {order.splitPayments!.map((sp, idx) => (
                  <Card key={sp.id} className="p-3 border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-orange-600 text-white text-xs flex items-center justify-center font-bold shrink-0">
                            {idx + 1}
                          </div>
                          <p className="font-semibold text-gray-900 text-sm">
                            {sp.paidBy || 'Customer'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 mt-1 ml-8">
                          <Badge variant="outline" className="text-[10px] border-gray-300 text-gray-600">
                            <CreditCard className="h-2.5 w-2.5 mr-0.5" />
                            {sp.paymentMethod}
                          </Badge>
                          <span className="text-[11px] text-gray-400">
                            {new Date(sp.paidAt).toLocaleTimeString('en-UG', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {sp.isQuantityBased && (
                            <Badge className="bg-blue-100 text-blue-700 text-[10px]">
                              Qty Split
                            </Badge>
                          )}
                        </div>
                      </div>
                      <p className="font-bold text-green-700 text-base">
                        UGX {sp.amount.toLocaleString()}
                      </p>
                    </div>

                    {/* Items or quantity allocations */}
                    <div className="ml-8 space-y-1">
                      {sp.isQuantityBased && sp.quantityAllocations ? (
                        sp.quantityAllocations.map((alloc, iIdx) => (
                          <div key={iIdx} className="flex justify-between text-xs text-gray-600">
                            <span>{alloc.quantity}× {alloc.productName}</span>
                            <span>UGX {alloc.total.toLocaleString()}</span>
                          </div>
                        ))
                      ) : (
                        sp.items.map((item, iIdx) => (
                          <div key={item.itemId ?? iIdx} className="flex justify-between text-xs text-gray-600">
                            <span>{item.quantity}× {item.productName}</span>
                            <span>UGX {item.total.toLocaleString()}</span>
                          </div>
                        ))
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            )}
              </ScrollArea>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-2 justify-between pt-3 px-6 pb-6 border-t shrink-0">
          <Button variant="outline" onClick={handleClose}>
            Close
          </Button>
          <div className="flex gap-2">
            {activeTab === 'allocate' && canProceedToReview() && (
              <Button
                onClick={() => setActiveTab('review')}
                className="bg-orange-600 hover:bg-orange-700 text-white"
              >
                Review Payments
                <Badge className="ml-2 bg-white text-orange-600 text-xs">
                  {customerPayments.size}
                </Badge>
              </Button>
            )}
            {activeTab === 'review' && (
              <>
                <Button
                  variant="outline"
                  onClick={() => setActiveTab('allocate')}
                >
                  Back to Allocate
                </Button>
                <Button
                  onClick={handleProcessPayments}
                  disabled={!canProcessPayments()}
                  className="bg-green-600 hover:bg-green-700 text-white"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Process {customerPayments.size} Payment{customerPayments.size !== 1 ? 's' : ''}
                </Button>
              </>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
