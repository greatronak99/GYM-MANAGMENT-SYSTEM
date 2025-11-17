
import React, { useState, useMemo, useEffect } from 'react';
import type { Student, Receipt, ReceiptItem } from '../types';
import { MEMBERSHIP_PLANS } from '../constants';

const StudentDetailsModal: React.FC<{ student: Student; receipts: Receipt[]; onClose: () => void; }> = ({ student, receipts, onClose }) => {
    const { currentTermItem, totalPaidForTerm } = useMemo(() => {
        let latestItem: ReceiptItem | null = null;
        let latestStartDateNum = 0;
        const studentReceipts = receipts.filter(r => r.studentId === student.id);
        const parseDateAsUTC = (dateString: string): number => {
            const [year, month, day] = dateString.split('-').map(Number);
            return Date.UTC(year, month - 1, day);
        };

        // Find the latest membership/renewal item to determine the start of the current term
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
        
        // Calculate total amount paid BEFORE the current term started
        let paidBeforeTerm = 0;
        if (latestStartDateNum > 0) {
            for (const receipt of studentReceipts) {
                for (const item of receipt.items) {
                    const issueDateNum = parseDateAsUTC(item.issueDate);
                    // Sum payments made before the start date of the current term
                    if (issueDateNum < latestStartDateNum) {
                        paidBeforeTerm += item.amountPaid;
                    }
                }
            }
        }

        // The amount paid during the current term is the student's cumulative total (the source of truth)
        // minus whatever was paid in previous terms. This correctly reflects manual updates to paidFees.
        const paidInTerm = student.paidFees - paidBeforeTerm;

        return { currentTermItem: latestItem, totalPaidForTerm: paidInTerm };
    }, [student.id, student.paidFees, receipts]);
    
    const planAmount = currentTermItem?.planAmount ?? 0;
    const discount = currentTermItem?.discount ?? 0;
    const totalFeesForTerm = planAmount - discount;
    const paidForTerm = totalPaidForTerm;
    const dueFeesForTerm = Math.max(0, totalFeesForTerm - paidForTerm);
    
    // Use term-specific dates if available, otherwise fall back to student-level data for robustness
    const startDateForTerm = currentTermItem?.startDate ?? student.joinDate;
    const endDateForTerm = currentTermItem?.endDate ?? student.endDate;
    const paymentMethodForTerm = student.paymentMethod;
    const membershipPlanForTerm = currentTermItem?.membershipPlan ?? student.membershipPlan;

    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-GB');

    const DetailItem: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
        <div className="flex justify-between items-center py-2">
            <p className="font-bold text-slate-400">{label}</p>
            <p className="text-white text-right break-words">{value}</p>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4" onClick={onClose}>
            <div className="bg-surface rounded-xl shadow-lg border border-border-color m-4 w-full max-w-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-6 sm:p-8 pb-4 border-b border-border-color shrink-0">
                    <h2 className="text-2xl font-bold text-primary">Student Details</h2>
                    <button onClick={onClose} className="text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
                </div>
                <div className="space-y-1 text-base overflow-y-auto p-6 sm:p-8">
                    <h3 className="text-lg font-bold text-slate-300 border-b border-border-color pb-2 mb-2">STUDENT DETAIL</h3>
                    <DetailItem label="Student Name:" value={`${student.firstName} ${student.lastName}`} />
                    <DetailItem label="Contact:" value={student.contactNumber} />
                    <DetailItem label="Address:" value={student.address} />
                    <DetailItem label="Father's Name:" value={student.fatherName || 'N/A'} />
                    <DetailItem label="Mother's Name:" value={student.motherName || 'N/A'} />
                    <DetailItem label="Admission Date:" value={formatDate(student.joinDate)} />
                    
                    <h3 className="text-lg font-bold text-slate-300 border-b border-border-color pb-2 mb-2 pt-4">PLAN DETAIL</h3>
                    <DetailItem label="Plan:" value={membershipPlanForTerm} />
                    <DetailItem label="Duration:" value={`${MEMBERSHIP_PLANS[membershipPlanForTerm].durationMonths} Month`} />
                    <DetailItem label="Starting Date:" value={formatDate(startDateForTerm)} />
                    <DetailItem label="End Date:" value={formatDate(endDateForTerm)} />
                    <DetailItem label="Plan Amount:" value={`₹${planAmount}`} />
                    <DetailItem label="Discount:" value={`₹${discount}`} />
                    <DetailItem label="Payable Fees:" value={`₹${totalFeesForTerm}`} />
                    <DetailItem label="Paid Fees:" value={`₹${paidForTerm}`} />
                    <DetailItem label="Due Fees:" value={<span className={`font-semibold ${dueFeesForTerm > 0 ? 'text-red-500' : 'text-green-500'}`}>₹{dueFeesForTerm > 0 ? dueFeesForTerm : 0}</span>} />
                    <DetailItem label="Payment:" value={paymentMethodForTerm} />
                </div>
            </div>
        </div>
    );
};

