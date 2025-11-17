import React, { useState, useMemo, useEffect } from 'react';
import type { Student, Receipt, ReceiptItem } from '../types';
import { MEMBERSHIP_PLANS } from '../constants';

const CalendarIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
);

const capitalizeWords = (str: string): string => {
  if (!str) return '';
  return str
    .toLowerCase()
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

const UpdateModal: React.FC<{
  student: Student;
  onUpdate: (student: Student, startingDate: string) => void;
  onClose: () => void;
  receipts: Receipt[];
  triggerNotification: (message: string, type?: 'success' | 'error') => void;
}> = ({ student, onUpdate, onClose, receipts, triggerNotification }) => {
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        fatherName: '',
        motherName: '',
        contactNumber: '',
        address: '',
        membershipPlan: '1 Month' as keyof typeof MEMBERSHIP_PLANS,
        totalFees: MEMBERSHIP_PLANS['1 Month'].price,
        discount: 0,
        paidFees: 0, // This will now hold TERM-SPECIFIC paid fees
        paymentMethod: 'Cash' as 'Cash' | 'Online',
        joinDate: new Date().toISOString().split('T')[0],
    });
    const [startingDate, setStartingDate] = useState('');
    const [endDate, setEndDate] = useState('');

    useEffect(() => {
        const studentReceipts = receipts.filter(r => r.studentId === student.id);
        let latestItem: ReceiptItem | null = null;
        let latestStartDateNum = 0;
        const parseDateAsUTC = (dateString: string): number => {
            const [year, month, day] = dateString.split('-').map(Number);
            return Date.UTC(year, month - 1, day);
        };

        for (const receipt of studentReceipts) {
            for (const item of receipt.items) {
                if (item.startDate) { // It's a membership term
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
        const paidForThisTerm = student.paidFees - paidBeforeTerm;
        
        const discount = latestItem ? latestItem.discount : 0;
        const planPrice = MEMBERSHIP_PLANS[student.membershipPlan].price;

        setFormData({
            firstName: student.firstName,
            lastName: student.lastName,
            fatherName: student.fatherName || '',
            motherName: student.motherName || '',
            contactNumber: student.contactNumber,
            address: student.address,
            membershipPlan: student.membershipPlan,
            totalFees: planPrice, // This is term-specific total fees
            discount: discount,
            paidFees: paidForThisTerm, // Set term-specific paid fees in the form
            paymentMethod: student.paymentMethod,
            joinDate: student.joinDate,
        });
        setStartingDate(latestItem?.startDate || student.joinDate);
        setEndDate(student.endDate);
    }, [student, receipts]);

    useEffect(() => {
        const planPrice = MEMBERSHIP_PLANS[formData.membershipPlan].price;
        setFormData(prev => ({ ...prev, totalFees: planPrice }));
        
        const plan = MEMBERSHIP_PLANS[formData.membershipPlan];
        if (startingDate && plan) {
            const sDate = new Date(startingDate);
            const newEndDate = new Date(sDate);
            newEndDate.setMonth(sDate.getMonth() + plan.durationMonths);
            setEndDate(newEndDate.toISOString().split('T')[0]);
        }
    }, [formData.membershipPlan, startingDate]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'contactNumber') {
            const numericValue = value.replace(/[^0-9]/g, '');
            if (numericValue.length > 10) return;
            setFormData(prev => ({ ...prev, contactNumber: numericValue }));
            return;
        }
        if ((name === 'discount' || name === 'paidFees') && value && !/^\d*\.?\d*$/.test(value)) {
            triggerNotification('Please enter numbers only.');
            return;
        }
        const isNumberField = ['totalFees', 'discount', 'paidFees'].includes(name);
        setFormData(prev => ({ ...prev, [name]: isNumberField ? (value === '' ? 0 : parseFloat(value)) : value }));
    };

    const handleCapitalizeOnBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({
          ...prev,
          [name]: capitalizeWords(value),
        }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.contactNumber.length !== 10) {
            triggerNotification('Contact number must be exactly 10 digits.');
            return;
        }

        const studentReceipts = receipts.filter(r => r.studentId === student.id);
        let latestItem: ReceiptItem | null = null;
        let latestStartDateNum = 0;
        const parseDateAsUTC = (dateString: string): number => {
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

        const newPaidForTerm = formData.paidFees;
        const newCumulativePaidFees = paidBeforeTerm + newPaidForTerm;
        
        const oldTermPayable = latestItem ? (latestItem.planAmount - latestItem.discount) : 0;
        const newTermPayable = formData.totalFees - formData.discount;
        const newCumulativeTotalFees = student.totalFees - oldTermPayable + newTermPayable;

        if (newPaidForTerm > newTermPayable) {
            triggerNotification('Paid fees (this term) cannot exceed the payable amount for this term.', 'error');
            return;
        }
        
        const { discount, totalFees, paidFees, ...studentData } = formData;
        
        const updatedStudent: Student = {
            ...student,
            ...studentData,
            totalFees: newCumulativeTotalFees,
            paidFees: newCumulativePaidFees,
            endDate: endDate,
        };

        onUpdate(updatedStudent, startingDate);
        onClose();
    };


    const payableAmount = formData.totalFees - formData.discount;
    const inputClasses = "w-full h-[50px] px-5 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
    const labelClasses = "block text-sm font-bold text-slate-300 mb-2 ml-4";

    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-start z-50 p-4 overflow-y-auto">
            <div className="bg-surface rounded-xl shadow-lg border border-border-color p-6 md:p-8 m-4 max-w-5xl w-full my-auto" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold text-primary">Update Details for {student.firstName}</h2>
                    <button onClick={onClose} className="text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                        <div>
                            <label className={labelClasses}>First Name</label>
                            <input type="text" name="firstName" value={formData.firstName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Last Name</label>
                            <input type="text" name="lastName" value={formData.lastName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Father Name</label>
                            <input type="text" name="fatherName" value={formData.fatherName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} />
                        </div>
                        <div>
                            <label className={labelClasses}>Mother Name</label>
                            <input type="text" name="motherName" value={formData.motherName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} />
                        </div>
                        <div>
                            <label className={labelClasses}>Contact Number</label>
                            <div className={`${inputClasses} flex items-center gap-2 px-3`}>
                                <span className="text-slate-400 font-semibold pl-2">+91</span>
                                <input 
                                    type="tel" 
                                    name="contactNumber" 
                                    value={formData.contactNumber} 
                                    onChange={handleChange} 
                                    className="bg-transparent w-full outline-none text-white/90" 
                                    placeholder="XXXXXXXXXX"
                                    required 
                                    maxLength={10}
                                    pattern="\d{10}"
                                />
                            </div>
                        </div>
                        <div>
                            <label className={labelClasses}>Address</label>
                            <input type="text" name="address" value={formData.address} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} required />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-border-color pt-6">
                        <div>
                            <label className={labelClasses}>Membership Plan</label>
                            <select name="membershipPlan" value={formData.membershipPlan} onChange={handleChange} className={`${inputClasses} appearance-none`}>
                                {Object.keys(MEMBERSHIP_PLANS).map(plan => <option className="bg-surface" key={plan} value={plan}>{plan}</option>)}
                            </select>
                        </div>
                        <div className="p-3 border-2 border-border-color rounded-full flex flex-col justify-center items-center h-[50px]">
                            <span className="text-sm font-bold text-slate-300">Total Fees:</span>
                            <span className="text-lg text-white font-semibold">₹{formData.totalFees}</span>
                        </div>
                        <div>
                            <label className={labelClasses}>Discount (₹)</label>
                            <input type="text" name="discount" value={formData.discount === 0 ? '' : formData.discount} onChange={handleChange} className={inputClasses} />
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="p-3 border-2 border-primary rounded-full text-primary font-semibold flex flex-col justify-center items-center h-[50px]">
                            <span className="text-sm font-bold text-slate-300">Payable Amount:</span>
                            <span className="text-lg font-bold">₹{payableAmount > 0 ? payableAmount : 0}</span>
                        </div>
                        <div>
                            <label className={labelClasses}>Paid Fees (This Term)</label>
                            <input type="text" name="paidFees" value={formData.paidFees} onChange={handleChange} className={inputClasses} required />
                        </div>
                        <div>
                            <label className={labelClasses}>Payment Method</label>
                            <select name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className={`${inputClasses} appearance-none`}>
                                <option className="bg-surface">Cash</option>
                                <option className="bg-surface">Online</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex flex-col md:flex-row justify-between md:items-end gap-6 md:gap-4 border-t border-border-color pt-6">
                        <div className="flex flex-col sm:flex-row gap-6 sm:gap-4 w-full md:w-auto">
                             <div>
                                <label className={labelClasses}>Admission Date</label>
                                <div className={`${inputClasses} flex items-center justify-between`}>
                                    <input type="date" name="joinDate" value={formData.joinDate} onChange={handleChange} className="bg-transparent w-full outline-none text-white/90" style={{ colorScheme: 'dark' }} />
                                    <CalendarIcon />
                                </div>
                            </div>
                            <div>
                                <label className={labelClasses}>Starting Date</label>
                                <div className={`${inputClasses} flex items-center justify-between`}>
                                    <input type="date" name="startingDate" value={startingDate} onChange={(e) => setStartingDate(e.target.value)} className="bg-transparent w-full outline-none text-white/90" style={{ colorScheme: 'dark' }} />
                                    <CalendarIcon />
                                </div>
                            </div>
                            <div>
                                <label className={labelClasses}>End Date</label>
                                <div className={`${inputClasses} flex items-center justify-between`}>
                                    <input type="date" name="endDate" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent w-full outline-none text-white/90" style={{ colorScheme: 'dark' }} />
                                    <CalendarIcon />
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-4 justify-end w-full md:w-auto flex-wrap">
                            <button type="button" onClick={onClose} className="bg-border-color text-white font-bold py-3 px-6 rounded-full hover:brightness-125 transition-all">
                                Cancel
                            </button>
                            <button type="submit" className="bg-primary text-black font-bold py-3 px-6 rounded-full hover:brightness-110 active:shadow-glow transition-all">
                                Update Student
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};


interface UpdateStudentProps {
  students: Student[];
  onUpdateStudent: (student: Student, startingDate: string) => void;
  receipts: Receipt[];
  triggerNotification: (message: string, type?: 'success' | 'error') => void;
}

export const UpdateStudent: React.FC<UpdateStudentProps> = ({ students, onUpdateStudent, receipts, triggerNotification }) => {
    const [filter, setFilter] = useState('All');
    const [searchTerm, setSearchTerm] = useState('');
    const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);

    const filteredStudents = useMemo(() => {
        const today = new Date();
        const nextWeek = new Date();
        nextWeek.setDate(today.getDate() + 7);

        return students
            .filter(s => {
                switch (filter) {
                    case 'Due Fees':
                        return s.paidFees < s.totalFees;
                    case 'Expiring Membership':
                        const endDate = new Date(s.endDate);
                        return endDate > today && endDate <= nextWeek;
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
                    String(s.id).includes(searchLower)
                );
            });
    }, [students, filter, searchTerm]);

    const inputClasses = "h-[50px] p-3 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
    const buttonClasses = "bg-primary text-black font-bold py-2 px-4 rounded-full hover:brightness-110 active:shadow-glow transition-all";

    return (
        <>
        <div className="bg-surface p-8 rounded-xl shadow-lg border border-border-color">
            <h1 className="text-3xl font-bold text-primary mb-6">Update Student Information</h1>
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
                <input
                    type="text"
                    placeholder="Search by name, ID, or phone..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className={`${inputClasses} w-full md:w-1/2`}
                />
                <select value={filter} onChange={(e) => setFilter(e.target.value)} className={`${inputClasses} w-full md:w-auto appearance-none`}>
                    <option className="bg-surface">All</option>
                    <option className="bg-surface">Available</option>
                    <option className="bg-surface">Due Fees</option>
                    <option className="bg-surface">Expiring Membership</option>
                    <option className="bg-surface">Removed Students</option>
                </select>
            </div>
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead className="border-b-2 border-border-color hidden md:table-header-group">
                        <tr>
                            <th className="p-4 font-bold text-white">ID</th>
                            <th className="p-4 font-bold text-white">Name</th>
                            <th className="p-4 font-bold text-white">Contact</th>
                            <th className="p-4 font-bold text-white">Expiry Date</th>
                            <th className="p-4 font-bold text-white">Fee Status</th>
                            <th className="p-4 font-bold text-white">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredStudents.map((student) => {
                            const dueFees = student.totalFees - student.paidFees;
                            return (
                                <tr key={student.id} className="block md:table-row text-white border-b border-border-color mb-4 md:mb-0 hover:bg-primary/10">
                                    <td className="p-2 md:p-4 block md:table-cell text-right md:text-left border-b md:border-none border-border-color"><span className="font-bold md:hidden float-left">ID: </span>{student.id}</td>
                                    <td className="p-2 md:p-4 block md:table-cell text-right md:text-left border-b md:border-none border-border-color"><span className="font-bold md:hidden float-left">Name: </span>{student.firstName} {student.lastName}</td>
                                    <td className="p-2 md:p-4 block md:table-cell text-right md:text-left border-b md:border-none border-border-color"><span className="font-bold md:hidden float-left">Contact: </span>{student.contactNumber}</td>
                                    <td className="p-2 md:p-4 block md:table-cell text-right md:text-left border-b md:border-none border-border-color"><span className="font-bold md:hidden float-left">Expiry Date: </span>{new Date(student.endDate).toLocaleDateString('en-GB')}</td>
                                    <td className="p-2 md:p-4 block md:table-cell text-right md:text-left border-b md:border-none border-border-color"><span className="font-bold md:hidden float-left">Fee Status: </span>
                                        {dueFees > 0 ? (
                                            <span className="font-semibold text-red-500">Due: ₹{dueFees}</span>
                                        ) : (
                                            <span className="font-semibold text-green-500">Paid</span>
                                        )}
                                    </td>
                                    <td className="p-2 md:p-4 block md:table-cell text-right md:text-left">
                                      <div className="flex justify-end md:justify-start">
                                        <button onClick={() => setStudentToEdit(student)} className={`${buttonClasses} flex items-center gap-2 w-full sm:w-auto justify-center`}>
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                            Update
                                        </button>
                                      </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {filteredStudents.length === 0 && <p className="text-center py-8 text-slate-400">No students found matching your criteria.</p>}
            </div>
        </div>

        {studentToEdit && (
            <UpdateModal
                student={studentToEdit}
                onUpdate={onUpdateStudent}
                onClose={() => setStudentToEdit(null)}
                receipts={receipts}
                triggerNotification={triggerNotification}
            />
        )}
        </>
    );
};