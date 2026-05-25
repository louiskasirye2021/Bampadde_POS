import { useEffect, useRef } from 'react';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { DaySession, Order, Product, Expense } from '../utils/mockData';
import { 
  DollarSign, 
  Receipt, 
  TrendingDown, 
  TrendingUp, 
  ShoppingCart, 
  Package,
  Download,
  AlertTriangle,
  CheckCircle,
  Clock
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';

interface EndOfDayReportProps {
  session: DaySession;
  orders: Order[];
  products: Product[];
  expenses: Expense[];
  onDownload?: () => void;
}

export function EndOfDayReport({ session, orders, products, expenses, onDownload }: EndOfDayReportProps) {
  const reportRef = useRef<HTMLDivElement>(null);

  // Calculate metrics
  const sessionOrders = orders.filter(o => o.sessionId === session.id && o.status === 'paid');
  const totalSales = sessionOrders.length;
  const totalIncome = sessionOrders.reduce((sum, o) => sum + o.total, 0);
  const sessionExpenses = expenses.filter(e =>
    new Date(e.date).toDateString() === new Date(session.date).toDateString()
  );
  const totalExpenses = sessionExpenses.reduce((sum, e) => sum + e.totalCost, 0);
  const totalAmountPaid = sessionExpenses.reduce((sum, e) => sum + e.amountPaid, 0);
  const totalBalanceRemaining = sessionExpenses.reduce((sum, e) => sum + e.balanceRemaining, 0);
  const netRevenue = totalIncome - totalExpenses;
  const avgOrderValue = totalSales > 0 ? totalIncome / totalSales : 0;
  const itemsSold = sessionOrders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0);

  // Payment method breakdown
  const paymentBreakdown = sessionOrders.reduce((acc, order) => {
    const method = order.paymentMethod || 'Unknown';
    acc[method] = (acc[method] || 0) + order.total;
    return acc;
  }, {} as Record<string, number>);

  // Calculate items sold with details
  const itemsSoldMap = new Map<string, { 
    name: string; 
    category: string; 
    quantity: number; 
    revenue: number; 
    price: number;
  }>();

  sessionOrders.forEach(order => {
    order.items.forEach(item => {
      const existing = itemsSoldMap.get(item.productId);
      if (existing) {
        existing.quantity += item.quantity;
        existing.revenue += item.total;
      } else {
        itemsSoldMap.set(item.productId, {
          name: item.productName,
          category: item.category,
          quantity: item.quantity,
          revenue: item.total,
          price: item.price,
        });
      }
    });
  });

  const itemsSoldArray = Array.from(itemsSoldMap.values()).sort((a, b) => b.quantity - a.quantity);

  // Stock status
  const stockStatus = products.map(product => {
    const sold = itemsSoldMap.get(product.id)?.quantity || 0;
    const remaining = product.stock;
    const status =
      remaining === 0 ? 'out' :
      remaining <= product.lowStockThreshold ? 'low' :
      sold === 0 ? 'not-sold' : 'good';

    return {
      name: product.name,
      category: product.category,
      sold,
      remaining,
      reorderLevel: product.lowStockThreshold,
      status,
    };
  });

  const lowStockItems = stockStatus.filter(s => s.status === 'low').length;
  const outOfStockItems = stockStatus.filter(s => s.status === 'out').length;

  const formatCurrency = (amount: number) => `UGX ${amount.toLocaleString('en-UG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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

  const downloadPDF = async () => {
    if (!reportRef.current) return;

    const element = reportRef.current;
    const canvas = await html2canvas(element, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * pdfWidth) / canvas.width;
    
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    const fileName = `EndOfDayReport_${new Date(session.date).toISOString().split('T')[0]}.pdf`;
    pdf.save(fileName);
    
    if (onDownload) onDownload();
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end no-print">
        <Button
          onClick={downloadPDF}
          className="bg-orange-600 hover:bg-orange-700 text-white"
        >
          <Download className="h-4 w-4 mr-2" />
          Download PDF Report
        </Button>
      </div>

      <div ref={reportRef} className="bg-white p-8 space-y-8">
        {/* HEADER */}
        <div className="text-center border-b-4 border-black pb-6">
          <h1 className="text-4xl font-bold text-black mb-2">BAMPADDE TERRACES</h1>
          <p className="text-orange-600 text-lg mb-4">Komamboga, Uganda</p>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">END OF DAY SALES REPORT</h2>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Session Date</p>
              <p className="font-semibold">{formatDate(session.date)}</p>
            </div>
            <div>
              <p className="text-gray-500">Session Time</p>
              <p className="font-semibold">{formatTime(session.startTime)} - {session.endTime ? formatTime(session.endTime) : 'Ongoing'}</p>
            </div>
            <div>
              <p className="text-gray-500">Generated By</p>
              <p className="font-semibold">{session.staffName}</p>
            </div>
          </div>
          <p className="text-xs text-gray-400 mt-2">
            Report generated on: {new Date().toLocaleString('en-UG')}
          </p>
        </div>

        {/* SECTION 1 - KPI CARDS */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-orange-600" />
            KEY PERFORMANCE INDICATORS
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4 border-t-4 border-blue-500">
              <div className="flex items-center gap-3">
                <Receipt className="h-8 w-8 text-blue-500" />
                <div>
                  <p className="text-3xl font-bold text-gray-900">{totalSales}</p>
                  <p className="text-sm text-gray-500">Total Orders</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-t-4 border-green-500">
              <div className="flex items-center gap-3">
                <DollarSign className="h-8 w-8 text-green-500" />
                <div>
                  <p className="text-xl font-bold text-green-600">{formatCurrency(totalIncome)}</p>
                  <p className="text-sm text-gray-500">Total Revenue</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-t-4 border-red-500">
              <div className="flex items-center gap-3">
                <TrendingDown className="h-8 w-8 text-red-500" />
                <div>
                  <p className="text-xl font-bold text-red-600">{formatCurrency(totalExpenses)}</p>
                  <p className="text-sm text-gray-500">Total Expenses</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-t-4 border-purple-500">
              <div className="flex items-center gap-3">
                <TrendingUp className="h-8 w-8 text-purple-500" />
                <div>
                  <p className="text-xl font-bold text-purple-600">{formatCurrency(netRevenue)}</p>
                  <p className="text-sm text-gray-500">Net Revenue</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-t-4 border-orange-500">
              <div className="flex items-center gap-3">
                <ShoppingCart className="h-8 w-8 text-orange-500" />
                <div>
                  <p className="text-xl font-bold text-orange-600">{formatCurrency(avgOrderValue)}</p>
                  <p className="text-sm text-gray-500">Avg Order Value</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-t-4 border-cyan-500">
              <div className="flex items-center gap-3">
                <Package className="h-8 w-8 text-cyan-500" />
                <div>
                  <p className="text-3xl font-bold text-cyan-600">{itemsSold}</p>
                  <p className="text-sm text-gray-500">Items Sold</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-t-4 border-amber-500">
              <div className="flex items-center gap-3">
                <DollarSign className="h-8 w-8 text-amber-500" />
                <div>
                  <p className="text-xl font-bold text-green-600">{formatCurrency(totalAmountPaid)}</p>
                  <p className="text-sm text-gray-500">Expenses Paid</p>
                </div>
              </div>
            </Card>

            <Card className="p-4 border-t-4 border-rose-500">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-8 w-8 text-rose-500" />
                <div>
                  <p className="text-xl font-bold text-red-600">{formatCurrency(totalBalanceRemaining)}</p>
                  <p className="text-sm text-gray-500">Balance Due</p>
                </div>
              </div>
            </Card>
          </div>
        </div>

        {/* SECTION 2 - PAYMENT METHOD BREAKDOWN */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-orange-600" />
            SALES BY PAYMENT METHOD
          </h3>
          <Card className="p-6">
            <div className="grid grid-cols-3 gap-6">
              {Object.entries(paymentBreakdown).map(([method, amount]) => {
                const percentage = totalIncome > 0 ? (amount / totalIncome) * 100 : 0;
                const color = 
                  method === 'Cash' ? 'bg-green-500' :
                  method === 'Card' ? 'bg-blue-500' :
                  'bg-purple-500';
                
                return (
                  <div key={method} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-gray-700">{method}</span>
                      <span className="text-sm text-gray-500">{percentage.toFixed(1)}%</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div 
                        className={`${color} h-3 rounded-full transition-all`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                    <p className="text-lg font-bold text-gray-900">{formatCurrency(amount)}</p>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* SECTION 3 - SALES SUMMARY */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Receipt className="h-5 w-5 text-orange-600" />
            TOTAL SALES SUMMARY
          </h3>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">#</th>
                    <th className="px-4 py-3 text-left font-semibold">Order ID</th>
                    <th className="px-4 py-3 text-left font-semibold">Time</th>
                    <th className="px-4 py-3 text-left font-semibold">Table</th>
                    <th className="px-4 py-3 text-left font-semibold">Items</th>
                    <th className="px-4 py-3 text-left font-semibold">Payment</th>
                    <th className="px-4 py-3 text-right font-semibold">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {sessionOrders.map((order, index) => (
                    <tr key={order.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      <td className="px-4 py-3">{index + 1}</td>
                      <td className="px-4 py-3 font-mono text-xs">{order.id}</td>
                      <td className="px-4 py-3">{formatTime(order.timestamp)}</td>
                      <td className="px-4 py-3">{order.tableNumber} {order.tableColor}</td>
                      <td className="px-4 py-3">{order.items.length}</td>
                      <td className="px-4 py-3">
                        <Badge 
                          className={
                            order.paymentMethod === 'Cash' ? 'bg-green-100 text-green-800' :
                            order.paymentMethod === 'Card' ? 'bg-blue-100 text-blue-800' :
                            'bg-purple-100 text-purple-800'
                          }
                        >
                          {order.paymentMethod}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold">{formatCurrency(order.total)}</td>
                    </tr>
                  ))}
                  <tr className="bg-orange-50 border-t-2 border-orange-600">
                    <td colSpan={6} className="px-4 py-3 text-right font-bold">TOTAL:</td>
                    <td className="px-4 py-3 text-right font-bold text-lg text-orange-600">
                      {formatCurrency(totalIncome)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* SECTION 4 - EXPENSES LOG */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <TrendingDown className="h-5 w-5 text-orange-600" />
            EXPENSES LOG
          </h3>
          <Card className="overflow-hidden">
            {sessionExpenses.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <AlertTriangle className="h-12 w-12 mx-auto mb-2 text-gray-300" />
                <p>No expenses recorded today</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-100">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold">#</th>
                      <th className="px-4 py-3 text-left font-semibold">Item/Supplier</th>
                      <th className="px-4 py-3 text-left font-semibold">Category</th>
                      <th className="px-4 py-3 text-right font-semibold">Total Cost</th>
                      <th className="px-4 py-3 text-right font-semibold">Paid</th>
                      <th className="px-4 py-3 text-right font-semibold">Balance</th>
                      <th className="px-4 py-3 text-center font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sessionExpenses.map((expense, index) => (
                      <tr key={expense.id} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-4 py-3">{index + 1}</td>
                        <td className="px-4 py-3">
                          <div className="font-semibold">{expense.itemPurchased}</div>
                          <div className="text-xs text-gray-500">{expense.supplier}</div>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline">{expense.category}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">
                          {formatCurrency(expense.totalCost)}
                        </td>
                        <td className="px-4 py-3 text-right text-green-600">
                          {formatCurrency(expense.amountPaid)}
                        </td>
                        <td className="px-4 py-3 text-right text-red-600">
                          {formatCurrency(expense.balanceRemaining)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <Badge
                            className={
                              expense.paymentStatus === 'Paid' ? 'bg-green-100 text-green-800' :
                              expense.paymentStatus === 'Partial' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-red-100 text-red-800'
                            }
                          >
                            {expense.paymentStatus}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-red-50 border-t-2 border-red-600">
                      <td colSpan={3} className="px-4 py-3 text-right font-bold">TOTALS:</td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">
                        {formatCurrency(totalExpenses)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-green-600">
                        {formatCurrency(totalAmountPaid)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-red-600">
                        {formatCurrency(totalBalanceRemaining)}
                      </td>
                      <td className="px-4 py-3"></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        {/* SECTION 5 - ITEMS SOLD RANKING */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Package className="h-5 w-5 text-orange-600" />
            ITEMS SOLD: MOST TO LEAST
          </h3>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Rank</th>
                    <th className="px-4 py-3 text-left font-semibold">Item Name</th>
                    <th className="px-4 py-3 text-left font-semibold">Category</th>
                    <th className="px-4 py-3 text-right font-semibold">Unit Price</th>
                    <th className="px-4 py-3 text-right font-semibold">Qty Sold</th>
                    <th className="px-4 py-3 text-right font-semibold">Total Revenue</th>
                    <th className="px-4 py-3 text-right font-semibold">% of Sales</th>
                  </tr>
                </thead>
                <tbody>
                  {itemsSoldArray.map((item, index) => {
                    const percentage = totalIncome > 0 ? (item.revenue / totalIncome) * 100 : 0;
                    const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : '';
                    
                    return (
                      <tr key={item.name} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                        <td className="px-4 py-3 font-bold">
                          {medal} {index + 1}
                        </td>
                        <td className="px-4 py-3 font-semibold">{item.name}</td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className="text-xs">{item.category}</Badge>
                        </td>
                        <td className="px-4 py-3 text-right">{formatCurrency(item.price)}</td>
                        <td className="px-4 py-3 text-right font-semibold">{item.quantity}</td>
                        <td className="px-4 py-3 text-right font-semibold text-green-600">
                          {formatCurrency(item.revenue)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center gap-2 justify-end">
                            <div className="w-16 bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-green-500 h-2 rounded-full"
                                style={{ width: `${percentage}%` }}
                              ></div>
                            </div>
                            <span className="text-xs font-semibold">{percentage.toFixed(1)}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* SECTION 6 - STOCK STATUS */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Package className="h-5 w-5 text-orange-600" />
            REMAINING STOCK
          </h3>
          
          <div className="grid grid-cols-4 gap-4 mb-4">
            <Card className="p-3 text-center">
              <p className="text-2xl font-bold">{products.length}</p>
              <p className="text-xs text-gray-500">Total SKUs</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-2xl font-bold text-blue-600">{itemsSoldArray.length}</p>
              <p className="text-xs text-gray-500">Items Sold Today</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-2xl font-bold text-amber-600">{lowStockItems}</p>
              <p className="text-xs text-gray-500">Low Stock Items</p>
            </Card>
            <Card className="p-3 text-center">
              <p className="text-2xl font-bold text-red-600">{outOfStockItems}</p>
              <p className="text-xs text-gray-500">Out of Stock</p>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="px-4 py-3 text-left font-semibold">Item Name</th>
                    <th className="px-4 py-3 text-left font-semibold">Category</th>
                    <th className="px-4 py-3 text-right font-semibold">Sold Today</th>
                    <th className="px-4 py-3 text-right font-semibold">Remaining</th>
                    <th className="px-4 py-3 text-right font-semibold">Reorder Level</th>
                    <th className="px-4 py-3 text-center font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {stockStatus.map((item, index) => (
                    <tr 
                      key={item.name} 
                      className={
                        item.status === 'out' ? 'bg-red-50' :
                        item.status === 'low' ? 'bg-amber-50' :
                        index % 2 === 0 ? 'bg-white' : 'bg-gray-50'
                      }
                    >
                      <td className="px-4 py-3 font-semibold">{item.name}</td>
                      <td className="px-4 py-3">
                        <Badge variant="outline" className="text-xs">{item.category}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">{item.sold}</td>
                      <td className="px-4 py-3 text-right font-semibold">{item.remaining}</td>
                      <td className="px-4 py-3 text-right">{item.reorderLevel}</td>
                      <td className="px-4 py-3 text-center">
                        {item.status === 'out' && (
                          <Badge className="bg-red-100 text-red-800">
                            🔴 Out of Stock
                          </Badge>
                        )}
                        {item.status === 'low' && (
                          <Badge className="bg-amber-100 text-amber-800">
                            🟡 Low Stock
                          </Badge>
                        )}
                        {item.status === 'good' && (
                          <Badge className="bg-green-100 text-green-800">
                            🟢 Good
                          </Badge>
                        )}
                        {item.status === 'not-sold' && (
                          <Badge className="bg-blue-100 text-blue-800">
                            🔵 Not Sold Today
                          </Badge>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* SECTION 7 - FINANCIAL RECONCILIATION */}
        <div>
          <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-orange-600" />
            FINANCIAL RECONCILIATION
          </h3>
          <Card className="p-6 bg-gray-50 font-mono text-sm">
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="font-bold text-gray-700">Gross Revenue (All Sales)</span>
                <span className="text-green-600 font-bold text-lg">+{formatCurrency(totalIncome)}</span>
              </div>
              
              {Object.entries(paymentBreakdown).map(([method, amount]) => (
                <div key={method} className="flex justify-between items-center pl-6 text-gray-600">
                  <span>└─ {method} Sales</span>
                  <span>{formatCurrency(amount)}</span>
                </div>
              ))}

              <div className="border-t-2 border-gray-300 my-3"></div>

              <div className="flex justify-between items-center">
                <span className="font-bold text-gray-700">Total Expenses</span>
                <span className="text-red-600 font-bold text-lg">-{formatCurrency(totalExpenses)}</span>
              </div>

              <div className="border-t-2 border-gray-300 my-3"></div>

              <div className="flex justify-between items-center bg-white p-3 rounded">
                <span className="font-bold text-gray-900 text-lg">NET REVENUE</span>
                <span className={`font-bold text-xl ${netRevenue >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  ={formatCurrency(netRevenue)} {netRevenue >= 0 ? '✅' : '⚠️'}
                </span>
              </div>
            </div>
          </Card>
        </div>

        {/* FOOTER */}
        <div className="border-t-2 border-gray-300 pt-4 text-center text-xs text-gray-500">
          <p>Report generated on: {new Date().toLocaleString('en-UG')}</p>
          <p className="mt-1">System: Bampadde Terraces POS System</p>
          <p className="mt-1 font-semibold">Confidential — For Internal Use Only</p>
        </div>
      </div>
    </div>
  );
}
