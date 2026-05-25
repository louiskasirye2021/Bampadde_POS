import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { 
  Receipt, 
  Calendar, 
  User, 
  CreditCard, 
  ShoppingBag,
  DollarSign,
  Clock,
  X
} from 'lucide-react';
import { Order } from '../utils/mockData';

interface OrderDetailsDialogProps {
  open: boolean;
  onClose: () => void;
  order: Order | null;
}

export function OrderDetailsDialog({ open, onClose, order }: OrderDetailsDialogProps) {
  if (!order) return null;

  const formatCurrency = (amount: number) => `UGX ${amount.toLocaleString()}`;
  const formatDate = (date: Date) => new Date(date).toLocaleDateString('en-UG', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
  const formatTime = (date: Date) => new Date(date).toLocaleTimeString('en-UG', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const subtotal = order.items.reduce((sum, item) => sum + item.total, 0);
  const discount = order.discount || 0;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="text-2xl flex items-center gap-2">
            <Receipt className="h-6 w-6 text-orange-600" />
            Order Details
          </DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Complete details for order {order.id}
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[600px] pr-4">
          <div className="space-y-6">
            {/* Order Header Info */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Receipt className="h-4 w-4 text-gray-400" />
                  <p className="text-xs text-gray-500">Order ID</p>
                </div>
                <p className="font-semibold text-sm">{order.id}</p>
              </Card>

              <Card className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="h-4 w-4 text-gray-400" />
                  <p className="text-xs text-gray-500">Date & Time</p>
                </div>
                <p className="font-semibold text-sm">{formatDate(order.timestamp)}</p>
                <p className="text-xs text-gray-500">{formatTime(order.timestamp)}</p>
              </Card>

              <Card className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <User className="h-4 w-4 text-gray-400" />
                  <p className="text-xs text-gray-500">Waiter</p>
                </div>
                <p className="font-semibold text-sm">{order.waiterName}</p>
              </Card>

              <Card className="p-3">
                <div className="flex items-center gap-2 mb-1">
                  <ShoppingBag className="h-4 w-4 text-gray-400" />
                  <p className="text-xs text-gray-500">Table</p>
                </div>
                <p className="font-semibold text-sm">
                  {order.tableNumber} {order.tableColor}
                </p>
              </Card>
            </div>

            {/* Status Badge */}
            <div className="flex items-center gap-3">
              <Badge 
                className={`${
                  order.status === 'paid' 
                    ? 'bg-green-100 text-green-800' 
                    : order.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-red-100 text-red-800'
                }`}
              >
                {order.status.toUpperCase()}
              </Badge>
              
              {order.paymentMethod && (
                <div className="flex items-center gap-2 text-sm">
                  <CreditCard className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600">Payment: </span>
                  <span className="font-semibold">{order.paymentMethod}</span>
                </div>
              )}
            </div>

            {/* Items Table */}
            <Card className="p-4">
              <h3 className="font-semibold mb-4 flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-orange-600" />
                Order Items ({order.items.length})
              </h3>
              
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[50px]">#</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead className="text-center">Qty</TableHead>
                    <TableHead className="text-right">Price</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {order.items.map((item, index) => (
                    <TableRow key={`${item.productId}-${index}`}>
                      <TableCell className="font-medium">{index + 1}</TableCell>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs">
                          {item.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(item.price)}</TableCell>
                      <TableCell className="text-right font-semibold">
                        {formatCurrency(item.total)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            {/* Order Summary */}
            <Card className="p-4 bg-linear-to-r from-orange-50 to-white">
              <h3 className="font-semibold mb-3 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-orange-600" />
                Order Summary
              </h3>
              
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Subtotal</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>
                
                {discount > 0 && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Discount</span>
                    <span className="font-medium text-red-600">-{formatCurrency(discount)}</span>
                  </div>
                )}
                
                <div className="h-px bg-gray-200 my-2"></div>
                
                <div className="flex justify-between">
                  <span className="font-semibold text-lg">Total</span>
                  <span className="font-bold text-xl text-orange-600">
                    {formatCurrency(order.total)}
                  </span>
                </div>

                {order.status === 'paid' && order.amountPaid !== undefined && (
                  <>
                    <div className="h-px bg-gray-200 my-2"></div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Amount Paid</span>
                      <span className="font-medium">{formatCurrency(order.amountPaid)}</span>
                    </div>
                    {order.change !== undefined && order.change > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Change</span>
                        <span className="font-medium text-green-600">
                          {formatCurrency(order.change)}
                        </span>
                      </div>
                    )}
                  </>
                )}
              </div>
            </Card>

            {/* Session Info */}
            {order.sessionId && (
              <Card className="p-3 bg-gray-50">
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="h-4 w-4 text-gray-400" />
                  <span className="text-gray-600">Session ID:</span>
                  <span className="font-mono text-xs">{order.sessionId}</span>
                  {order.sessionDate && (
                    <>
                      <span className="text-gray-400 mx-2">|</span>
                      <span className="text-gray-600">Date:</span>
                      <span className="text-xs">{formatDate(order.sessionDate)}</span>
                    </>
                  )}
                </div>
              </Card>
            )}
          </div>
        </ScrollArea>

        <div className="flex gap-3 pt-4 border-t">
          <Button
            onClick={onClose}
            variant="outline"
            className="flex-1"
          >
            <X className="h-4 w-4 mr-2" />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

