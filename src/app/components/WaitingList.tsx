import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Order } from '../utils/mockData';
import { getOrderStats } from '../utils/tableManagement';
import {
  Clock,
  Edit,
  Trash2,
  CreditCard,
  Merge,
  Unlink,
  ArrowRightLeft,
  Scissors,
  CheckCircle2,
  AlertCircle,
  Calculator,
} from 'lucide-react';

interface WaitingListProps {
  orders: Order[];
  onRetrieveOrder: (order: Order) => void;
  onDeleteOrder: (orderId: string) => void;
  onPayOrder: (order: Order) => void;
  onMergeTables?: () => void;
  onTransferTable?: (order: Order) => void;
  onSplitBilling?: (order: Order) => void;
  onQuantitySplitBilling?: (order: Order) => void;
  onUnmergeTable?: (orderId: string) => void;
}

export function WaitingList({
  orders,
  onRetrieveOrder,
  onDeleteOrder,
  onPayOrder,
  onMergeTables,
  onTransferTable,
  onSplitBilling,
  onQuantitySplitBilling,
  onUnmergeTable,
}: WaitingListProps) {
  const formatTime = (date: Date) =>
    new Date(date).toLocaleTimeString('en-UG', { hour: '2-digit', minute: '2-digit' });

  const getElapsed = (date: Date) => {
    const mins = Math.floor((Date.now() - new Date(date).getTime()) / 60000);
    if (mins < 60) return `${mins}m ago`;
    return `${Math.floor(mins / 60)}h ${mins % 60}m ago`;
  };

  const getCardBorderClass = (order: Order) => {
    const stats = getOrderStats(order);
    if (stats.isFullyPaid) return 'border-green-400 bg-green-50';
    if (stats.isPartiallyPaid) return 'border-amber-400 bg-amber-50/30';
    if (order.isMerged) return 'border-purple-400 bg-purple-50/20';
    return 'border-orange-200 hover:border-orange-400';
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Header */}
      <div className="bg-linear-to-r from-black to-gray-900 text-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-orange-400">Waiting List</h2>
            <p className="text-sm opacity-90">{orders.length} order{orders.length !== 1 ? 's' : ''} pending</p>
          </div>
          <Clock className="h-8 w-8 text-orange-400" />
        </div>
      </div>

      {/* Toolbar */}
      {orders.length > 0 && onMergeTables && (
        <div className="bg-white border-b border-gray-200 px-4 py-2">
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={onMergeTables}
              size="sm"
              className="bg-purple-600 hover:bg-purple-700 text-white"
            >
              <Merge className="h-4 w-4 mr-1.5" />
              Merge Tables
            </Button>
          </div>
        </div>
      )}

      <ScrollArea className="flex-1 p-4">
        {orders.length === 0 ? (
          <div className="text-center text-gray-400 py-16">
            <Clock className="h-16 w-16 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No orders in the waiting list</p>
            <p className="text-sm mt-1">Saved orders will appear here</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orders.map((order) => {
              const stats = getOrderStats(order);

              return (
                <Card
                  key={order.id}
                  className={`p-4 border-2 transition-shadow hover:shadow-md ${getCardBorderClass(order)}`}
                >
                  <div className="space-y-3">
                    {/* ── Header ── */}
                    <div className="flex justify-between items-start gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="text-orange-600 font-bold text-lg leading-none">
                            {order.tableNumber} {order.tableColor}
                          </p>

                          {order.isMerged && (
                            <Badge className="bg-purple-100 text-purple-700 border border-purple-300 text-[10px] px-1.5">
                              <Merge className="h-2.5 w-2.5 mr-0.5" />
                              Merged
                            </Badge>
                          )}

                          {order.transferHistory && order.transferHistory.length > 0 && (
                            <Badge className="bg-cyan-100 text-cyan-700 border border-cyan-300 text-[10px] px-1.5">
                              <ArrowRightLeft className="h-2.5 w-2.5 mr-0.5" />
                              Transferred
                            </Badge>
                          )}

                          {stats.isPartiallyPaid && !stats.isFullyPaid && (
                            <Badge className="bg-amber-100 text-amber-700 border border-amber-300 text-[10px] px-1.5">
                              <AlertCircle className="h-2.5 w-2.5 mr-0.5" />
                              Partial
                            </Badge>
                          )}

                          {stats.isFullyPaid && (
                            <Badge className="bg-green-100 text-green-700 border border-green-300 text-[10px] px-1.5">
                              <CheckCircle2 className="h-2.5 w-2.5 mr-0.5" />
                              Paid
                            </Badge>
                          )}
                        </div>

                        <p className="text-xs text-gray-500 mt-0.5">
                          {order.waiterName}
                        </p>

                        {order.isMerged && order.originalTables && (
                          <p className="text-[11px] text-purple-600 mt-0.5 leading-tight">
                            From: {order.originalTables.join(' + ')}
                          </p>
                        )}

                        {order.transferHistory && order.transferHistory.length > 0 && (
                          <p className="text-[11px] text-cyan-600 mt-0.5 leading-tight">
                            Via: {order.transferHistory.map(t => t.fromTable).join(' → ')}
                          </p>
                        )}
                      </div>

                      {/* Time */}
                      <div className="text-right shrink-0">
                        <p className="text-xs text-gray-400">{formatTime(order.timestamp)}</p>
                        <p className="text-[10px] text-gray-400">{getElapsed(order.timestamp)}</p>
                      </div>
                    </div>

                    {/* ── Items ── */}
                    <div className="bg-white/80 rounded border border-gray-100 p-2 space-y-1 max-h-28 overflow-y-auto">
                      {order.items.map((item, idx) => {
                        const quantityPaid = item.quantityPaid ?? 0;
                        const quantityRemaining = item.quantityRemaining ?? (item.isPaid ? 0 : item.quantity);
                        const hasQuantitySplit = quantityPaid > 0 && quantityRemaining > 0;

                        return (
                          <div key={item.itemId ?? idx} className="space-y-0.5">
                            <div className="flex justify-between text-xs">
                              <span className={item.isPaid ? 'text-green-600 line-through opacity-60' : 'text-gray-700'}>
                                {item.quantity}× {item.productName}
                                {item.isPaid && item.paidBy ? ` (${item.paidBy})` : ''}
                              </span>
                              <span className={item.isPaid ? 'text-gray-400 line-through' : 'text-gray-900 font-medium'}>
                                {item.total.toLocaleString()}
                              </span>
                            </div>
                            {hasQuantitySplit && (
                              <div className="pl-3 flex items-center gap-1 text-[10px]">
                                <span className="text-green-600">✓ {quantityPaid} paid</span>
                                <span className="text-gray-400">•</span>
                                <span className="text-amber-600">{quantityRemaining} remaining</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* ── Balance ── */}
                    <div className="pt-1 border-t border-gray-100 space-y-0.5">
                      {stats.isPartiallyPaid ? (
                        <>
                          <div className="flex justify-between text-xs text-gray-400">
                            <span>Total bill</span>
                            <span>UGX {stats.totalAmount.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-xs text-green-600">
                            <span>Paid so far</span>
                            <span>UGX {stats.paidAmount.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-sm font-bold">
                            <span className="text-amber-700">Remaining</span>
                            <span className="text-amber-600">
                              UGX {stats.remainingAmount.toLocaleString()}
                            </span>
                          </div>
                          {order.splitPayments && order.splitPayments.length > 0 && (
                            <p className="text-[10px] text-gray-400 mt-0.5">
                              {order.splitPayments.length} split payment{order.splitPayments.length > 1 ? 's' : ''} recorded
                            </p>
                          )}
                        </>
                      ) : (
                        <div className="flex justify-between text-sm font-bold">
                          <span className="text-gray-700">Total</span>
                          <span className="text-orange-600">
                            UGX {order.total.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* ── Actions ── */}
                    <div className="grid grid-cols-3 gap-1.5 pt-1">
                      <Button
                        size="sm"
                        onClick={() => onRetrieveOrder(order)}
                        className="bg-blue-600 hover:bg-blue-700 text-white h-8"
                        title="Edit order"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        size="sm"
                        onClick={() => onPayOrder(order)}
                        className="bg-green-600 hover:bg-green-700 text-white h-8"
                        title={stats.isPartiallyPaid ? 'Pay remaining balance' : 'Process payment'}
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                      </Button>

                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => onDeleteOrder(order.id)}
                        className="h-8"
                        title="Delete order"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>

                      {onTransferTable && (
                        <Button
                          size="sm"
                          onClick={() => onTransferTable(order)}
                          className="bg-cyan-600 hover:bg-cyan-700 text-white h-8"
                          title="Transfer table"
                        >
                          <ArrowRightLeft className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {onSplitBilling && (
                        <Button
                          size="sm"
                          onClick={() => onSplitBilling(order)}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white h-8"
                          title="Split billing (by item)"
                          disabled={stats.isFullyPaid}
                        >
                          <Scissors className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {onQuantitySplitBilling && (
                        <Button
                          size="sm"
                          onClick={() => onQuantitySplitBilling(order)}
                          className="bg-teal-600 hover:bg-teal-700 text-white h-8"
                          title="Split billing (by quantity)"
                          disabled={stats.isFullyPaid}
                        >
                          <Calculator className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      {onUnmergeTable && order.isMerged && (
                        <Button
                          size="sm"
                          onClick={() => onUnmergeTable(order.id)}
                          className="bg-rose-600 hover:bg-rose-700 text-white h-8"
                          title="Unmerge tables"
                          disabled={!!(order.splitPayments && order.splitPayments.length > 0)}
                        >
                          <Unlink className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}

