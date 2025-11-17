
import React, { useMemo, useState, useEffect } from 'react';
import type { Student } from '../types';
import { MEMBERSHIP_PLANS } from '../constants';
import { PaymentModal } from './PayFees';

// Modal to warn about due fees before renewal
const DueFeesWarningModal: React.FC<{
  student: Student;
  onClose: () => void;
  onPay: () => void;
  onRenewAnyway: () => void;
}> = ({ student, onClose, onPay, onRenewAnyway }) => {
  const dueAmount = student.totalFees - student.paidFees;
  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4">
      <div className="bg-surface rounded-xl shadow-lg border border-border-color p-6 m-4 max-w-md w-full relative">
        <button onClick={onClose} className="absolute top-2 right-2 text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
        <h2 className="text-xl font-bold text-primary mb-4">Due Fees Pending</h2>
        <p className="mb-4 text-slate-300">
          {student.firstName} has pending dues of <span className="font-bold text-red-500">₹{dueAmount}</span>. Please clear the dues before renewing the membership.
        </p>
        <div className="flex justify-end gap-4">
          <button onClick={onPay} className="bg-primary text-black font-bold py-2 px-4 rounded-full hover:brightness-110 active:shadow-glow transition-all">
            Pay Fees
          </button>
          <button onClick={onRenewAnyway} className="bg-border-color text-white font-bold py-2 px-4 rounded-full hover:brightness-125 active:shadow-glow active:shadow-slate-400/50 transition-all">
            Renew Anyway
          </button>
        </div>
      </div>
    </div>
  );
};

// Modal form for renewing a membership
export const RenewalFormModal: React.FC<{
  student: Student;
  onRenew: (
    updatedPersonalData: Partial<Student>,
    renewalDetails: {
      newPlan: keyof typeof MEMBERSHIP_PLANS;
      discount: number;
      paidAmount: number;
      paymentMethod: 'Cash' | 'Online';
      newJoinDate: string;
    }
  ) => void;
  onClose: () => void;
  triggerNotification: (message: string, type?: 'success' | 'error') => void;
}> = ({ student, onRenew, onClose, triggerNotification }) => {
  const [formData, setFormData] = useState({
    ...student,
    newPlan: '1 Month' as keyof typeof MEMBERSHIP_PLANS,
    discount: 0,
    paidAmount: 0,
    paymentMethod: 'Cash' as 'Cash' | 'Online',
    newJoinDate: new Date().toISOString().split('T')[0],
  });

  const planPrice = MEMBERSHIP_PLANS[formData.newPlan].price;
  const payableAmount = planPrice - formData.discount;

  useEffect(() => {
    setFormData(prev => ({ ...prev, paidAmount: Math.max(0, planPrice - prev.discount) }));
  }, [formData.newPlan, formData.discount, planPrice]);


  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    if (name === 'contactNumber') {
        const numericValue = value.replace(/[^0-9]/g, '');
        if (numericValue.length > 10) return;
        setFormData(prev => ({ ...prev, contactNumber: numericValue }));
        return;
    }
    if ((name === 'discount' || name === 'paidAmount') && value && !/^\d*\.?\d*$/.test(value)) {
        triggerNotification('Please enter numbers only.', 'error');
        return;
    }
    const isNumberField = ['discount', 'paidAmount'].includes(name);
    setFormData(prev => ({
      ...prev,
      [name]: isNumberField ? (value === '' ? 0 : parseFloat(value)) : value,
    }));
  };
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.contactNumber.length !== 10) {
      triggerNotification('Contact number must be exactly 10 digits.', 'error');
      return;
    }

    const { newPlan, discount, paidAmount, paymentMethod, newJoinDate, ...personalData } = formData;
    onRenew(
        personalData,
        { newPlan, discount, paidAmount, paymentMethod, newJoinDate }
    );
    onClose();
  };

  const inputClasses = "w-full h-[50px] px-5 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
  const labelClasses = "block text-sm font-bold text-slate-300 mb-2 ml-4";

  return (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-start z-50 p-4 overflow-y-auto">
      <div className="bg-surface rounded-xl shadow-lg border border-border-color p-8 m-4 max-w-4xl w-full my-auto">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-primary">Renew Membership for {student.firstName}</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-6">
            <h3 className="font-bold text-lg border-b border-border-color pb-2 text-slate-300">Student Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} className={inputClasses} placeholder="First Name"/>
                <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} className={inputClasses} placeholder="Last Name"/>
                <input type="text" name="fatherName" value={formData.fatherName} onChange={handleChange} className={inputClasses} placeholder="Father's Name"/>
                <input type="text" name="motherName" value={formData.motherName} onChange={handleChange} className={inputClasses} placeholder="Mother's Name"/>
                <div>
                    <div className={`${inputClasses} flex items-center gap-2 px-3`}>
                        <span className="text-slate-400 font-semibold pl-2">+91</span>
                        <input 
                            type="tel" 
                            name="contactNumber" 
                            value={formData.contactNumber} 
                            onChange={handleChange} 
                            className="bg-transparent w-full outline-none text-white/90" 
                            placeholder="XXXXXXXXXX"
                            maxLength={10}
                            pattern="\d{10}"
                        />
                    </div>
                </div>
                <input type="text" name="address" value={formData.address} onChange={handleChange} className={inputClasses} placeholder="Address"/>
            </div>

            <h3 className="font-bold text-lg border-b border-border-color pb-2 pt-4 text-slate-300">New Plan Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <select name="newPlan" value={formData.newPlan} onChange={handleChange} className={`${inputClasses} appearance-none`}>
                    {Object.keys(MEMBERSHIP_PLANS).map(plan => <option className="bg-surface" key={plan} value={plan}>{plan}</option>)}
                </select>
                <div className="p-3 border-2 border-border-color rounded-full flex flex-col justify-center items-center h-[50px]">
                    <span className="text-sm font-bold text-slate-300">Plan Fees:</span>
                    <span className="text-lg text-white font-semibold">₹{planPrice}</span>
                </div>
                <input type="text" name="discount" value={formData.discount || ''} onChange={handleChange} className={inputClasses} placeholder="Discount (₹)"/>
            </div>
             <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-3 border-2 border-primary rounded-full text-primary font-semibold flex flex-col justify-center items-center h-[50px]">
                    <span className="text-sm font-bold text-slate-300">Payable Amount:</span>
                    <span className="text-lg font-bold">₹{payableAmount > 0 ? payableAmount : 0}</span>
                </div>
                <input type="text" name="paidAmount" value={formData.paidAmount || ''} onChange={handleChange} className={inputClasses} placeholder="Paid Fees (₹)"/>
                <select name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className={`${inputClasses} appearance-none`}>
                    <option className="bg-surface">Cash</option>
                    <option className="bg-surface">Online</option>
                </select>
            </div>
             <div className="flex justify-between items-center border-t border-border-color pt-6">
                <input type="date" name="newJoinDate" value={formData.newJoinDate} onChange={handleChange} className={`${inputClasses} w-auto`} />
                <button type="submit" className="bg-green-600 text-white font-bold py-3 px-6 rounded-full hover:bg-green-700 active:shadow-glow active:shadow-green-500/50 transition-all">
                    Confirm Renewal
                </button>
            </div>
        </form>
      </div>
    </div>
  );
};


