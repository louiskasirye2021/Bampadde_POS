import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Checkbox } from './ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Scissors, User, CheckCircle2, History, CreditCard } from 'lucide-react';
import { Order, OrderItem, paymentMethods } from '../utils/mockData';
import { getOrderStats } from '../utils/tableManagement';

interface SplitBillingDialogProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
  onProcessSplitPayment: (
    orderId: string,
    selectedItems: OrderItem[],
    paymentMethod: string,
    customerName?: string
  ) => void;
}

export function SplitBillingDialog({ open, onClose, order, onProcessSplitPayment }: SplitBillingDialogProps) {
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [activeTab, setActiveTab] = useState<'pay' | 'history'>('pay');

  const handleToggleItem = (itemId: string) => {
    setSelectedItemIds(prev =>
      prev.includes(itemId) ? prev.filter(id => id !== itemId) : [...prev, itemId]
    );
  };

  const handleSelectAll = () => {
    if (!order) return;
    const unpaidIds = order.items.filter(i => !i.isPaid).map(i => i.itemId ?? '').filter(Boolean);
    setSelectedItemIds(prev => (prev.length === unpaidIds.length ? [] : unpaidIds));
  };

  const handleProcessPayment = () => {
    if (!order || selectedItemIds.length === 0 || !paymentMethod) return;
    const selectedItems = order.items.filter(i => selectedItemIds.includes(i.itemId ?? ''));
    onProcessSplitPayment(order.id, selectedItems, paymentMethod, customerName || undefined);
    handleClose();
  };

  const handleClose = () => {
    setSelectedItemIds([]);
    setCustomerName('');
    setPaymentMethod('');
    setActiveTab('pay');
    onClose();
  };

  if (!order) return null;

  const stats = getOrderStats(order);
  const unpaidItems = order.items.filter(i => !i.isPaid);
  const paidItems = order.items.filter(i => i.isPaid);
  const selectedItems = order.items.filter(i => selectedItemIds.includes(i.itemId ?? ''));
  const selectedTotal = selectedItems.reduce((s, i) => s + i.total, 0);
  const hasHistory = (order.splitPayments?.length ?? 0) > 0;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-white max-w-2xl h-[88vh] flex flex-col p-0">
        <DialogHeader className="px-6 pt-6 pb-4 shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Scissors className="h-5 w-5 text-orange-600" />
            Split Billing — Table {order.tableNumber} {order.tableColor}
          </DialogTitle>
          <DialogDescription>
            Select items for individual customer payment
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
            onClick={() => setActiveTab('pay')}
            className={`flex-1 py-1.5 px-3 rounded-md text-sm font-medium transition-all ${
              activeTab === 'pay'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Scissors className="h-3.5 w-3.5 inline mr-1.5" />
            Collect Payment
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
            Payment History
            {hasHistory && (
              <Badge className="ml-1.5 bg-orange-600 text-white text-[10px] px-1 py-0 h-4">
                {order.splitPayments!.length}
              </Badge>
            )}
          </button>
        </div>

          {/* ── Collect Payment tab ── */}
          {activeTab === 'pay' && (
            <div className="flex-1 overflow-hidden flex flex-col gap-3 min-h-0">
            {/* Customer name */}
            <div className="shrink-0">
              <Label className="text-sm">Customer Name <span className="text-gray-400 font-normal">(optional)</span></Label>
              <div className="flex gap-2 mt-1">
                <div className="flex items-center justify-center w-9 h-9 bg-gray-100 rounded-md shrink-0">
                  <User className="h-4 w-4 text-gray-500" />
                </div>
                <Input
                  value={customerName}
                  onChange={e => setCustomerName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="border-gray-300"
                />
              </div>
            </div>

            {/* Items list */}
            <div className="flex-1 overflow-hidden flex flex-col min-h-0">
              <div className="flex items-center justify-between mb-1.5 shrink-0">
                <Label className="text-sm">
                  Select items to pay
                  <span className="ml-1 text-gray-400 font-normal">({unpaidItems.length} unpaid)</span>
                </Label>
                {unpaidItems.length > 0 && (
                  <button
                    onClick={handleSelectAll}
                    className="text-xs text-orange-600 hover:text-orange-700 font-medium"
                  >
                    {selectedItemIds.length === unpaidItems.length ? 'Deselect all' : 'Select all'}
                  </button>
                )}
              </div>

              <div className="flex-1 min-h-0 overflow-hidden border border-gray-200 rounded-lg">
                <ScrollArea className="h-full">
                <div className="p-2 space-y-1.5">
                  {unpaidItems.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <CheckCircle2 className="h-10 w-10 mx-auto mb-2 text-green-500" />
                      <p className="text-sm font-medium">All items have been paid</p>
                    </div>
                  ) : (
                    unpaidItems.map(item => {
                      const isSelected = selectedItemIds.includes(item.itemId ?? '');
                      return (
                        <Card
                          key={item.itemId}
                          className={`p-2.5 cursor-pointer transition-all border ${
                            isSelected ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-orange-300'
                          }`}
                          onClick={() => handleToggleItem(item.itemId ?? '')}
                        >
                          <div className="flex items-center gap-2.5">
                            <Checkbox
                              checked={isSelected}
                              onCheckedChange={() => handleToggleItem(item.itemId ?? '')}
                            />
                            <div className="flex-1 flex justify-between items-center">
                              <div>
                                <p className="text-sm font-medium text-gray-900">{item.productName}</p>
                                <p className="text-xs text-gray-500">
                                  {item.quantity} × UGX {item.price.toLocaleString()}
                                </p>
                              </div>
                              <p className="font-bold text-gray-900 text-sm">
                                UGX {item.total.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </Card>
                      );
                    })
                  )}

                  {/* Already-paid items */}
                  {paidItems.length > 0 && (
                    <>
                      <div className="pt-3 pb-1 border-t border-gray-100">
                        <p className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">
                          Already paid
                        </p>
                      </div>
                      {paidItems.map(item => (
                        <Card
                          key={item.itemId}
                          className="p-2.5 bg-green-50 border-green-200 opacity-70"
                        >
                          <div className="flex items-center gap-2.5">
                            <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
                            <div className="flex-1 flex justify-between items-center">
                              <div>
                                <p className="text-sm font-medium text-gray-700 line-through">
                                  {item.productName}
                                </p>
                                {item.paidBy && (
                                  <p className="text-xs text-green-700">Paid by {item.paidBy}</p>
                                )}
                              </div>
                              <p className="text-sm text-gray-400 line-through">
                                UGX {item.total.toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </Card>
                      ))}
                    </>
                  )}
                  </div>
                </ScrollArea>
              </div>
            </div>

            {/* Payment method + total */}
            {selectedItemIds.length > 0 && (
              <div className="shrink-0 space-y-2">
                <div>
                  <Label className="text-sm">Payment Method</Label>
                  <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                    <SelectTrigger className="mt-1 border-gray-300">
                      <SelectValue placeholder="Select method" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map(m => (
                        <SelectItem key={m} value={m}>{m}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Card className="p-3 bg-orange-50 border-orange-200 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-gray-500">
                      {selectedItems.length} item{selectedItems.length !== 1 ? 's' : ''} selected
                    </p>
                    <p className="text-sm text-gray-700 font-medium">Amount to collect</p>
                  </div>
                  <p className="text-2xl font-bold text-orange-600">
                    UGX {selectedTotal.toLocaleString()}
                  </p>
                </Card>
              </div>
            )}
            </div>
          )}

          {/* ── Payment History tab ── */}
          {activeTab === 'history' && (
            <div className="flex-1 min-h-0 overflow-hidden">
              <ScrollArea className="h-full">
            {!hasHistory ? (
              <div className="text-center py-12 text-gray-400">
                <History className="h-10 w-10 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No split payments recorded yet</p>
              </div>
            ) : (
              <div className="space-y-3 p-1">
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
                          <span className="text-[11px] text-gray-400">
                            by {sp.processedBy}
                          </span>
                        </div>
                      </div>
                      <p className="font-bold text-green-700 text-base">
                        UGX {sp.amount.toLocaleString()}
                      </p>
                    </div>

                    {/* Items paid in this split */}
                    <div className="ml-8 space-y-1">
                      {sp.items.map((item, iIdx) => (
                        <div key={item.itemId ?? iIdx} className="flex justify-between text-xs text-gray-600">
                          <span>{item.quantity}× {item.productName}</span>
                          <span>UGX {item.total.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </Card>
                ))}

                {/* Summary */}
                <Card className="p-3 bg-gray-50 border-gray-200">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Total collected via splits</span>
                    <span className="font-bold text-green-700">
                      UGX {order.splitPayments!.reduce((s, sp) => s + sp.amount, 0).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm mt-1">
                    <span className="text-gray-600">Still outstanding</span>
                    <span className={`font-bold ${stats.remainingAmount > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                      UGX {stats.remainingAmount.toLocaleString()}
                    </span>
                  </div>
                </Card>
              </div>
            )}
              </ScrollArea>
            </div>
          )}
        </div>

        <div className="flex gap-2 justify-end pt-3 px-6 pb-6 border-t shrink-0">
          <Button variant="outline" onClick={handleClose}>
            Close
          </Button>
          {activeTab === 'pay' && (
            <Button
              onClick={handleProcessPayment}
              disabled={selectedItemIds.length === 0 || !paymentMethod}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Collect UGX {selectedTotal.toLocaleString()}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