interface ViewStudentProps {
    students: Student[];
    receipts: Receipt[];
    studentToView?: Student | null;
    clearStudentToView?: () => void;
}


export const ViewStudent: React.FC<ViewStudentProps> = ({ students, receipts, studentToView, clearStudentToView }) => {
  const [filter, setFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);

  useEffect(() => {
    if (studentToView) {
        setSelectedStudent(studentToView);
    }
  }, [studentToView]);

  const handleCloseModal = () => {
    setSelectedStudent(null);
    if (clearStudentToView) {
        clearStudentToView();
    }
  };
  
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
            paidForTerm,
            dueFeesForTerm
        };
    });
  }, [students, receipts]);


  const filteredStudents = useMemo(() => {
    const today = new Date();
    today.setHours(0,0,0,0);
    const nextWeek = new Date();
    nextWeek.setDate(today.getDate() + 7);

    return studentsWithTermFees
      .filter(s => {
        switch (filter) {
          case 'Due Fees':
            return s.status === 'active' && s.dueFeesForTerm > 0;
          case 'Expiring Membership':
             const endDate = new Date(s.endDate);
             return s.status === 'active' && endDate <= nextWeek;
          case 'Removed Students':
            return s.status === 'removed';
          case 'Available':
            return s.status === 'active';
          case 'All':
          default:
            return true;
        }
      })
      .filter(s => {
        if (!searchTerm) return true;
        const searchLower = searchTerm.toLowerCase();
        return (
          s.firstName.toLowerCase().includes(searchLower) ||
          s.lastName.toLowerCase().includes(searchLower) ||
          s.contactNumber.includes(searchLower) ||
          s.address.toLowerCase().includes(searchLower)
        );
      });
  }, [studentsWithTermFees, filter, searchTerm]);

  const inputClasses = "h-[50px] p-3 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
  const buttonClasses = "bg-primary/80 text-primary font-bold py-1 px-4 rounded-full hover:bg-primary/100 active:shadow-glow transition-all";
  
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
      <h1 className="text-3xl font-bold text-primary mb-6">View Students</h1>
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <div className="flex gap-4">
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputClasses} appearance-none`}>
                <option className="bg-surface" >All</option>
                <option className="bg-surface" >Available</option>
                <option className="bg-surface" >Due Fees</option>
                <option className="bg-surface" >Expiring Membership</option>
                <option className="bg-surface" >Removed Students</option>
            </select>
        </div>
        <input
          type="text"
          placeholder="Search by name, contact, etc."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className={`${inputClasses} w-full md:w-1/3`}
        />
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left responsive-table">
          <thead>
            <tr className="border-b-2 border-border-color">
              <th className="p-4 font-bold text-white">Sr No</th>
              <th className="p-4 font-bold text-white">Name</th>
              <th className="p-4 font-bold text-white">Contact</th>
              <th className="p-4 font-bold text-white">Membership Plan</th>
              <th className="p-4 font-bold text-white">Paid Fees</th>
              <th className="p-4 font-bold text-white">Due Fees</th>
              <th className="p-4 font-bold text-white">End Date</th>
              <th className="p-4 font-bold text-white">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredStudents.map((student, index) => {
              return (
                <tr key={student.id} className="border-b border-border-color hover:bg-primary/10">
                  <td data-label="Sr No" className="p-4 text-slate-300">{index + 1}</td>
                  <td data-label="Name" className="p-4 text-white">{student.firstName} {student.lastName}</td>
                  <td data-label="Contact" className="p-4 text-slate-300">{student.contactNumber}</td>
                  <td data-label="Membership Plan" className="p-4 text-slate-300">{student.membershipPlan}</td>
                  <td data-label="Paid Fees" className="p-4 text-slate-300">₹{student.paidForTerm}</td>
                  <td data-label="Due Fees" className={`p-4 font-semibold ${student.dueFeesForTerm > 0 ? 'text-red-500' : 'text-green-500'}`}>
                    ₹{student.dueFeesForTerm > 0 ? student.dueFeesForTerm : 0}
                  </td>
                  <td data-label="End Date" className="p-4 text-slate-300">{new Date(student.endDate).toLocaleDateString('en-GB')}</td>
                  <td data-label="Action" className="p-4">
                    <button onClick={() => setSelectedStudent(student)} className={buttonClasses}>
                      View
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {filteredStudents.length === 0 && <p className="text-center py-8 text-slate-400">No students found. Please add a new student to get started.</p>}
      </div>
      {selectedStudent && <StudentDetailsModal student={selectedStudent} receipts={receipts} onClose={handleCloseModal} />}
    </div>
    </>
  );
};