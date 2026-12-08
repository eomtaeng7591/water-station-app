import { supabase } from './supabase';
import { getCurrentStoreId, getCurrentUserId } from './storeContext';
import { CreditBalance } from '../types';

export const creditService = {
  async getCustomersWithBalance(): Promise<{ customer_id: string; balance: number }[]> {
    const { data, error } = await supabase
      .from('customer_credit_balances')
      .select('customer_id, balance')
      .gt('balance', 0)
      .order('balance', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []).map(r => ({ customer_id: r.customer_id, balance: Number(r.balance) }));
  },
  async getOutstandingSummary(): Promise<{ total: number; customerCount: number }> {
    const rows = await this.getCustomersWithBalance();
    return { total: rows.reduce((sum, r) => sum + r.balance, 0), customerCount: rows.length };
  },
  /** Credit repayments recorded on a local calendar date (YYYY-MM-DD). */
  async getPaymentsByDate(date: string): Promise<{ customer_name: string; amount: number; paid_at: string }[]> {
    const start = new Date(`${date}T00:00:00`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    const { data, error } = await supabase
      .from('credit_payments')
      .select('amount, paid_at, customers(name)')
      .gte('paid_at', start.toISOString())
      .lt('paid_at', end.toISOString())
      .order('paid_at');
    if (error) throw new Error(error.message);
    return (data ?? []).map((r: any) => ({
      customer_name: (Array.isArray(r.customers) ? r.customers[0]?.name : r.customers?.name) ?? 'Unknown',
      amount: Number(r.amount),
      paid_at: r.paid_at,
    }));
  },
  /** Customers who currently owe money, with names, largest balance first. */
  async getOutstandingWithNames(): Promise<{ customer_name: string; balance: number }[]> {
    const rows = await this.getCustomersWithBalance();
    if (rows.length === 0) return [];
    const { data, error } = await supabase
      .from('customers')
      .select('id, name')
      .in('id', rows.map(r => r.customer_id));
    if (error) throw new Error(error.message);
    const names = new Map((data ?? []).map((c: any) => [c.id, c.name as string]));
    return rows.map(r => ({ customer_name: names.get(r.customer_id) ?? 'Unknown', balance: r.balance }));
  },
  async getCustomerBalance(customerId: string): Promise<CreditBalance> {
    const { data, error } = await supabase
      .from('customer_credit_balances')
      .select('*')
      .eq('customer_id', customerId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return {
      customer_id: customerId,
      credit_charged: Number(data?.credit_charged ?? 0),
      credit_paid: Number(data?.credit_paid ?? 0),
      balance: Number(data?.balance ?? 0),
    };
  },
  async recordPayment(customerId: string, amount: number, notes?: string): Promise<void> {
    const storeId = await getCurrentStoreId();
    const userId = await getCurrentUserId();
    const { error } = await supabase.from('credit_payments').insert({
      store_id: storeId,
      customer_id: customerId,
      amount,
      notes: notes || null,
      created_by: userId,
    });
    if (error) throw new Error(error.message);
  },
};
