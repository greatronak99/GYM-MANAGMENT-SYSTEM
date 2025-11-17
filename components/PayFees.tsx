
import React, { useState } from 'react';
import type { Student } from '../types';

export const PaymentModal: React.FC<{ student: Student; onPay: (amount: number, method: 'Cash' | 'Online') => void; onClose: () => void; }> = ({ student, onPay, onClose }) => {
    const dueAmount = student.totalFees - student.paidFees;
    const [amount, setAmount] = useState(dueAmount);
    const [method, setMethod] = useState<'Cash' | 'Online'>('Cash');

    const handlePay = () => {
        if(amount > 0 && amount <= dueAmount) {
            onPay(amount, method);
        } else {
            alert(`Invalid amount. Please enter a value between 1 and ${dueAmount}.`);
        }
    }
    
    const inputClasses = "w-full h-[50px] px-5 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
    const labelClasses = "block text-sm font-bold text-slate-300 mb-2 ml-4";
    const buttonClasses = "bg-primary text-black font-bold py-2 px-6 rounded-full hover:brightness-110 active:shadow-glow transition-all";
    const secondaryButtonClasses = "bg-border-color text-white font-bold py-2 px-6 rounded-full hover:brightness-125 active:shadow-glow active:shadow-slate-400/50 transition-all";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4">
            <div className="bg-surface rounded-xl shadow-lg border border-border-color p-8 m-4 max-w-md w-full">
                <h2 className="text-xl font-bold text-primary mb-4">Pay Fees for {student.firstName} {student.lastName}</h2>
                <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 p-3 bg-black/20 rounded-lg border border-border-color">
                        <p><strong className="text-slate-400">Total Fees:</strong> ₹{student.totalFees}</p>
                        <p><strong className="text-slate-400">Paid Amount:</strong> ₹{student.paidFees}</p>
                        <p className="col-span-2"><strong className="text-slate-400">Due Amount:</strong> <span className="font-semibold text-red-500">₹{dueAmount}</span></p>
                    </div>
                   <div>
                       <label htmlFor="amount" className={labelClasses}>Amount to Pay</label>
                       <input id="amount" type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} max={dueAmount} min="1" className={inputClasses} placeholder="Enter amount"/>
                   </div>
                   <div>
                        <label htmlFor="paymentMethod" className={labelClasses}>Payment Method</label>
                        <select id="paymentMethod" value={method} onChange={(e) => setMethod(e.target.value as 'Cash' | 'Online')} className={`${inputClasses} appearance-none`}>
                            <option className="bg-surface">Cash</option>
                            <option className="bg-surface">Online</option>
                        </select>
                   </div>
                   <div>
                       <label htmlFor="paymentDate" className={labelClasses}>Payment Date</label>
                       <input id="paymentDate" type="date" value={new Date().toISOString().split('T')[0]} readOnly className={`${inputClasses} bg-black/20 cursor-not-allowed`} />
                   </div>
                </div>
                 <div className="flex justify-end gap-4 mt-6">
                    <button onClick={onClose} className={secondaryButtonClasses}>Cancel</button>
                    <button onClick={handlePay} className={buttonClasses}>Confirm Payment</button>
                </div>
            </div>
        </div>
    );
};

export const PayFees: React.FC<{ students: Student[], onPayFee: (id: number, amount: number, method: 'Cash' | 'Online') => void }> = ({ students, onPayFee }) => {
    const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
    
    const handlePayment = (amount: number, method: 'Cash' | 'Online') => {
        if(selectedStudent) {
            onPayFee(selectedStudent.id, amount, method);
            alert(`Payment of ₹${amount} via ${method} for ${selectedStudent.firstName} recorded successfully.`);
            setSelectedStudent(null);
        }
    }
  
  const buttonClasses = "bg-primary text-black font-bold py-1 px-4 rounded-full hover:brightness-110 active:shadow-glow transition-all";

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
      <h1 className="text-3xl font-bold text-primary mb-6">Pay Fees</h1>
       <div className="overflow-x-auto">
        <table className="w-full text-left responsive-table">
          <thead>
            <tr className="border-b-2 border-border-color">
              <th className="p-4 font-bold text-white">Sr No</th>
              <th className="p-4 font-bold text-white">Name</th>
              <th className="p-4 font-bold text-white">Contact</th>
              <th className="p-4 font-bold text-white">Due Fees</th>
              <th className="p-4 font-bold text-white">Action</th>
            </tr>
          </thead>
          <tbody>
            {students.map((student, index) => (
              <tr key={student.id} className="border-b border-border-color hover:bg-primary/10">
                <td data-label="Sr No" className="p-4 text-slate-300">{index + 1}</td>
                <td data-label="Name" className="p-4 text-white">{student.firstName} {student.lastName}</td>
                <td data-label="Contact" className="p-4 text-slate-300">{student.contactNumber}</td>
                <td data-label="Due Fees" className="p-4 font-semibold text-red-500">₹{student.totalFees - student.paidFees}</td>
                <td data-label="Action" className="p-4">
                  <button onClick={() => setSelectedStudent(student)} className={buttonClasses}>
                    Pay Fees
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
         {students.length === 0 && <p className="text-center py-8 text-slate-400">No due fees to pay.</p>}
      </div>
       {selectedStudent && (
        <PaymentModal 
          student={selectedStudent} 
          onClose={() => setSelectedStudent(null)}
          onPay={(amount, method) => handlePayment(amount, method)}
        />
      )}
    </div>
    </>
  );
};