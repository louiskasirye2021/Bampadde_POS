import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Checkbox } from './ui/checkbox';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Merge, AlertCircle, Star } from 'lucide-react';
import { Order } from '../utils/mockData';

interface TableMergeDialogProps {
  open: boolean;
  onClose: () => void;
  waitingOrders: Order[];
  onMergeTables: (orderIds: string[], targetOrderId: string) => void;
}

export function TableMergeDialog({ open, onClose, waitingOrders, onMergeTables }: TableMergeDialogProps) {
  const [selectedOrders, setSelectedOrders] = useState<string[]>([]);
  const [targetOrderId, setTargetOrderId] = useState<string>('');

  const handleToggleOrder = (orderId: string) => {
    setSelectedOrders(prev => {
      const next = prev.includes(orderId)
        ? prev.filter(id => id !== orderId)
        : [...prev, orderId];
      // Auto-select first chosen order as target
      if (next.length === 1) setTargetOrderId(next[0]);
      // If target was removed, reset to first remaining
      if (!next.includes(targetOrderId)) setTargetOrderId(next[0] ?? '');
      return next;
    });
  };

  const handleSetTarget = (e: React.MouseEvent, orderId: string) => {
    e.stopPropagation();
    if (selectedOrders.includes(orderId)) setTargetOrderId(orderId);
  };

  const handleMerge = () => {
    if (selectedOrders.length < 2) return;
    const target = targetOrderId || selectedOrders[0];
    onMergeTables(selectedOrders, target);
    handleClose();
  };

  const handleClose = () => {
    setSelectedOrders([]);
    setTargetOrderId('');
    onClose();
  };

  const selectedData = selectedOrders
    .map(id => waitingOrders.find(o => o.id === id))
    .filter(Boolean) as Order[];

  const combinedTotal = selectedData.reduce((s, o) => s + o.total, 0);
  const combinedItems = selectedData.reduce((s, o) => s + o.items.length, 0);
  const targetOrder = selectedData.find(o => o.id === targetOrderId);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-white max-w-2xl max-h-[82vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Merge className="h-5 w-5 text-purple-600" />
            Merge Tables
          </DialogTitle>
          <DialogDescription>
            Select 2 or more tables to combine into a single bill. The starred table
            becomes the master record.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {waitingOrders.length < 2 ? (
            <div className="text-center py-10 text-gray-500">
              <AlertCircle className="h-12 w-12 mx-auto mb-3 opacity-40" />
              <p className="font-medium">Not enough tables to merge</p>
              <p className="text-sm text-gray-400 mt-1">
                You need at least 2 tables in the waiting list
              </p>
            </div>
          ) : (
            <>
              <div>
                <Label className="text-sm mb-2 block">Select tables to merge</Label>
                <div className="grid gap-2">
                  {waitingOrders.map(order => {
                    const isSelected = selectedOrders.includes(order.id);
                    const isTarget = order.id === targetOrderId;
                    const remainingBalance = order.remainingBalance ?? order.total;
                    const isPartial = remainingBalance < order.total;

                    return (
                      <Card
                        key={order.id}
                        className={`p-3 cursor-pointer select-none transition-all border-2 ${
                          isSelected
                            ? isTarget
                              ? 'border-purple-600 bg-purple-50'
                              : 'border-purple-300 bg-purple-50/50'
                            : 'border-gray-200 hover:border-purple-200'
                        }`}
                        onClick={() => handleToggleOrder(order.id)}
                      >
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={isSelected}
                            onCheckedChange={() => handleToggleOrder(order.id)}
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="font-semibold text-gray-900">
                                Table {order.tableNumber}
                              </span>
                              <Badge variant="outline" className="border-blue-400 text-blue-600 text-xs">
                                {order.tableColor}
                              </Badge>
                              {order.isMerged && (
                                <Badge className="bg-purple-100 text-purple-700 border-purple-300 text-xs">
                                  Already merged
                                </Badge>
                              )}
                              {isPartial && (
                                <Badge className="bg-amber-100 text-amber-700 border-amber-300 text-xs">
                                  Partial
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {order.items.length} items &bull; UGX {order.total.toLocaleString()} &bull; {order.waiterName}
                            </p>
                          </div>

                          {/* Set as master button */}
                          {isSelected && (
                            <button
                              onClick={e => handleSetTarget(e, order.id)}
                              title={isTarget ? 'Master table' : 'Set as master'}
                              className={`p-1.5 rounded transition-colors ${
                                isTarget
                                  ? 'text-purple-600 bg-purple-100'
                                  : 'text-gray-300 hover:text-purple-400 hover:bg-purple-50'
                              }`}
                            >
                              <Star className={`h-4 w-4 ${isTarget ? 'fill-current' : ''}`} />
                            </button>
                          )}
                        </div>
                      </Card>
                    );
                  })}
                </div>
              </div>

              {selectedData.length >= 2 && (
                <Card className="p-4 bg-purple-50 border-purple-200">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                    <Merge className="h-4 w-4 text-purple-600" />
                    Merge Preview
                  </h4>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tables merging</span>
                      <span className="font-medium text-gray-900">
                        {selectedData.map(o => `${o.tableNumber} ${o.tableColor}`).join(', ')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Master table</span>
                      <span className="font-medium text-purple-700">
                        {targetOrder ? `${targetOrder.tableNumber} ${targetOrder.tableColor}` : '—'}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Total items</span>
                      <span className="font-medium text-gray-900">{combinedItems}</span>
                    </div>
                    <div className="flex justify-between pt-1.5 border-t border-purple-200">
                      <span className="text-gray-700 font-medium">Combined total</span>
                      <span className="font-bold text-purple-700 text-base">
                        UGX {combinedTotal.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-gray-500 mt-3 leading-relaxed">
                    All orders will merge under the master table. You can unmerge (before any payment)
                    using the <strong>Unlink</strong> button on the merged card in the waiting list.
                  </p>
                </Card>
              )}
            </>
          )}
        </div>

        <div className="flex gap-2 justify-end pt-4 border-t">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleMerge}
            disabled={selectedOrders.length < 2}
            className="bg-purple-600 hover:bg-purple-700 text-white"
          >
            <Merge className="h-4 w-4 mr-2" />
            Merge {selectedOrders.length >= 2 ? `${selectedOrders.length} Tables` : 'Tables'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
