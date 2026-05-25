import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Card } from './ui/card';
import { ScrollArea } from './ui/scroll-area';
import { Badge } from './ui/badge';
import { DaySession, Order, Product, Expense } from '../utils/mockData';
import { EndOfDayReport } from './EndOfDayReport';
import { jsPDF } from 'jspdf';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  Package, 
  AlertTriangle,
  CheckCircle2,
  Download,
  FileText,
  Calendar,
  ShoppingCart
} from 'lucide-react';

interface EndOfDaySummaryData {
  session: DaySession;
  orders: Order[];
  products: Product[];
  expenses: Expense[];
  sessionStockSnapshot: Record<string, number>; // productId -> opening stock
}

interface EndOfDayDialogProps {
  open: boolean;
  onClose: () => void;
  data: EndOfDaySummaryData;
  onConfirmEndDay: () => void;
}

export function EndOfDayDialog({ open, onClose, data, onConfirmEndDay }: EndOfDayDialogProps) {
  const { session, orders, products, expenses, sessionStockSnapshot } = data;

  // Calculate summary metrics
  const paidOrders = orders.filter(o => o.status === 'paid');
  const voidedOrders = orders.filter(o => o.status === 'voided');
  const totalOrders = paidOrders.length;
  const totalRevenue = paidOrders.reduce((sum, o) => sum + o.total, 0);
  
  const paymentBreakdown = paidOrders.reduce((acc, order) => {
    const method = order.paymentMethod || 'Unknown';
    acc[method] = (acc[method] || 0) + order.total;
    return acc;
  }, {} as Record<string, number>);

  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Top selling products
  const productSales = paidOrders.reduce((acc, order) => {
    order.items.forEach(item => {
      if (!acc[item.productId]) {
        acc[item.productId] = {
          name: item.productName,
          quantity: 0,
          revenue: 0,
        };
      }
      acc[item.productId].quantity += item.quantity;
      acc[item.productId].revenue += item.total;
    });
    return acc;
  }, {} as Record<string, { name: string; quantity: number; revenue: number }>);

  const topByQuantity = Object.entries(productSales)
    .sort(([, a], [, b]) => b.quantity - a.quantity)
    .slice(0, 5);

  const topByRevenue = Object.entries(productSales)
    .sort(([, a], [, b]) => b.revenue - a.revenue)
    .slice(0, 5);

  // Stock analysis
  const lowStockProducts = products.filter(p => p.stock < p.lowStockThreshold);
  const outOfStockProducts = products.filter(p => p.stock === 0);

  // Expenses
  const totalExpenses = expenses.reduce((sum, e) => sum + e.totalCost, 0);
  const totalExpensesPaid = expenses.reduce((sum, e) => sum + e.amountPaid, 0);
  const totalExpensesBalance = expenses.reduce((sum, e) => sum + e.balanceRemaining, 0);

  // Net revenue
  const netRevenue = totalRevenue - totalExpenses;

  // Discounts
  const totalDiscounts = paidOrders.reduce((sum, o) => sum + (o.discount || 0), 0);

  // Duration
  const duration = session.endTime 
    ? (new Date(session.endTime).getTime() - new Date(session.startTime).getTime()) / (1000 * 60 * 60)
    : 0;

  const formatCurrency = (amount: number) => `UGX ${amount.toLocaleString()}`;
  const formatDate = (date: Date) => new Date(date).toLocaleDateString('en-UG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
  const formatTime = (date: Date) => new Date(date).toLocaleTimeString('en-UG', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    let yPos = 20;

    // Helper function to add text
    const addText = (text: string, x: number, y: number, options?: any) => {
      doc.text(text, x, y, options);
    };

    // Helper to check page break
    const checkPageBreak = (needed: number) => {
      if (yPos + needed > pageHeight - 20) {
        doc.addPage();
        yPos = 20;
        return true;
      }
      return false;
    };

    // Add footer to current page
    const addFooter = () => {
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      const footerY = pageHeight - 10;
      addText(
        `Generated on ${new Date().toLocaleString('en-UG')} by ${session.staffName}`,
        pageWidth / 2,
        footerY,
        { align: 'center' }
      );
      doc.setTextColor(0, 0, 0);
    };

    // Add section divider
    const addDivider = () => {
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.5);
      doc.line(15, yPos, pageWidth - 15, yPos);
      yPos += 8;
      doc.setDrawColor(0, 0, 0);
    };

    // Header
    doc.setFillColor(0, 0, 0);
    doc.rect(0, 0, pageWidth, 40, 'F');
    doc.setTextColor(255, 140, 0); // Orange
    doc.setFontSize(24);
    addText('BAMPADDE TERRACES', pageWidth / 2, 15, { align: 'center' });
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    addText('Komamboga, Uganda', pageWidth / 2, 22, { align: 'center' });
    addText('End of Day Summary Report', pageWidth / 2, 30, { align: 'center' });

    yPos = 50;
    doc.setTextColor(0, 0, 0);

    // Session Info
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    addText('Session Information', 15, yPos);
    yPos += 10;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    addText(`Session Date: ${formatDate(session.date)}`, 15, yPos);
    yPos += 7;
    addText(`Start Time: ${formatTime(session.startTime)}`, 15, yPos);
    yPos += 7;
    if (session.endTime) {
      addText(`End Time: ${formatTime(session.endTime)}`, 15, yPos);
      yPos += 7;
    }
    addText(`Duration: ${duration.toFixed(2)} hours`, 15, yPos);
    yPos += 7;
    addText(`Staff: ${session.staffName}`, 15, yPos);
    yPos += 10;

    addDivider();

    // Sales Overview
    checkPageBreak(40);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    addText('Sales Overview', 15, yPos);
    yPos += 10;
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    addText(`Total Orders: ${totalOrders}`, 15, yPos);
    yPos += 7;
    addText(`Total Revenue: ${formatCurrency(totalRevenue)}`, 15, yPos);
    yPos += 7;
    addText(`Average Order Value: ${formatCurrency(avgOrderValue)}`, 15, yPos);
    yPos += 7;
    if (totalDiscounts > 0) {
      addText(`Total Discounts: ${formatCurrency(totalDiscounts)}`, 15, yPos);
      yPos += 7;
    }
    if (voidedOrders.length > 0) {
      addText(`Voided Orders: ${voidedOrders.length}`, 15, yPos);
      yPos += 7;
    }
    yPos += 5;

    addDivider();

    // Payment Methods
    checkPageBreak(40);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    addText('Payment Method Breakdown', 15, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    Object.entries(paymentBreakdown).forEach(([method, amount]) => {
      const percentage = totalRevenue > 0 ? ((amount / totalRevenue) * 100).toFixed(1) : '0.0';
      addText(`${method}:`, 20, yPos);
      addText(`${formatCurrency(amount)} (${percentage}%)`, pageWidth - 15, yPos, { align: 'right' });
      yPos += 7;
    });
    yPos += 5;

    addDivider();

    // Top Selling Products
    checkPageBreak(55);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    addText('Top 5 Products by Quantity Sold', 15, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    topByQuantity.forEach(([, data], idx) => {
      const medal = idx === 0 ? '🥇 ' : idx === 1 ? '🥈 ' : idx === 2 ? '🥉 ' : '';
      addText(`${idx + 1}. ${data.name}`, 20, yPos);
      addText(`${data.quantity} units`, pageWidth - 15, yPos, { align: 'right' });
      yPos += 6;
    });
    yPos += 10;

    checkPageBreak(55);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    addText('Top 5 Products by Revenue', 15, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    topByRevenue.forEach(([, data], idx) => {
      addText(`${idx + 1}. ${data.name}`, 20, yPos);
      addText(`${formatCurrency(data.revenue)}`, pageWidth - 15, yPos, { align: 'right' });
      yPos += 6;
    });
    yPos += 5;

    addDivider();

    // Inventory Status
    checkPageBreak(50);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    addText('Inventory Alerts', 15, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    if (outOfStockProducts.length === 0 && lowStockProducts.length === 0) {
      addText('✓ All items have adequate stock levels', 20, yPos);
      yPos += 10;
    } else {
      if (outOfStockProducts.length > 0) {
        doc.setTextColor(255, 0, 0);
        doc.setFont('helvetica', 'bold');
        addText(`⚠ OUT OF STOCK (${outOfStockProducts.length} items):`, 20, yPos);
        yPos += 7;
        doc.setFont('helvetica', 'normal');
        outOfStockProducts.slice(0, 10).forEach(p => {
          if (checkPageBreak(6)) doc.setTextColor(255, 0, 0);
          addText(`  • ${p.name}`, 25, yPos);
          yPos += 6;
        });
        doc.setTextColor(0, 0, 0);
        yPos += 5;
      }

      if (lowStockProducts.length > 0) {
        doc.setTextColor(255, 140, 0);
        doc.setFont('helvetica', 'bold');
        addText(`⚠ LOW STOCK (${lowStockProducts.length} items):`, 20, yPos);
        yPos += 7;
        doc.setFont('helvetica', 'normal');
        lowStockProducts.slice(0, 10).forEach(p => {
          if (checkPageBreak(6)) doc.setTextColor(255, 140, 0);
          addText(`  • ${p.name}: ${p.stock} units (min: ${p.lowStockThreshold})`, 25, yPos);
          yPos += 6;
        });
        doc.setTextColor(0, 0, 0);
        yPos += 5;
      }
    }

    addDivider();

    // Expenses
    checkPageBreak(60);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    addText('Expenses Summary', 15, yPos);
    yPos += 10;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    addText(`Total Expenses: ${formatCurrency(totalExpenses)}`, 15, yPos);
    yPos += 7;
    addText(`Amount Paid: ${formatCurrency(totalExpensesPaid)}`, 15, yPos);
    yPos += 7;
    addText(`Balance Remaining: ${formatCurrency(totalExpensesBalance)}`, 15, yPos);
    yPos += 10;

    if (expenses.length > 0) {
      doc.setFont('helvetica', 'bold');
      addText('Expense Details:', 15, yPos);
      yPos += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);

      expenses.forEach(exp => {
        if (checkPageBreak(14)) {
          doc.setFontSize(9);
        }
        addText(`• ${exp.itemPurchased}`, 20, yPos);
        yPos += 5;
        addText(`  Supplier: ${exp.supplier} | Category: ${exp.category} | Qty: ${exp.quantity}`, 22, yPos);
        yPos += 5;
        addText(`  Total: ${formatCurrency(exp.totalCost)} | Paid: ${formatCurrency(exp.amountPaid)} | Due: ${formatCurrency(exp.balanceRemaining)}`, 22, yPos);
        yPos += 5;
        addText(`  Status: ${exp.paymentStatus}`, 22, yPos);
        yPos += 7;
      });
      doc.setFontSize(10);
    }

    // Voided Orders
    if (voidedOrders.length > 0) {
      checkPageBreak(25);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Voided Orders', 15, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      const voidedTotal = voidedOrders.reduce((s, o) => s + o.total, 0);
      addText(`Number of voided orders: ${voidedOrders.length}`, 20, yPos);
      yPos += 7;
      addText(`Total value voided: ${formatCurrency(voidedTotal)}`, 20, yPos);
      yPos += 10;
    }

    // Discounts
    if (totalDiscounts > 0) {
      checkPageBreak(20);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      addText('Discounts Applied', 15, yPos);
      yPos += 10;

      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      addText(`Total discounts given: ${formatCurrency(totalDiscounts)}`, 20, yPos);
      yPos += 10;
    }

    addDivider();

    // Financial Summary
    checkPageBreak(50);
    doc.setFillColor(240, 240, 240);
    doc.rect(10, yPos - 5, pageWidth - 20, 45, 'F');

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    addText('FINANCIAL RECONCILIATION', pageWidth / 2, yPos, { align: 'center' });
    yPos += 12;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    addText(`Total Orders: ${totalOrders}`, 15, yPos);
    addText(`Avg Order: ${formatCurrency(avgOrderValue)}`, pageWidth - 15, yPos, { align: 'right' });
    yPos += 8;

    doc.setFont('helvetica', 'bold');
    addText(`Gross Revenue:`, 15, yPos);
    doc.setTextColor(0, 128, 0);
    addText(`+${formatCurrency(totalRevenue)}`, pageWidth - 15, yPos, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    yPos += 8;

    addText(`Total Expenses:`, 15, yPos);
    doc.setTextColor(255, 0, 0);
    addText(`-${formatCurrency(totalExpenses)}`, pageWidth - 15, yPos, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    yPos += 3;

    doc.setLineWidth(0.5);
    doc.line(15, yPos, pageWidth - 15, yPos);
    yPos += 8;

    doc.setFontSize(13);
    addText(`NET REVENUE:`, 15, yPos);
    doc.setTextColor(netRevenue >= 0 ? 0 : 255, netRevenue >= 0 ? 100 : 0, 0);
    addText(`${formatCurrency(netRevenue)}`, pageWidth - 15, yPos, { align: 'right' });
    doc.setTextColor(0, 0, 0);
    yPos += 15;

    // Add footer on last page
    addFooter();

    // Save PDF
    const fileName = `EndOfDay_Summary_${new Date(session.date).toISOString().split('T')[0]}_${session.staffName.replace(/\s+/g, '_')}.pdf`;
    doc.save(fileName);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <DialogTitle className="text-2xl">End of Day Summary</DialogTitle>
          <DialogDescription className="text-sm text-gray-500">
            Review and confirm the end of day summary for {formatDate(session.date)}.
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="flex-1 pr-4 overflow-y-auto" style={{ maxHeight: 'calc(90vh - 180px)' }}>
          <div className="space-y-6">
            {/* Session Info */}
            <Card className="p-4 bg-linear-to-r from-orange-50 to-white">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-orange-600 rounded-lg">
                  <Calendar className="h-6 w-6 text-white" />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-2">Session Information</h3>
                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-gray-500">Date</p>
                      <p className="font-semibold">{formatDate(session.date)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Staff</p>
                      <p className="font-semibold">{session.staffName}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Start Time</p>
                      <p className="font-semibold">{formatTime(session.startTime)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Duration</p>
                      <p className="font-semibold">{duration.toFixed(2)} hours</p>
                    </div>
                  </div>
                </div>
              </div>
            </Card>

            {/* Key Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <ShoppingCart className="h-4 w-4 text-blue-600" />
                  <p className="text-sm text-gray-500">Total Orders</p>
                </div>
                <p className="text-2xl font-bold">{totalOrders}</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                  <p className="text-sm text-gray-500">Gross Revenue</p>
                </div>
                <p className="text-xl font-bold text-green-600">{formatCurrency(totalRevenue)}</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="h-4 w-4 text-red-600" />
                  <p className="text-sm text-gray-500">Total Expenses</p>
                </div>
                <p className="text-xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <DollarSign className="h-4 w-4 text-purple-600" />
                  <p className="text-sm text-gray-500">Net Revenue</p>
                </div>
                <p className={`text-xl font-bold ${netRevenue >= 0 ? 'text-purple-600' : 'text-red-600'}`}>
                  {formatCurrency(netRevenue)}
                </p>
              </Card>
            </div>

            {/* Expense Breakdown */}
            {expenses.length > 0 && (
              <div className="grid grid-cols-2 gap-4">
                <Card className="p-4 bg-green-50">
                  <div className="flex items-center gap-2 mb-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <p className="text-sm text-gray-600">Expenses Paid</p>
                  </div>
                  <p className="text-xl font-bold text-green-700">{formatCurrency(totalExpensesPaid)}</p>
                </Card>

                <Card className="p-4 bg-red-50">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <p className="text-sm text-gray-600">Balance Due</p>
                  </div>
                  <p className="text-xl font-bold text-red-700">{formatCurrency(totalExpensesBalance)}</p>
                </Card>
              </div>
            )}

            {/* Payment Breakdown */}
            <Card className="p-4">
              <h3 className="font-semibold mb-3">Payment Method Breakdown</h3>
              <div className="space-y-2">
                {Object.entries(paymentBreakdown).map(([method, amount]) => (
                  <div key={method} className="flex justify-between items-center">
                    <span className="text-gray-600">{method}</span>
                    <span className="font-semibold">{formatCurrency(amount)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t">
                <div className="flex justify-between">
                  <span className="font-semibold">Average Order Value</span>
                  <span className="font-semibold">{formatCurrency(avgOrderValue)}</span>
                </div>
              </div>
            </Card>

            {/* Top Products */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4">
                <h3 className="font-semibold mb-3">Top 5 by Quantity</h3>
                <div className="space-y-2">
                  {topByQuantity.map(([, data], idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-600">{idx + 1}. {data.name}</span>
                      <span className="font-semibold">{data.quantity} units</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-4">
                <h3 className="font-semibold mb-3">Top 5 by Revenue</h3>
                <div className="space-y-2">
                  {topByRevenue.map(([, data], idx) => (
                    <div key={idx} className="flex justify-between text-sm">
                      <span className="text-gray-600">{idx + 1}. {data.name}</span>
                      <span className="font-semibold">{formatCurrency(data.revenue)}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {/* Inventory Alerts */}
            {(lowStockProducts.length > 0 || outOfStockProducts.length > 0) && (
              <Card className="p-4 border-orange-200 bg-orange-50">
                <div className="flex items-center gap-2 mb-3">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  <h3 className="font-semibold text-orange-900">Inventory Alerts</h3>
                </div>
                <div className="space-y-2">
                  {outOfStockProducts.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-red-700">
                        Out of Stock ({outOfStockProducts.length})
                      </p>
                      <div className="text-sm text-red-600 mt-1">
                        {outOfStockProducts.slice(0, 5).map(p => p.name).join(', ')}
                      </div>
                    </div>
                  )}
                  {lowStockProducts.length > 0 && (
                    <div>
                      <p className="text-sm font-semibold text-orange-700">
                        Low Stock ({lowStockProducts.length})
                      </p>
                      <div className="text-sm text-orange-600 mt-1">
                        {lowStockProducts.slice(0, 5).map(p => `${p.name} (${p.stock})`).join(', ')}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {/* Voided Orders */}
            {voidedOrders.length > 0 && (
              <Card className="p-4">
                <h3 className="font-semibold mb-2">Voided Orders</h3>
                <p className="text-sm text-gray-600">
                  {voidedOrders.length} order(s) voided - Total value: {formatCurrency(voidedOrders.reduce((s, o) => s + o.total, 0))}
                </p>
              </Card>
            )}

            {/* Expenses Details */}
            {expenses.length > 0 && (
              <Card className="p-4">
                <h3 className="font-semibold mb-3 flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-red-600" />
                  Expense Details
                </h3>
                <div className="space-y-2">
                  {expenses.map((exp) => (
                    <div key={exp.id} className="flex justify-between items-start text-sm border-b pb-2 last:border-b-0">
                      <div className="flex-1">
                        <p className="font-semibold">{exp.itemPurchased}</p>
                        <p className="text-xs text-gray-500">
                          {exp.supplier} • {exp.category} • Qty: {exp.quantity}
                        </p>
                      </div>
                      <div className="text-right ml-4">
                        <p className="font-semibold text-red-600">{formatCurrency(exp.totalCost)}</p>
                        <Badge
                          className={
                            exp.paymentStatus === 'Paid' ? 'bg-green-100 text-green-800 text-xs' :
                            exp.paymentStatus === 'Partial' ? 'bg-yellow-100 text-yellow-800 text-xs' :
                            'bg-red-100 text-red-800 text-xs'
                          }
                        >
                          {exp.paymentStatus}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* Discounts */}
            {totalDiscounts > 0 && (
              <Card className="p-4">
                <h3 className="font-semibold mb-2">Discounts Applied</h3>
                <p className="text-sm text-gray-600">
                  Total discounts: {formatCurrency(totalDiscounts)}
                </p>
              </Card>
            )}
          </div>
        </ScrollArea>

        <div className="flex gap-3 pt-4 border-t shrink-0">
          <Button
            onClick={generatePDF}
            className="flex-1 bg-orange-600 hover:bg-orange-700 text-white"
          >
            <Download className="h-4 w-4 mr-2" />
            Download PDF Summary
          </Button>
          <Button
            onClick={onConfirmEndDay}
            className="flex-1 bg-black hover:bg-gray-800 text-white"
          >
            <CheckCircle2 className="h-4 w-4 mr-2" />
            Confirm & End Day
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
