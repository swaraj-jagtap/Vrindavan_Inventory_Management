export interface Product {
  id: string;
  name: string;
  category: string;
  sku: string;
  quantity: number;
  price: number;
  description: string;
  expiry_date: string | null;
  created_at: string;
}

export interface Party {
  id: string;
  name: string;
  type: 'customer' | 'supplier';
  phone: string;
  address?: string;
  balance: number;
  created_at: string;
}

export interface Sale {
  id: string;
  party_id: string;
  total_amount: number;
  invoice_no?: string;
  tax_amount?: number;
  discount?: number;
  payment_method?: string;
  status?: string;
  created_at: string;
}

export interface Transaction {
  id: string;
  party_id: string;
  amount: number;
  type: 'payment_in' | 'payment_out';
  date: string;
  notes?: string;
}

export interface Expense {
  id: string;
  category: string;
  amount: number;
  date: string;
  notes?: string;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  quantity: number;
  price: number;
  created_at: string;
}

export interface CartItem extends Product {
  qty: number;
}

export interface User {
  name: string;
  role: string;
}

export interface DashboardStats {
  totalInventoryValue: number;
  dailySales: number;
  todayProfit: number;
  monthlySales: { date: string; sales: number }[];
}
