import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { ArrowRightLeft, AlertCircle } from 'lucide-react';
import { Order, tableColors } from '../utils/mockData';

interface TableTransferDialogProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
  onTransferTable: (orderId: string, newTableNumber: string, newTableColor: string, reason?: string) => void;
}

export function TableTransferDialog({ open, onClose, order, onTransferTable }: TableTransferDialogProps) {
  const [newTableNumber, setNewTableNumber] = useState('');
  const [newTableColor, setNewTableColor] = useState('');
  const [reason, setReason] = useState('');

  const handleTransfer = () => {
    if (!order || !newTableNumber || !newTableColor) return;

    onTransferTable(order.id, newTableNumber, newTableColor, reason);
    handleClose();
  };

  const handleClose = () => {
    setNewTableNumber('');
    setNewTableColor('');
    setReason('');
    onClose();
  };

  if (!order) return null;

  const currentTable = `${order.tableNumber} ${order.tableColor}`;
  const newTable = newTableNumber && newTableColor ? `${newTableNumber} ${newTableColor}` : '';

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-orange-600" />
            Transfer Table
          </DialogTitle>
          <DialogDescription>
            Move this order to a different table
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Current Table Info */}
          <Card className="p-4 bg-blue-50 border-blue-200">
            <Label className="text-xs text-gray-600">Current Table</Label>
            <div className="flex items-center gap-2 mt-1">
              <span className="font-bold text-lg text-gray-900">
                Table {order.tableNumber}
              </span>
              <Badge variant="outline" className="border-blue-500 text-blue-600">
                {order.tableColor}
              </Badge>
            </div>
            <div className="text-sm text-gray-600 mt-2">
              {order.items.length} items • UGX {order.total.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              Waiter: {order.waiterName}
            </div>
          </Card>

          {/* Transfer History */}
          {order.transferHistory && order.transferHistory.length > 0 && (
            <Card className="p-3 bg-gray-50 border-gray-200">
              <Label className="text-xs text-gray-600 mb-2 block">Transfer History</Label>
              <div className="space-y-1">
                {order.transferHistory.map((transfer, index) => (
                  <div key={transfer.id} className="text-xs text-gray-600">
                    <AlertCircle className="h-3 w-3 inline mr-1" />
                    {transfer.fromTable} → {transfer.toTable}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* New Table Input */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>New Table Number</Label>
                <Input
                  type="text"
                  value={newTableNumber}
                  onChange={(e) => setNewTableNumber(e.target.value)}
                  placeholder="e.g., 15"
                  className="border-gray-300"
                />
              </div>

              <div className="space-y-2">
                <Label>New Table Color</Label>
                <Select value={newTableColor} onValueChange={setNewTableColor}>
                  <SelectTrigger className="border-gray-300">
                    <SelectValue placeholder="Select color" />
                  </SelectTrigger>
                  <SelectContent>
                    {tableColors.map((color) => (
                      <SelectItem key={color} value={color}>
                        {color}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Reason (Optional)</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Customer requested different location"
                className="border-gray-300"
              />
            </div>
          </div>

          {/* Preview */}
          {newTable && (
            <Card className="p-4 bg-green-50 border-green-200">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs text-gray-600">New Table</Label>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-bold text-lg text-gray-900">
                      Table {newTableNumber}
                    </span>
                    <Badge variant="outline" className="border-green-500 text-green-600">
                      {newTableColor}
                    </Badge>
                  </div>
                </div>
                <ArrowRightLeft className="h-8 w-8 text-green-600" />
              </div>
            </Card>
          )}
        </div>

        <div className="flex gap-2 justify-end pt-4 border-t">
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleTransfer}
            disabled={!newTableNumber || !newTableColor}
            className="bg-orange-600 hover:bg-orange-700 text-white"
          >
            <ArrowRightLeft className="h-4 w-4 mr-2" />
            Transfer Table
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