interface ExpiringMembershipProps {
  students: Student[];
  onRenewMembership: (
    studentId: number,
    updatedPersonalData: Partial<Student>,
    renewalDetails: {
      newPlan: keyof typeof MEMBERSHIP_PLANS;
      discount: number;
      paidAmount: number;
      paymentMethod: 'Cash' | 'Online';
      newJoinDate: string;
    }
  ) => void;
  onPayFee: (id: number, amount: number, method: 'Cash' | 'Online') => void;
  triggerNotification: (message: string, type?: 'success' | 'error') => void;
}

export const ExpiringMembership: React.FC<ExpiringMembershipProps> = ({ students, onRenewMembership, onPayFee, triggerNotification }) => {
  const [studentForAction, setStudentForAction] = useState<Student | null>(null);
  const [isDueFeesModalOpen, setDueFeesModalOpen] = useState(false);
  const [isRenewalFormOpen, setRenewalFormOpen] = useState(false);
  const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);
  
  const expiringStudents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const nextWeek = new Date(today);
    nextWeek.setDate(today.getDate() + 7);

    return students
      .filter(s => {
        const endDate = new Date(s.endDate);
        return endDate <= nextWeek;
      })
      .sort((a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime());
  }, [students]);

  const handleRenewClick = (student: Student) => {
    setStudentForAction(student);
    const dueFees = student.totalFees - student.paidFees;
    if (dueFees > 0) {
      setDueFeesModalOpen(true);
    } else {
      setRenewalFormOpen(true);
    }
  };

  const handlePayAndRenew = () => {
    setDueFeesModalOpen(false);
    setPaymentModalOpen(true);
  };
  
  const handlePaymentSuccess = (amount: number, method: 'Cash' | 'Online') => {
      if (studentForAction) {
          onPayFee(studentForAction.id, amount, method);
          setPaymentModalOpen(false);
          // The student prop will update, so we find the latest version
          const updatedStudent = students.find(s => s.id === studentForAction.id);
          if (updatedStudent && (updatedStudent.totalFees - updatedStudent.paidFees <= 0)) {
              setStudentForAction(updatedStudent); // use fresh data
              setRenewalFormOpen(true);
          } else {
              triggerNotification('Dues not fully cleared.', 'error');
              setStudentForAction(null);
          }
      }
  };

  const handleRenewSubmit = (
    updatedPersonalData: Partial<Student>,
    renewalDetails: {
      newPlan: keyof typeof MEMBERSHIP_PLANS;
      discount: number;
      paidAmount: number;
      paymentMethod: 'Cash' | 'Online';
      newJoinDate: string;
    }
  ) => {
    if (studentForAction) {
      onRenewMembership(studentForAction.id, updatedPersonalData, renewalDetails);
      triggerNotification(`✅ ${studentForAction.firstName}'s membership renewed successfully!`, 'success');
      setStudentForAction(null);
    }
  };

  const resetModals = () => {
    setStudentForAction(null);
    setDueFeesModalOpen(false);
    setRenewalFormOpen(false);
    setPaymentModalOpen(false);
  };

  return (
    <>
    <style>{`
      @keyframes pulse-faint-red {
        50% { background-color: rgba(239, 68, 68, 0.1); } /* red-500/10 */
      }
      .animate-pulse-faint-red {
        animation: pulse-faint-red 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
      }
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
      <h1 className="text-3xl font-bold text-primary mb-6">Expiring & Expired Memberships</h1>
      <div className="overflow-x-auto">
        <table className="w-full text-left responsive-table">
          <thead>
            <tr className="border-b-2 border-border-color">
              <th className="p-4 font-bold text-white">Sr No</th>
              <th className="p-4 font-bold text-white">Name</th>
              <th className="p-4 font-bold text-white">Contact</th>
              <th className="p-4 font-bold text-white">Plan</th>
              <th className="p-4 font-bold text-white">Paid Fees</th>
              <th className="p-4 font-bold text-white">Due Fees</th>
              <th className="p-4 font-bold text-white">End Date</th>
              <th className="p-4 font-bold text-white">Days Left</th>
              <th className="p-4 font-bold text-white">Action</th>
            </tr>
          </thead>
          <tbody>
            {expiringStudents.map((student, index) => {
              const dueFees = student.totalFees - student.paidFees;
              const today = new Date();
              today.setHours(0, 0, 0, 0);
              const endDate = new Date(student.endDate);
              endDate.setHours(0, 0, 0, 0);

              const timeDiff = endDate.getTime() - today.getTime();
              const daysLeft = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
              
              const isExpired = daysLeft < 0;

              return (
                <tr key={student.id} className={`border-b border-border-color ${isExpired ? 'animate-pulse-faint-red' : 'hover:bg-primary/10'}`}>
                  <td data-label="Sr No" className="p-4 text-slate-300">{index + 1}</td>
                  <td data-label="Name" className="p-4 text-white font-semibold">{student.firstName} {student.lastName}</td>
                  <td data-label="Contact" className="p-4 text-slate-300">{student.contactNumber}</td>
                  <td data-label="Plan" className="p-4 text-slate-300">{student.membershipPlan}</td>
                  <td data-label="Paid Fees" className="p-4 text-slate-300">₹{student.paidFees}</td>
                  <td data-label="Due Fees" className={`p-4 font-semibold ${dueFees > 0 ? 'text-red-500' : 'text-green-500'}`}>
                    ₹{dueFees > 0 ? dueFees : 0}
                  </td>
                  <td data-label="End Date" className="p-4 font-bold text-white">{new Date(student.endDate).toLocaleDateString('en-GB')}</td>
                  <td data-label="Days Left" className="p-4 font-semibold text-white">{daysLeft}</td>
                  <td data-label="Action" className="p-4">
                    <button onClick={() => handleRenewClick(student)} className="bg-green-600 text-white py-2 px-4 rounded-full hover:bg-green-700 font-semibold active:shadow-glow active:shadow-green-500/50 transition-all">
                      Renew Membership
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {expiringStudents.length === 0 && <p className="text-center py-8 text-slate-400">No memberships are expiring or have expired recently.</p>}
      </div>

      {isDueFeesModalOpen && studentForAction && (
        <DueFeesWarningModal
          student={studentForAction}
          onClose={resetModals}
          onPay={handlePayAndRenew}
          onRenewAnyway={() => {
            setDueFeesModalOpen(false);
            setRenewalFormOpen(true);
          }}
        />
      )}

      {isPaymentModalOpen && studentForAction && (
        <PaymentModal
          student={studentForAction}
          onClose={resetModals}
          onPay={handlePaymentSuccess}
        />
      )}

      {isRenewalFormOpen && studentForAction && (
        <RenewalFormModal
          student={studentForAction}
          onClose={resetModals}
          onRenew={handleRenewSubmit}
          triggerNotification={triggerNotification}
        />
      )}
    </div>
    </>
  );
};