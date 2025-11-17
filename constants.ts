
import { View } from './types';

export const MEMBERSHIP_PLANS = {
  '1 Month': { price: 800, durationMonths: 1 },
  '3 Month': { price: 1800, durationMonths: 3 },
  '6 Month': { price: 3000, durationMonths: 6 },
  '12 Month': { price: 5000, durationMonths: 12 },
};

export const SIDEBAR_ITEMS = [
  { name: View.Dashboard, icon: '🏠' },
  { name: View.AddStudent, icon: '➕' },
  { name: View.ViewStudent, icon: '👥' },
  { name: View.UpdateStudent, icon: '✏️' },
  { name: View.RemovedStudent, icon: '🗑️' },
  { name: View.DueFees, icon: '💸' },
  { name: View.ExpiringMembership, icon: '⏳' },
  { name: View.PayFees, icon: '💳' },
  { name: View.Receipts, icon: '🧾' },
  { name: View.Settings, icon: '⚙️' },
];
