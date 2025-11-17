

import React, { useState, useEffect, useRef, useMemo } from 'react';
import type { Student, Receipt, ReceiptItem, CompanyProfile } from '../types';
import { PaymentModal } from './PayFees';

interface DueFeesProps {
  students: Student[];
  receipts: Receipt[];
  onPayFee: (id: number, amount: number, method: 'Cash' | 'Online') => void;
  companyProfile: CompanyProfile;
}

const ReminderNoticeModal: React.FC<{
  student: Student & { totalFeesForTerm: number; paidForTerm: number; dueFeesForTerm: number };
  companyProfile: CompanyProfile;
  receipts: Receipt[];
  onClose: () => void;
}> = ({ student, companyProfile, receipts, onClose }) => {
    const noticeText = useMemo(() => {
        const today = new Date().toLocaleDateString('en-GB');
        const studentReceipt = receipts.find(r => r.studentId === student.id);
        const latestTermItem = studentReceipt?.items.filter(i => i.startDate).sort((a, b) => new Date(b.startDate!).getTime() - new Date(a.startDate!).getTime())[0];
        
        const planAmount = latestTermItem?.planAmount ?? 0;
        const discount = latestTermItem?.discount ?? 0;
        const payableAmount = student.totalFeesForTerm;
        const paidAmount = student.paidForTerm;
        const dueAmount = student.dueFeesForTerm;

        return `📢 *DUE FEES REMINDER NOTICE*

*Date:* ${today}

*From:*
${companyProfile.name || 'GYM Name'}

*To:*
${student.firstName} ${student.lastName}
Contact: +91${student.contactNumber}

This is a gentle reminder that your gym membership fees are due.
Please clear the pending amount at the earliest to avoid service interruption.

📌 *Membership Details*
*Plan:* ${student.membershipPlan}
*Plan Amount:* ₹${planAmount}
*Discount:* ₹${discount}
*Payable Fees:* ₹${payableAmount}
*Paid Fees:* ₹${paidAmount}
*Due Fees:* *₹${dueAmount}*

📌 *Request*
Kindly pay the pending fees as soon as possible.
If you have already made the payment, please ignore this message.

Thank you for your cooperation.
For any queries, contact the admin.

— ${companyProfile.name || 'GYM Name'} Administration`;
    }, [student, companyProfile, receipts]);

    const handleSendOnWhatsApp = () => {
        const encodedText = encodeURIComponent(noticeText);
        const whatsappUrl = `https://wa.me/91${student.contactNumber}?text=${encodedText}`;
        window.open(whatsappUrl, '_blank');
        onClose();
    };
    
    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-start z-50 p-4 overflow-y-auto" onClick={onClose}>
            <div className="bg-surface rounded-xl shadow-lg border border-border-color p-6 m-4 w-full max-w-lg my-auto" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-xl font-bold text-primary">Due Fees Notice</h2>
                    <button onClick={onClose} className="text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
                </div>
                <div className="bg-black/20 p-4 rounded-lg max-h-80 overflow-y-auto mb-6 border border-border-color">
                    <pre className="text-sm text-slate-200 whitespace-pre-wrap font-sans">{noticeText}</pre>
                </div>
                <div className="flex justify-end gap-4">
                    <button onClick={onClose} className="bg-border-color text-white font-bold py-2 px-4 rounded-full hover:brightness-125 transition-all">
                        Cancel
                    </button>
                    <button onClick={handleSendOnWhatsApp} className="bg-green-600 text-white font-bold py-2 px-4 rounded-full hover:bg-green-700 flex items-center gap-2">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                        </svg>
                        Send on WhatsApp
                    </button>
                </div>
            </div>
        </div>
    );
};

const ActionDropdown: React.FC<{
  onPay: () => void;
  onRemind: () => void;
}> = ({ onPay, onRemind }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handlePayClick = () => {
    onPay();
    setIsOpen(false);
  };

  const handleRemindClick = () => {
    onRemind();
    setIsOpen(false);
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="text-slate-400 hover:text-white p-2 rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-surface focus:ring-primary"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-surface rounded-md shadow-lg z-20 border border-border-color">
          <ul className="py-1" role="menu" aria-orientation="vertical" aria-labelledby="options-menu">
            <li>
              <button
                onClick={handlePayClick}
                className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-primary/10"
                role="menuitem"
              >
                Pay Fees
              </button>
            </li>
            <li>
              <button
                onClick={handleRemindClick}
                className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-primary/10"
                role="menuitem"
              >
                Send Reminder
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  );
};


