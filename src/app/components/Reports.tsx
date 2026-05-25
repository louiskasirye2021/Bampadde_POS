import { useState } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { ScrollArea } from './ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Order, Product, Expense } from '../utils/mockData';
import { LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { TrendingUp, DollarSign, ShoppingBag, Calendar, Download, Scissors, Merge, ArrowRightLeft } from 'lucide-react';

interface ReportsProps {
  orders: Order[];
  products: Product[];
  expenses: Expense[];
}

export function Reports({ orders, products, expenses }: ReportsProps) {
  const [dateRange, setDateRange] = useState('today');

  // Calculate metrics
  const paidOrders = orders.filter(o => o.status === 'paid');
  const totalSales = paidOrders.reduce((sum, order) => sum + (order.amountPaid ?? order.total), 0);
  const totalOrders = paidOrders.length;
  const avgOrderValue = totalOrders > 0 ? totalSales / totalOrders : 0;

  // Calculate total cost and profit (accounting for quantity splits)
  const totalCost = paidOrders.reduce((sum, order) => {
    return sum + order.items.reduce((itemSum, item) => {
      const product = products.find(p => p.id === item.productId);
      // Use quantityPaid if available, otherwise use full quantity if item is paid
      const paidQuantity = item.quantityPaid ?? (item.isPaid ? item.quantity : 0);
      return itemSum + (product ? product.cost * paidQuantity : 0);
    }, 0);
  }, 0);
  const totalProfit = totalSales - totalCost;
  const profitMargin = totalSales > 0 ? (totalProfit / totalSales) * 100 : 0;

  // Top selling products (accounting for quantity splits)
  const productSales = paidOrders.reduce((acc, order) => {
    order.items.forEach(item => {
      // Calculate actual paid quantity and revenue for this item
      const paidQuantity = item.quantityPaid ?? (item.isPaid ? item.quantity : 0);
      const paidRevenue = paidQuantity * item.price;

      if (paidQuantity > 0) {
        if (!acc[item.productId]) {
          acc[item.productId] = {
            id: item.productId,
            name: item.productName,
            quantity: 0,
            revenue: 0,
          };
        }
        acc[item.productId].quantity += paidQuantity;
        acc[item.productId].revenue += paidRevenue;
      }
    });
    return acc;
  }, {} as Record<string, { id: string; name: string; quantity: number; revenue: number }>);

  const topProducts = Object.values(productSales)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 10);

  // Sales by category (accounting for quantity splits)
  const categorySales = paidOrders.reduce((acc, order) => {
    order.items.forEach(item => {
      const product = products.find(p => p.id === item.productId);
      if (product) {
        const paidQuantity = item.quantityPaid ?? (item.isPaid ? item.quantity : 0);
        const paidRevenue = paidQuantity * item.price;

        if (paidRevenue > 0) {
          if (!acc[product.category]) {
            acc[product.category] = 0;
          }
          acc[product.category] += paidRevenue;
        }
      }
    });
    return acc;
  }, {} as Record<string, number>);

  const categoryData = Object.entries(categorySales).map(([name, value], index) => ({
    name,
    value,
    id: `category-${name}-${index}`,
  }));

  const COLORS = ['#ea580c', '#fb923c', '#fdba74', '#fed7aa', '#1f2937'];

  // Hourly sales (mock data for demonstration)
  const hourlySales = [
    { hour: '12PM', sales: 45000 },
    { hour: '1PM', sales: 52000 },
    { hour: '2PM', sales: 38000 },
    { hour: '3PM', sales: 65000 },
    { hour: '4PM', sales: 78000 },
    { hour: '5PM', sales: 95000 },
    { hour: '6PM', sales: 125000 },
    { hour: '7PM', sales: 145000 },
    { hour: '8PM', sales: 165000 },
    { hour: '9PM', sales: 155000 },
    { hour: '10PM', sales: 142000 },
    { hour: '11PM', sales: 98000 },
  ];

  return (
    <div className="h-full flex flex-col bg-gray-50">
      <div className="bg-linear-to-r from-black to-gray-900 text-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-orange-400">Reports & Analytics</h2>
            <p className="text-sm opacity-90">Business insights and performance metrics</p>
          </div>
          <div className="flex items-center gap-2">
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-40 bg-white/10 border-white/20 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="yesterday">Yesterday</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
                <SelectItem value="year">This Year</SelectItem>
              </SelectContent>
            </Select>
            <Button size="sm" variant="outline" className="text-white border-white/20 hover:bg-white/10">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      <ScrollArea className="flex-1">
        <div className="p-4 space-y-4">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 border-l-4 border-l-orange-600">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Sales</p>
                  <p className="text-orange-600">
                    UGX {totalSales.toLocaleString()}
                  </p>
                </div>
                <DollarSign className="h-8 w-8 text-orange-600 opacity-50" />
              </div>
            </Card>

            <Card className="p-4 border-l-4 border-l-green-600">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Profit</p>
                  <p className="text-green-600">
                    UGX {totalProfit.toLocaleString()}
                  </p>
                  <p className="text-xs text-gray-500">
                    Margin: {profitMargin.toFixed(1)}%
                  </p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-600 opacity-50" />
              </div>
            </Card>

            <Card className="p-4 border-l-4 border-l-blue-600">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Orders</p>
                  <p className="text-blue-600">{totalOrders}</p>
                </div>
                <ShoppingBag className="h-8 w-8 text-blue-600 opacity-50" />
              </div>
            </Card>

            <Card className="p-4 border-l-4 border-l-purple-600">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Avg Order Value</p>
                  <p className="text-purple-600">
                    UGX {avgOrderValue.toLocaleString()}
                  </p>
                </div>
                <Calendar className="h-8 w-8 text-purple-600 opacity-50" />
              </div>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Hourly Sales Chart */}
            <Card className="p-4">
              <h3 className="text-gray-900 mb-4">Sales by Hour</h3>
              <ResponsiveContainer width="100%" height={250}>
                <LineChart data={hourlySales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="hour" />
                  <YAxis />
                  <Tooltip formatter={(value) => `UGX ${Number(value).toLocaleString()}`} />
                  <Line type="monotone" dataKey="sales" stroke="#ea580c" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            {/* Category Distribution */}
            <Card className="p-4">
              <h3 className="text-gray-900 mb-4">Sales by Category</h3>
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={entry.id} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `UGX ${Number(value).toLocaleString()}`} />
                </PieChart>
              </ResponsiveContainer>
            </Card>
          </div>

          {/* Top Products */}
          <Card className="p-4">
            <h3 className="text-gray-900 mb-4">Top Selling Products</h3>
            <div className="space-y-2">
              {topProducts.map((product, index) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-orange-600 text-white">
                      {index + 1}
                    </div>
                    <div>
                      <p className="text-gray-900">{product.name}</p>
                      <p className="text-sm text-gray-600">Sold: {product.quantity} units</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-orange-600">
                      UGX {product.revenue.toLocaleString()}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Advanced Billing Audit */}
          {(() => {
            const splitOrders = paidOrders.filter(o => o.splitPayments && o.splitPayments.length > 0);
            const mergedOrders = paidOrders.filter(o => o.isMerged);
            const transferredOrders = paidOrders.filter(o => o.transferHistory && o.transferHistory.length > 0);
            const allSplitPayments = splitOrders.flatMap(o => o.splitPayments ?? []);
            const totalSplitCollected = allSplitPayments.reduce((s, sp) => s + sp.amount, 0);

            if (splitOrders.length === 0 && mergedOrders.length === 0 && transferredOrders.length === 0) return null;

            return (
              <Card className="p-4">
                <h3 className="text-gray-900 mb-4 flex items-center gap-2">
                  <Scissors className="h-4 w-4 text-orange-600" />
                  Advanced Billing Summary
                </h3>

                <div className="grid grid-cols-3 gap-3 mb-4">
                  <div className="bg-indigo-50 rounded-lg p-3 text-center">
                    <Scissors className="h-5 w-5 text-indigo-600 mx-auto mb-1" />
                    <p className="text-lg font-bold text-indigo-700">{allSplitPayments.length}</p>
                    <p className="text-xs text-gray-500">Split payments</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-3 text-center">
                    <Merge className="h-5 w-5 text-purple-600 mx-auto mb-1" />
                    <p className="text-lg font-bold text-purple-700">{mergedOrders.length}</p>
                    <p className="text-xs text-gray-500">Merged tables</p>
                  </div>
                  <div className="bg-cyan-50 rounded-lg p-3 text-center">
                    <ArrowRightLeft className="h-5 w-5 text-cyan-600 mx-auto mb-1" />
                    <p className="text-lg font-bold text-cyan-700">{transferredOrders.length}</p>
                    <p className="text-xs text-gray-500">Transferred tables</p>
                  </div>
                </div>

                {allSplitPayments.length > 0 && (
                  <>
                    <div className="flex justify-between items-center mb-3">
                      <p className="text-sm font-medium text-gray-700">Split payment audit</p>
                      <Badge className="bg-indigo-100 text-indigo-700 border-indigo-300">
                        UGX {totalSplitCollected.toLocaleString()} total
                      </Badge>
                    </div>
                    <div className="space-y-2 max-h-56 overflow-y-auto">
                      {allSplitPayments.slice().reverse().map(sp => (
                        <div
                          key={sp.id}
                          className="flex items-start justify-between p-2.5 bg-gray-50 rounded-lg text-sm"
                        >
                          <div>
                            <p className="font-medium text-gray-900">
                              {sp.paidBy || 'Customer'}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                              {sp.paymentMethod} &bull; {sp.items.length} item{sp.items.length !== 1 ? 's' : ''} &bull;{' '}
                              {new Date(sp.paidAt).toLocaleTimeString('en-UG', { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            <p className="text-xs text-gray-400 mt-0.5">
                              Processed by {sp.processedBy}
                            </p>
                          </div>
                          <p className="font-bold text-green-700 shrink-0 ml-3">
                            UGX {sp.amount.toLocaleString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </Card>
            );
          })()}

          {/* Inventory Status */}
          <Card className="p-4">
            <h3 className="text-gray-900 mb-4">Inventory Turnover</h3>
            <div className="space-y-2">
              {products.slice(0, 5).map((product) => {
                const sold = productSales[product.id]?.quantity || 0;
                const turnoverRate = product.stock > 0 ? (sold / product.stock) * 100 : 0;
                
                return (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-gray-900">{product.name}</p>
                        <Badge
                          variant="outline"
                          className={
                            product.stock <= product.lowStockThreshold
                              ? 'border-red-500 text-red-600'
                              : 'border-green-500 text-green-600'
                          }
                        >
                          {product.stock} in stock
                        </Badge>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-orange-600 h-2 rounded-full"
                            style={{ width: `${Math.min(turnoverRate, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-600 w-16 text-right">
                          {sold} sold
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </ScrollArea>
    </div>
  );
}
