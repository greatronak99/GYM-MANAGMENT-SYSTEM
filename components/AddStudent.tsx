import React, { useState, useEffect } from 'react';
import { type Student, View, Receipt, ReceiptItem } from '../types';
import { MEMBERSHIP_PLANS } from '../constants';

type StudentFormData = Omit<Student, 'id' | 'endDate' | 'status'>;

interface AddStudentProps {
  onAddStudent: (student: StudentFormData, discount: number, startingDate: string) => void;
  setView: (view: View) => void;
  triggerNotification: (message: string) => void;
  studentToEdit: Student | null;
  onUpdateStudent: (student: Student, startingDate: string) => void;
  receipts: Receipt[];
  clearStudentToEdit: () => void;
}

const initialFormData = {
    firstName: '',
    lastName: '',
    fatherName: '',
    motherName: '',
    contactNumber: '',
    address: '',
    membershipPlan: '1 Month' as keyof typeof MEMBERSHIP_PLANS,
    totalFees: MEMBERSHIP_PLANS['1 Month'].price,
    discount: 0,
    paidFees: 0,
    paymentMethod: 'Cash' as 'Cash' | 'Online',
    joinDate: new Date().toISOString().split('T')[0],
};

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

export const AddStudent: React.FC<AddStudentProps> = ({ 
    onAddStudent, 
    setView, 
    triggerNotification,
    studentToEdit,
    onUpdateStudent,
    receipts,
    clearStudentToEdit
}) => {
  const [formData, setFormData] = useState(initialFormData);
  const [startingDate, setStartingDate] = useState(new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const isEditMode = !!studentToEdit;

  useEffect(() => {
    if (isEditMode && studentToEdit) {
        const studentReceipts = receipts.filter(r => r.studentId === studentToEdit.id);
        let latestItem: ReceiptItem | null = null;
        let latestStartDate: Date | null = null;

        for (const receipt of studentReceipts) {
            for (const item of receipt.items) {
                if (item.startDate) {
                    const itemStartDate = new Date(item.startDate);
                    if (!latestStartDate || itemStartDate > latestStartDate) {
                        latestStartDate = itemStartDate;
                        latestItem = item;
                    }
                }
            }
        }
        
        const discount = latestItem ? latestItem.discount : 0;
        const planPrice = MEMBERSHIP_PLANS[studentToEdit.membershipPlan].price;

        setFormData({
            firstName: studentToEdit.firstName,
            lastName: studentToEdit.lastName,
            fatherName: studentToEdit.fatherName || '',
            motherName: studentToEdit.motherName || '',
            contactNumber: studentToEdit.contactNumber,
            address: studentToEdit.address,
            membershipPlan: studentToEdit.membershipPlan,
            totalFees: planPrice,
            discount: discount,
            paidFees: studentToEdit.paidFees,
            paymentMethod: studentToEdit.paymentMethod,
            joinDate: studentToEdit.joinDate,
        });
        setStartingDate(latestItem?.startDate || studentToEdit.joinDate);
        setEndDate(studentToEdit.endDate);
    } else {
        const today = new Date().toISOString().split('T')[0];
        setFormData(initialFormData);
        setStartingDate(today);
    }
    
    return () => {
        if (isEditMode) {
            clearStudentToEdit();
        }
    };
  }, [studentToEdit, receipts, isEditMode, clearStudentToEdit]);

  useEffect(() => {
    const planPrice = MEMBERSHIP_PLANS[formData.membershipPlan].price;
    if (!isEditMode) {
      setFormData(prev => ({ ...prev, totalFees: planPrice, discount: 0, paidFees: 0 }));
    } else {
      setFormData(prev => ({...prev, totalFees: planPrice}));
    }
  }, [formData.membershipPlan, isEditMode]);
  
  useEffect(() => {
    const plan = MEMBERSHIP_PLANS[formData.membershipPlan];
    if (startingDate && plan) {
        const sDate = new Date(startingDate);
        const newEndDate = new Date(sDate);
        newEndDate.setMonth(sDate.getMonth() + plan.durationMonths);
        setEndDate(newEndDate.toISOString().split('T')[0]);
    }
  }, [startingDate, formData.membershipPlan]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    if (name === 'contactNumber') {
        const numericValue = value.replace(/[^0-9]/g, '');
        if (numericValue.length > 10) return; // Prevent more than 10 digits
        setFormData(prev => ({ ...prev, contactNumber: numericValue }));
        return; // Early return
    }

    if (name === 'discount' || name === 'paidFees') {
        if (value && !/^\d*\.?\d*$/.test(value)) {
            triggerNotification('Please enter numbers only.');
            return;
        }
    }

    const isNumberField = ['totalFees', 'discount', 'paidFees'].includes(name);
    setFormData(prev => ({
      ...prev,
      [name]: isNumberField ? (value === '' ? 0 : parseFloat(value)) : value,
    }));
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    if (name === 'contactNumber' && value && value.length !== 10) {
        triggerNotification('Contact number must be exactly 10 digits.');
    }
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
    
    const payableAmount = formData.totalFees - formData.discount;
    if (formData.paidFees > payableAmount) {
        triggerNotification('Paid fees cannot be greater than the payable amount.');
        return;
    }
    
    if (isEditMode && studentToEdit) {
        const finalTotalFees = formData.totalFees - formData.discount;
        const { discount, totalFees, ...studentData } = formData;
        
        const updatedStudent: Student = {
            ...studentToEdit,
            ...studentData,
            totalFees: finalTotalFees,
            endDate: endDate,
        };
        onUpdateStudent(updatedStudent, startingDate);

    } else {
        const { discount, totalFees, ...studentData } = formData;
        const finalTotalFees = totalFees - discount;
        const studentInfo = { ...studentData, totalFees: finalTotalFees };
        onAddStudent(studentInfo, discount, startingDate);
        alert('Student added successfully!');
        setView(View.ViewStudent);
    }
  };
  
  const payableAmount = formData.totalFees - formData.discount;
  const inputClasses = "w-full h-[50px] px-5 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
  const labelClasses = "block text-sm font-bold text-slate-300 mb-2 ml-4";
  const buttonClasses = "bg-primary text-black font-bold py-3 px-6 rounded-full hover:brightness-110 active:shadow-glow transition-all";
  const secondaryButtonClasses = "bg-border-color text-white font-bold py-3 px-6 rounded-full hover:brightness-125 active:shadow-glow active:shadow-slate-400/50 transition-all";

  return (
    <div className="bg-surface p-8 rounded-xl shadow-lg border border-border-color max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold text-primary mb-6 text-center">{isEditMode ? 'Update Student Details' : 'Add New Student'}</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
          <div>
            <label htmlFor="firstName" className={labelClasses}>First Name</label>
            <input id="firstName" type="text" name="firstName" placeholder="First Name" value={formData.firstName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} required />
          </div>
          <div>
            <label htmlFor="lastName" className={labelClasses}>Last Name</label>
            <input id="lastName" type="text" name="lastName" placeholder="Last Name" value={formData.lastName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} required />
          </div>
          <div>
            <label htmlFor="fatherName" className={labelClasses}>Father Name (Optional)</label>
            <input id="fatherName" type="text" name="fatherName" placeholder="Father Name" value={formData.fatherName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} />
          </div>
          <div>
            <label htmlFor="motherName" className={labelClasses}>Mother Name (Optional)</label>
            <input id="motherName" type="text" name="motherName" placeholder="Mother Name" value={formData.motherName} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} />
          </div>
          <div>
            <label htmlFor="contactNumber" className={labelClasses}>Contact Number</label>
            <div className={`${inputClasses} flex items-center gap-2 px-3`}>
                <span className="text-slate-400 font-semibold pl-2">+91</span>
                <input 
                    id="contactNumber" 
                    type="tel" 
                    name="contactNumber" 
                    placeholder="XXXXXXXXXX" 
                    value={formData.contactNumber} 
                    onChange={handleChange} 
                    onBlur={handleBlur} 
                    className="bg-transparent w-full outline-none text-white/90" 
                    required 
                    maxLength={10} 
                    pattern="\d{10}"
                />
            </div>
          </div>
          <div>
            <label htmlFor="address" className={labelClasses}>Address</label>
            <input id="address" type="text" name="address" placeholder="Address" value={formData.address} onChange={handleChange} onBlur={handleCapitalizeOnBlur} className={inputClasses} required />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-border-color pt-6">
            <div>
                <label htmlFor="membershipPlan" className={labelClasses}>Membership Plan</label>
                <select id="membershipPlan" name="membershipPlan" value={formData.membershipPlan} onChange={handleChange} className={`${inputClasses} appearance-none`}>
                    {Object.keys(MEMBERSHIP_PLANS).map(plan => <option className="bg-surface" key={plan} value={plan}>{plan}</option>)}
                </select>
            </div>
            <div className="p-3 border-2 border-border-color rounded-full flex flex-col justify-center items-center h-[50px]">
                <span className="text-sm font-bold text-slate-300">Total Fees:</span>
                <span className="text-lg text-white font-semibold">₹{formData.totalFees}</span>
            </div>
            <div>
                 <label htmlFor="discount" className={labelClasses}>Discount (₹)</label>
                 <input id="discount" type="text" name="discount" placeholder="Discount (₹)" value={formData.discount === 0 ? '' : formData.discount} onChange={handleChange} className={inputClasses} />
            </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-3 border-2 border-primary rounded-full text-primary font-semibold flex flex-col justify-center items-center h-[50px]">
                 <span className="text-sm font-bold text-slate-300">Payable Amount:</span>
                 <span className="text-lg font-bold">₹{payableAmount > 0 ? payableAmount : 0}</span>
            </div>
            <div>
                <label htmlFor="paidFees" className={labelClasses}>Paid Fees (₹)</label>
                <input id="paidFees" type="text" name="paidFees" placeholder="Paid Fees (₹)" value={isEditMode ? formData.paidFees : (formData.paidFees === 0 ? '' : formData.paidFees) } onChange={handleChange} className={inputClasses} required />
            </div>
            <div>
                <label htmlFor="paymentMethod" className={labelClasses}>Payment Method</label>
                <select id="paymentMethod" name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className={`${inputClasses} appearance-none`}>
                    <option className="bg-surface">Cash</option>
                    <option className="bg-surface">Online</option>
                </select>
            </div>
        </div>
        <div className="flex flex-col md:flex-row justify-between items-center md:items-end border-t border-border-color pt-6 gap-6 md:gap-4">
            <div className="flex flex-col sm:flex-row gap-6 sm:gap-4 w-full md:w-auto">
                <div>
                    <label htmlFor="joinDate" className={labelClasses}>Admission Date</label>
                     <div className={`${inputClasses} flex items-center justify-between`}>
                        <input 
                            id="joinDate" 
                            type="date" 
                            name="joinDate" 
                            value={formData.joinDate} 
                            onChange={handleChange} 
                            className="bg-transparent w-full outline-none text-white/90" 
                            style={{ colorScheme: 'dark' }} 
                        />
                        <CalendarIcon />
                    </div>
                </div>
                <div>
                    <label htmlFor="startingDate" className={labelClasses}>Starting Date</label>
                    <div className={`${inputClasses} flex items-center justify-between`}>
                        <input
                            id="startingDate"
                            type="date"
                            name="startingDate"
                            value={startingDate}
                            onChange={(e) => setStartingDate(e.target.value)}
                            className="bg-transparent w-full outline-none text-white/90"
                            style={{ colorScheme: 'dark' }}
                        />
                        <CalendarIcon />
                    </div>
                </div>
                <div>
                    <label className={labelClasses}>End Date</label>
                    <div className={`${inputClasses} flex justify-between items-center`}>
                        <span className="text-white/90">{endDate ? new Date(endDate).toLocaleDateString('en-GB') : '...'}</span>
                        <CalendarIcon />
                    </div>
                </div>
            </div>
            <div className="flex gap-4 w-full md:w-auto justify-end">
                {isEditMode && (
                    <button type="button" onClick={() => setView(View.UpdateStudent)} className={secondaryButtonClasses}>
                        Cancel
                    </button>
                )}
                <button type="submit" className={buttonClasses}>
                    {isEditMode ? 'Update Student' : 'Add Student'}
                </button>
            </div>
        </div>
      </form>
    </div>
  );
};