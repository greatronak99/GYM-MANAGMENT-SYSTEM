
import React, { useState } from 'react';
import type { Student } from '../types';
import { PaymentModal } from './PayFees';

const ConfirmationModal: React.FC<{ onConfirm: () => void; onCancel: () => void; studentName: string }> = ({ onConfirm, onCancel, studentName }) => (
    <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4">
        <div className="bg-surface rounded-xl shadow-lg border border-border-color p-8 m-4 max-w-md w-full text-center">
            <h2 className="text-xl font-bold text-primary mb-4">Are you sure?</h2>
            <p className="text-slate-300 mb-6">You are about to remove <span className="font-semibold text-white">{studentName}</span>. This action cannot be undone.</p>
            <div className="flex justify-center gap-4">
                <button onClick={onCancel} className="bg-border-color text-white font-bold py-2 px-6 rounded-full hover:brightness-125 active:shadow-glow active:shadow-slate-400/50 transition-all">
                    Cancel
                </button>
                <button onClick={onConfirm} className="bg-red-500 text-white font-bold py-2 px-6 rounded-full hover:bg-red-600 active:shadow-glow active:shadow-red-500/50 transition-all">
                    Yes, Remove
                </button>
            </div>
        </div>
    </div>
);

const DueFeesWarningModal: React.FC<{ 
    student: Student; 
    onClose: () => void;
    onPay: () => void;
    onRemove: () => void;
}> = ({ student, onClose, onPay, onRemove }) => {
    const dueAmount = student.totalFees - student.paidFees;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 p-4">
            <div className="bg-surface rounded-xl shadow-lg border border-border-color p-6 m-4 max-w-md w-full relative">
                <button onClick={onClose} className="absolute top-2 right-2 text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
                <h2 className="text-xl font-bold text-primary mb-4">Due Fees Pending</h2>
                <div className="space-y-3 text-sm border-t border-b border-border-color py-4 mb-6">
                    <p><strong className="text-slate-400 w-32 inline-block">Student Name:</strong> <span className="font-semibold text-white">{student.firstName} {student.lastName}</span></p>
                    <p><strong className="text-slate-400 w-32 inline-block">Membership:</strong> {student.membershipPlan}</p>
                    <p><strong className="text-slate-400 w-32 inline-block">Due Amount:</strong> <span className="font-bold text-red-500">₹{dueAmount}</span></p>
                </div>
                <div className="flex justify-end gap-4">
                    <button onClick={onPay} className="bg-primary text-black font-bold py-2 px-4 rounded-full hover:brightness-110 active:shadow-glow transition-all">
                        Pay Fees
                    </button>
                    <button onClick={onRemove} className="bg-red-500 text-white font-bold py-2 px-4 rounded-full hover:bg-red-600 active:shadow-glow active:shadow-red-500/50 transition-all">
                        Remove Anyway
                    </button>
                </div>
            </div>
        </div>
    );
};


export const RemovedStudent: React.FC<{ 
    students: Student[], 
    onRemoveStudent: (id: number) => void,
    onPayFee: (id: number, amount: number, method: 'Cash' | 'Online') => void 
}> = ({ students, onRemoveStudent, onPayFee }) => {
    const [studentForAction, setStudentForAction] = useState<Student | null>(null);
    const [isDueFeesModalOpen, setDueFeesModalOpen] = useState(false);
    const [isConfirmModalOpen, setConfirmModalOpen] = useState(false);
    const [isPaymentModalOpen, setPaymentModalOpen] = useState(false);

    const activeStudents = students.filter(s => s.status === 'active');

    const resetState = () => {
        setStudentForAction(null);
        setDueFeesModalOpen(false);
        setConfirmModalOpen(false);
        setPaymentModalOpen(false);
    };

    const handleRemoveClick = (student: Student) => {
        setStudentForAction(student);
        const dueFees = student.totalFees - student.paidFees;
        if (dueFees > 0) {
            setDueFeesModalOpen(true);
        } else {
            setConfirmModalOpen(true);
        }
    };
    
    const handleProceedToPay = () => {
        setDueFeesModalOpen(false);
        setPaymentModalOpen(true);
    };

    const handleProceedToRemove = () => {
        setDueFeesModalOpen(false);
        setConfirmModalOpen(true);
    };

    const handleConfirmRemove = () => {
        if(studentForAction) {
            onRemoveStudent(studentForAction.id);
            resetState();
            alert('Student removed successfully.');
        }
    }
    
    const handlePayment = (amount: number, method: 'Cash' | 'Online') => {
        if(studentForAction) {
            onPayFee(studentForAction.id, amount, method);
            alert(`Payment of ₹${amount} via ${method} for ${studentForAction.firstName} recorded successfully.`);
            resetState();
        }
    }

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
            <h1 className="text-3xl font-bold text-primary mb-6">Remove a Student</h1>
             <div className="overflow-x-auto">
                <table className="w-full text-left responsive-table">
                    <thead>
                        <tr className="border-b-2 border-border-color">
                            <th className="p-4 font-bold text-white">Sr No</th>
                            <th className="p-4 font-bold text-white">Name</th>
                            <th className="p-4 font-bold text-white">Contact</th>
                            <th className="p-4 font-bold text-white">Membership Plan</th>
                            <th className="p-4 font-bold text-white">Join Date</th>
                            <th className="p-4 font-bold text-white">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {activeStudents.map((student, index) => (
                            <tr key={student.id} className="border-b border-border-color hover:bg-primary/10 transition-colors">
                                <td data-label="Sr No" className="p-4 text-slate-300">{index + 1}</td>
                                <td data-label="Name" className="p-4 text-white">{student.firstName} {student.lastName}</td>
                                <td data-label="Contact" className="p-4 text-slate-300">{student.contactNumber}</td>
                                <td data-label="Plan" className="p-4 text-slate-300">{student.membershipPlan}</td>
                                <td data-label="Join Date" className="p-4 text-slate-300">{new Date(student.joinDate).toLocaleDateString('en-GB')}</td>
                                <td data-label="Action" className="p-4">
                                    <button 
                                      onClick={() => handleRemoveClick(student)} 
                                      className="bg-red-500 text-white font-bold py-2 px-4 rounded-full hover:bg-red-600 active:shadow-glow active:shadow-red-500/50 transition-all"
                                      aria-label={`Remove student ${student.firstName} ${student.lastName}`}
                                    >
                                      Remove
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {activeStudents.length === 0 && <p className="text-center py-8 text-slate-400">No active students to remove.</p>}
            </div>
            {isDueFeesModalOpen && studentForAction && (
                <DueFeesWarningModal 
                    student={studentForAction}
                    onClose={resetState}
                    onPay={handleProceedToPay}
                    onRemove={handleProceedToRemove}
                />
            )}
            {isConfirmModalOpen && studentForAction && (
                <ConfirmationModal 
                    studentName={`${studentForAction.firstName} ${studentForAction.lastName}`}
                    onConfirm={handleConfirmRemove}
                    onCancel={resetState}
                />
            )}
            {isPaymentModalOpen && studentForAction && (
                <PaymentModal
                    student={studentForAction}
                    onClose={resetState}
                    onPay={handlePayment}
                />
            )}
        </div>
        </>
    )
}