
export interface Student {
  id: number;
  firstName: string;
  lastName: string;
  fatherName?: string;
  motherName?: string;
  contactNumber: string;
  address: string;
  membershipPlan: '1 Month' | '3 Month' | '6 Month' | '12 Month';
  totalFees: number;
  paidFees: number;
  joinDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: 'active' | 'removed';
  removedDate?: string; // YYYY-MM-DD
  paymentMethod: 'Cash' | 'Online';
}

export interface ReceiptItem {
  issueDate: string; // Date of this transaction
  description: string; // e.g., "New Membership", "Fee Payment", "Membership Renewal"
  membershipPlan: '1 Month' | '3 Month' | '6 Month' | '12 Month';
  planAmount: number;
  discount: number;
  amountPaid: number; // The amount paid in this specific transaction
  paymentMethod: 'Cash' | 'Online';
  startDate?: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
}

export interface Receipt {
  id: number; // Corresponds to studentId
  receiptNo: string; // The original receipt number, can be updated or kept static
  studentId: number;
  studentName: string;
  contactNumber: string;
  admissionDate: string;
  items: ReceiptItem[];
}

export enum View {
    Dashboard = 'Dashboard',
    AddStudent = 'Add Student',
    ViewStudent = 'View Student',
    UpdateStudent = 'Update Student',
    RemovedStudent = 'Removed Student',
    DueFees = 'Due Fees',
    ExpiringMembership = 'Expiring Membership',
    PayFees = 'Pay Fees',
    Receipts = 'Receipts',
    Settings = 'Settings',
}

export interface MonthlyStats {
  totalStudents: number;
  newStudents: number;
  removedStudents: number;
  dueFeesCount: number;
  expiringMemberships: number;
}

export interface MonthlyData {
  [key: string]: MonthlyStats; // Key is 'YYYY-MM'
}

export interface NotificationItem {
  student: Student;
  message: string;
}

export interface AdminProfile {
    firstName: string;
    lastName: string;
    role: 'Manager' | 'Administrator';
    avatar: string; // URL or data URI
    email?: string;
    phone?: string;
}

export interface CompanyProfile {
    logo: string; // URL or data URI
    name: string;
    email?: string;
    phone: string;
    website?: string;
    address: string;
    termsAndConditions?: string;
    authorizedSignature?: string;
}