export const DueFees: React.FC<DueFeesProps> = ({ students, receipts, onPayFee, companyProfile }) => {
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentForReminder, setStudentForReminder] = useState<Student & { totalFeesForTerm: number; paidForTerm: number; dueFeesForTerm: number } | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  
  const studentsWithTermFees = useMemo(() => {
    return students.map(student => {
        let latestItem: ReceiptItem | null = null;
        let latestStartDateNum = 0;
        const studentReceipts = receipts.filter(r => r.studentId === student.id);
        const parseDateAsUTC = (dateString: string): number => {
            if (!dateString) return 0;
            const [year, month, day] = dateString.split('-').map(Number);
            return Date.UTC(year, month - 1, day);
        };

        for (const receipt of studentReceipts) {
            for (const item of receipt.items) {
                if (item.startDate) {
                    const itemStartDateNum = parseDateAsUTC(item.startDate);
                    if (itemStartDateNum >= latestStartDateNum) {
                        latestStartDateNum = itemStartDateNum;
                        latestItem = item;
                    }
                }
            }
        }
        
        let paidBeforeTerm = 0;
        if (latestStartDateNum > 0) {
            for (const receipt of studentReceipts) {
                for (const item of receipt.items) {
                    const issueDateNum = parseDateAsUTC(item.issueDate);
                    if (issueDateNum < latestStartDateNum) {
                        paidBeforeTerm += item.amountPaid;
                    }
                }
            }
        }
        
        const paidForTerm = student.paidFees - paidBeforeTerm;
        
        const planAmount = latestItem?.planAmount ?? 0;
        const discount = latestItem?.discount ?? 0;
        const totalFeesForTerm = planAmount - discount;
        const dueFeesForTerm = Math.max(0, totalFeesForTerm - paidForTerm);

        return {
            ...student,
            totalFeesForTerm,
            paidForTerm,
            dueFeesForTerm
        };
    }).filter(s => s.dueFeesForTerm > 0);
  }, [students, receipts]);


  const filteredStudents = useMemo(() => {
    if (!searchTerm) {
        return studentsWithTermFees;
    }
    const lowercasedFilter = searchTerm.toLowerCase();
    return studentsWithTermFees.filter((student) => {
      return (
        `${student.firstName} ${student.lastName}`.toLowerCase().includes(lowercasedFilter) ||
        student.contactNumber.includes(lowercasedFilter) ||
        student.membershipPlan.toLowerCase().includes(lowercasedFilter) ||
        String(student.dueFeesForTerm).includes(lowercasedFilter)
      );
    });
  }, [studentsWithTermFees, searchTerm]);

  const handlePayment = (amount: number, method: 'Cash' | 'Online') => {
    if (selectedStudent) {
      onPayFee(selectedStudent.id, amount, method);
      alert(`Payment of ₹${amount} via ${method} for ${selectedStudent.firstName} recorded successfully.`);
      setSelectedStudent(null);
    }
  };

  const inputClasses = "w-full h-[50px] p-3 px-5 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";

  return (
    <>
    <style>{`
        @media (max-width: 768px) {
            .responsive-table thead { display: none; }
            .responsive-table tr {
                display: block; margin-bottom: 1rem; border: 1px solid var(--border-dark);
                border-radius: 0.5rem; padding: 0.5rem;
            }
            .responsive-table td {
                display: block; text-align: right; padding: 0.75rem 0.5rem;
                border-bottom: 1px solid var(--border-dark);
            }
            .responsive-table td:last-child { border-bottom: none; }
            .responsive-table td::before {
                content: attr(data-label); float: left; font-weight: bold;
                color: var(--text-light);
            }
        }
    `}</style>
    <div className="bg-surface p-8 rounded-xl shadow-lg border border-border-color">
      <h1 className="text-3xl font-bold text-primary mb-6">Students with Due Fees</h1>
      
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search students by name, contact, or membership plan..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={inputClasses}
        />
      </div>

      <div className="overflow-y-auto max-h-[60vh]">
        <div className="overflow-x-auto">
          <table className="w-full text-left responsive-table">
            <thead className="sticky top-0 bg-surface z-10">
              <tr className="border-b-2 border-border-color">
                <th className="p-4 font-bold text-white">Sr No</th>
                <th className="p-4 font-bold text-white">Name</th>
                <th className="p-4 font-bold text-white">Contact</th>
                <th className="p-4 font-bold text-white">Membership Plan</th>
                <th className="p-4 font-bold text-white">Total Fees</th>
                <th className="p-4 font-bold text-white">Paid</th>
                <th className="p-4 font-bold text-white">Due</th>
                <th className="p-4 font-bold text-white">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student, index) => {
                return (
                  <tr key={student.id} className="border-b border-border-color hover:bg-primary/10">
                    <td data-label="Sr No" className="p-4 text-slate-300">{index + 1}</td>
                    <td data-label="Name" className="p-4 text-white">{student.firstName} ${student.lastName}</td>
                    <td data-label="Contact" className="p-4 text-slate-300">{student.contactNumber}</td>
                    <td data-label="Plan" className="p-4 text-slate-300">{student.membershipPlan}</td>
                    <td data-label="Total Fees" className="p-4 text-slate-300">₹{student.totalFeesForTerm}</td>
                    <td data-label="Paid" className="p-4 text-slate-300">₹{student.paidForTerm}</td>
                    <td data-label="Due" className="p-4 font-semibold text-red-500">₹{student.dueFeesForTerm}</td>
                    <td data-label="Action" className="p-4">
                       <ActionDropdown
                        onPay={() => setSelectedStudent(student)}
                        onRemind={() => setStudentForReminder(student)}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filteredStudents.length === 0 && <p className="text-center py-8 text-slate-400">{searchTerm ? 'No matching students found.' : 'No students with due fees.'}</p>}
        </div>
      </div>
       {selectedStudent && (
        <PaymentModal 
          student={selectedStudent} 
          onClose={() => setSelectedStudent(null)}
          onPay={handlePayment}
        />
      )}
      {studentForReminder && (
        <ReminderNoticeModal
          student={studentForReminder}
          companyProfile={companyProfile}
          receipts={receipts}
          onClose={() => setStudentForReminder(null)}
        />
      )}
    </div>
    </>
  );
};