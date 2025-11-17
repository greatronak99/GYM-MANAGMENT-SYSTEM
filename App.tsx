

import React, { useState, useCallback, useMemo, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { AddStudent } from './components/AddStudent';
import { ViewStudent } from './components/ViewStudent';
import { UpdateStudent } from './components/UpdateStudent';
import { RemovedStudent } from './components/DeleteStudent';
import { DueFees } from './components/DueFees';
import { ExpiringMembership, RenewalFormModal } from './components/ExpiringMembership';
import { PayFees, PaymentModal } from './components/PayFees';
import { Receipts } from './components/Receipts';
import { Settings } from './components/Settings';
import type { Student, MonthlyData, MonthlyStats, Receipt, NotificationItem, ReceiptItem, AdminProfile, CompanyProfile } from './types';
import { View } from './types';
import { MEMBERSHIP_PLANS } from './constants';
import { TopBar } from './components/TopBar';
import { Notification } from './components/Notification';
import { Login } from './components/Login';

declare global {
  interface Window {
    particlesJS: any;
  }
}

const App: React.FC = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(window.innerWidth >= 1024);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [activeView, setActiveView] = useState<View>(View.Dashboard);
  const [students, setStudents] = useState<Student[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyData>({});
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [receiptCounter, setReceiptCounter] = useState(1);
  const [notification, setNotification] = useState({ message: '', show: false, type: 'error' as 'success' | 'error' });
  const [studentToEdit, setStudentToEdit] = useState<Student | null>(null);
  const [studentToView, setStudentToView] = useState<Student | null>(null);
  const [adminProfile, setAdminProfile] = useState<AdminProfile>({
    firstName: 'Ronak',
    lastName: 'Soni',
    role: 'Administrator',
    avatar: 'https://placehold.co/96x96/0ef/000?text=RS'
  });
  const [companyProfile, setCompanyProfile] = useState<CompanyProfile>({
    logo: 'https://placehold.co/96x96/0ef/fff?text=LOGO',
    name: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    termsAndConditions: '',
    authorizedSignature: ''
  });

  const [studentForAction, setStudentForAction] = useState<Student | null>(null);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [isRenewalModalOpen, setIsRenewalModalOpen] = useState(false);

  const playPaymentSound = useCallback(() => {
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const now = audioContext.currentTime;
      const volume = 0.4;

      // First tone (higher)
      const osc1 = audioContext.createOscillator();
      const gain1 = audioContext.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(987.77, now); // B5
      gain1.gain.setValueAtTime(volume, now);
      gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
      osc1.connect(gain1);
      gain1.connect(audioContext.destination);
      osc1.start(now);
      osc1.stop(now + 0.4);

      // Second tone (even higher)
      const osc2 = audioContext.createOscillator();
      const gain2 = audioContext.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1318.51, now + 0.1); // E6
      gain2.gain.setValueAtTime(volume, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
      osc2.connect(gain2);
      gain2.connect(audioContext.destination);
      osc2.start(now + 0.1);
      osc2.stop(now + 0.5);
    } catch (e) {
      console.error("Could not play payment sound", e);
    }
  }, []);

  const triggerNotification = useCallback((message: string, type: 'success' | 'error' = 'error') => {
    setNotification({ message, show: true, type });
  }, []);

  const closeNotification = () => {
    setNotification(prev => ({ ...prev, show: false }));
  };

  const clearStudentToEdit = useCallback(() => {
    setStudentToEdit(null);
  }, []);

  const clearStudentToView = useCallback(() => {
    setStudentToView(null);
  }, []);


  // Load data from localStorage on initial mount
  useEffect(() => {
    try {
      const savedStudents = localStorage.getItem('gymStudents');
      if (savedStudents) setStudents(JSON.parse(savedStudents));

      const savedMonthlyData = localStorage.getItem('gymMonthlyData');
      if (savedMonthlyData) setMonthlyData(JSON.parse(savedMonthlyData));

      const savedReceipts = localStorage.getItem('gymReceipts');
      if (savedReceipts) setReceipts(JSON.parse(savedReceipts));

      const savedCounter = localStorage.getItem('gymReceiptCounter');
      if (savedCounter) setReceiptCounter(JSON.parse(savedCounter));
      
      const savedCompanyProfile = localStorage.getItem('gymCompanyProfile');
      if (savedCompanyProfile) setCompanyProfile(JSON.parse(savedCompanyProfile));


    } catch (error) {
      console.error("Failed to parse data from localStorage", error);
    }
  }, []);

  // Save data to localStorage
  useEffect(() => {
    localStorage.setItem('gymStudents', JSON.stringify(students));
    localStorage.setItem('gymReceipts', JSON.stringify(receipts));
    localStorage.setItem('gymReceiptCounter', JSON.stringify(receiptCounter));
    localStorage.setItem('gymCompanyProfile', JSON.stringify(companyProfile));
    localStorage.setItem('gymMonthlyData', JSON.stringify(monthlyData));
  }, [students, receipts, receiptCounter, companyProfile, monthlyData]);

  const updateMonthlyDataForDate = useCallback((actionDate: Date, currentStudents: Student[], currentReceipts: Receipt[]) => {
    const today = new Date();
    const startYear = actionDate.getFullYear();
    const startMonth = actionDate.getMonth();
    const endYear = today.getFullYear();
    const endMonth = today.getMonth();

    const newMonthlyDataBatch: MonthlyData = {};

    for (let y = startYear; y <= endYear; y++) {
        const mStart = (y === startYear) ? startMonth : 0;
        const mEnd = (y === endYear) ? endMonth : 11;

        for (let m = mStart; m <= mEnd; m++) {
            const monthKey = `${y}-${String(m + 1).padStart(2, '0')}`;
            const endOfMonth = new Date(y, m + 1, 0);
            endOfMonth.setHours(23, 59, 59, 999);

            const activeStudentsAtMonthEnd = currentStudents.filter(s => {
                const joinDate = new Date(s.joinDate);
                if (joinDate > endOfMonth) return false;
                if (s.removedDate) {
                    const removedDate = new Date(s.removedDate);
                    if (removedDate <= endOfMonth) return false;
                }
                return true;
            });

            const newStudentsInMonth = currentStudents.filter(s => {
                const joinDate = new Date(s.joinDate);
                return joinDate.getFullYear() === y && joinDate.getMonth() === m;
            }).length;

            const removedStudentsInMonth = currentStudents.filter(s => {
                if (!s.removedDate) return false;
                const removedDate = new Date(s.removedDate);
                return removedDate.getFullYear() === y && removedDate.getMonth() === m;
            }).length;

            const dueFeesInMonth = activeStudentsAtMonthEnd.filter(student => {
                const studentReceipts = currentReceipts.filter(r => r.studentId === student.id);
                if (studentReceipts.length === 0) return false;
                let totalPayableUpToDate = 0;
                let totalPaidUpToDate = 0;
                for (const receipt of studentReceipts) {
                    for (const item of receipt.items) {
                        const issueDate = new Date(item.issueDate);
                        if (issueDate <= endOfMonth) {
                            totalPayableUpToDate += (item.planAmount || 0) - (item.discount || 0);
                            totalPaidUpToDate += (item.amountPaid || 0);
                        }
                    }
                }
                return totalPaidUpToDate < totalPayableUpToDate;
            }).length;

            const expiringInMonth = activeStudentsAtMonthEnd.filter(student => {
                // If a student was eventually removed, they should not be counted as "expiring" in past months.
                // This matches the user's request for removal to clear this historical status.
                if (student.status === 'removed') {
                    return false;
                }

                let latestTermEndDate: Date | null = null;
                const studentReceipts = currentReceipts.filter(r => r.studentId === student.id);

                for (const receipt of studentReceipts) {
                    for (const item of receipt.items) {
                        if (item.startDate && new Date(item.startDate) <= endOfMonth) {
                            if (item.endDate) {
                                const endDate = new Date(item.endDate);
                                if (!latestTermEndDate || endDate > latestTermEndDate) {
                                    latestTermEndDate = endDate;
                                }
                            }
                        }
                    }
                }

                // If a membership has expired and hasn't been renewed, it counts as expiring.
                if (latestTermEndDate) {
                    return latestTermEndDate < endOfMonth;
                }
                return false;
            }).length;

            const newMonthStats: MonthlyStats = {
                totalStudents: activeStudentsAtMonthEnd.length,
                newStudents: newStudentsInMonth,
                removedStudents: removedStudentsInMonth,
                dueFeesCount: dueFeesInMonth,
                expiringMemberships: expiringInMonth,
            };

            newMonthlyDataBatch[monthKey] = newMonthStats;
        }
    }
    
    setMonthlyData(prevData => ({ ...prevData, ...newMonthlyDataBatch }));
  }, []);


  // End-of-month auto-save remains as a final consolidation step
  useEffect(() => {
    const today = new Date();
    const currentMonthKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
    const lastSaveKey = localStorage.getItem('gymLastSaveMonth');

    if (currentMonthKey !== lastSaveKey) {
      const prevMonthDate = new Date(today.getFullYear(), today.getMonth(), 0);
      updateMonthlyDataForDate(prevMonthDate, students, receipts);
      localStorage.setItem('gymLastSaveMonth', currentMonthKey);
    }
  }, [students, receipts, updateMonthlyDataForDate]);

  const handleResize = useCallback(() => {
    const mobile = window.innerWidth < 1024;
    setIsMobile(mobile);
    if (mobile) {
      setIsSidebarOpen(false);
    } else {
      setIsSidebarOpen(true);
    }
  }, []);

  useEffect(() => {
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [handleResize]);
  
  useEffect(() => {
    if (isAuthenticated && window.particlesJS) {
      setTimeout(() => {
        const dashboardParticlesDiv = document.getElementById('particles-js-dashboard');
        if (dashboardParticlesDiv && dashboardParticlesDiv.childElementCount === 0) {
            window.particlesJS('particles-js-dashboard', {
              "particles": {
                  "number": {"value": 100, "density": {"enable": true,"value_area": 800}},
                  "color": {"value": "#00d4ff"},
                  "shape": {"type": "circle"},
                  "opacity": {"value": 0.8,"random": true,"anim": {"enable": true,"speed": 1,"opacity_min": 0.4,"sync": false}},
                  "size": {"value": 4,"random": true,"anim": {"enable": true,"speed": 2,"size_min": 1,"sync": false}},
                  "line_linked": {"enable": true,"distance": 150,"color": "#00d4ff","opacity": 0.6,"width": 1.5},
                  "move": {"enable": true,"speed": 2,"direction": "none","random": true,"straight": false,"out_mode": "out","bounce": false,"attract": {"enable": true,"rotateX": 600,"rotateY": 1200}}
              },
              "interactivity": {
                  "detect_on": "canvas",
                  "events": {"onhover": {"enable": true,"mode": "repulse"},"onclick": {"enable": true,"mode": "push"},"resize": true},
                  "modes": {"grab": {"distance":400,"line_linked":{"opacity":1}}, "bubble": {"distance":400,"size":40,"duration":2,"opacity":8,"speed":3}, "repulse": {"distance":100,"duration":0.4}, "push":{"particles_nb":4},"remove":{"particles_nb":2}}
              },
              "retina_detect": true
            });
        }
      }, 100);
    }
  }, [isAuthenticated]);

  const addStudent = useCallback((studentData: Omit<Student, 'id' | 'endDate' | 'status'>, discount: number, startingDate: string) => {
    const plan = MEMBERSHIP_PLANS[studentData.membershipPlan];
    const sDate = new Date(startingDate);
    const endDate = new Date(sDate);
    endDate.setMonth(endDate.getMonth() + plan.durationMonths);
    const newStudentId = students.length > 0 ? Math.max(...students.map(s => s.id)) + 1 : 1;

    const newStudent: Student = {
      ...studentData,
      id: newStudentId,
      endDate: endDate.toISOString().split('T')[0],
      status: 'active',
    };
    
    const newStudentsArray = [newStudent, ...students];
    setStudents(newStudentsArray);

    let newReceiptsArray = receipts;
    if (studentData.paidFees > 0 || plan.price > 0) {
        const newItem: ReceiptItem = {
            issueDate: startingDate, // Use start date for receipt date
            description: `New Membership (${newStudent.membershipPlan})`,
            membershipPlan: newStudent.membershipPlan,
            planAmount: plan.price,
            discount: discount,
            amountPaid: newStudent.paidFees,
            paymentMethod: newStudent.paymentMethod,
            startDate: startingDate,
            endDate: newStudent.endDate,
        };

        const newReceipt: Receipt = {
            id: newStudent.id,
            receiptNo: `BZFC-${new Date().getFullYear()}-${String(receiptCounter).padStart(4, '0')}`,
            studentId: newStudent.id,
            studentName: `${newStudent.firstName} ${newStudent.lastName}`,
            contactNumber: newStudent.contactNumber,
            admissionDate: newStudent.joinDate,
            items: [newItem]
        };
        newReceiptsArray = [newReceipt, ...receipts];
        setReceipts(newReceiptsArray);
        setReceiptCounter(prev => prev + 1);
        playPaymentSound();
    }
    updateMonthlyDataForDate(new Date(newStudent.joinDate), newStudentsArray, newReceiptsArray);
  }, [students, receipts, receiptCounter, updateMonthlyDataForDate, playPaymentSound]);

  const handleUpdateStudent = useCallback((updatedStudent: Student, startingDate: string) => {
    const originalStudent = students.find(s => s.id === updatedStudent.id);
    if (!originalStudent) return;

    const newStudentsArray = students.map(s => (s.id === updatedStudent.id ? updatedStudent : s));
    setStudents(newStudentsArray);

    let newReceiptsArray = [...receipts];
    const receiptIndex = newReceiptsArray.findIndex(r => r.studentId === updatedStudent.id);

    if (receiptIndex > -1) {
        const originalReceipt = newReceiptsArray[receiptIndex];

        // 1. Find the start date of the latest term to identify the current term's items
        let latestTermStartDateNum = 0;
        let latestTermItem: ReceiptItem | undefined;
        originalReceipt.items.forEach(item => {
            if (item.startDate) {
                const itemStartDateNum = new Date(item.startDate).getTime();
                if (itemStartDateNum >= latestTermStartDateNum) {
                    latestTermStartDateNum = itemStartDateNum;
                    latestTermItem = item;
                }
            }
        });

        if (!latestTermItem) {
            triggerNotification("Error: Could not find membership term to update.", "error");
            return;
        }

        // 2. Separate items from before the current term
        const beforeTermItems = originalReceipt.items.filter(item => {
            return new Date(item.issueDate).getTime() < latestTermStartDateNum;
        });
        
        // 3. Calculate total amount paid *before* this term started
        const paidBeforeTerm = beforeTermItems.reduce((sum, item) => sum + item.amountPaid, 0);

        // 4. Calculate what the new consolidated paid amount for THIS term should be
        const amountPaidForThisTerm = updatedStudent.paidFees - paidBeforeTerm;

        // 5. Calculate the new discount for this term's receipt item
        const plan = MEMBERSHIP_PLANS[updatedStudent.membershipPlan];
        const originalTermPayable = latestTermItem.planAmount - latestTermItem.discount;
        const newTermPayable = updatedStudent.totalFees - originalStudent.totalFees + originalTermPayable;
        const newTermDiscount = plan.price - newTermPayable;
        
        // 6. Create the updated, consolidated main item for the current term
        const updatedMainTermItem: ReceiptItem = {
            ...latestTermItem,
            issueDate: startingDate,
            membershipPlan: updatedStudent.membershipPlan,
            planAmount: plan.price,
            discount: newTermDiscount,
            amountPaid: amountPaidForThisTerm, // The crucial change
            paymentMethod: updatedStudent.paymentMethod,
            startDate: startingDate,
            endDate: updatedStudent.endDate,
        };

        // 7. Construct the new items array, consolidating all current term payments into one line
        const newItems = [...beforeTermItems, updatedMainTermItem];
        
        // 8. Update the receipt
        const updatedReceipt: Receipt = {
            ...originalReceipt,
            studentName: `${updatedStudent.firstName} ${updatedStudent.lastName}`,
            contactNumber: updatedStudent.contactNumber,
            admissionDate: updatedStudent.joinDate,
            items: newItems,
        };

        newReceiptsArray[receiptIndex] = updatedReceipt;
    }
    
    setReceipts(newReceiptsArray);

    if (originalStudent) {
        updateMonthlyDataForDate(new Date(originalStudent.joinDate), newStudentsArray, newReceiptsArray);
    }
    updateMonthlyDataForDate(new Date(updatedStudent.joinDate), newStudentsArray, newReceiptsArray);

    setStudentToEdit(null);
    triggerNotification(`✅ ${updatedStudent.firstName}'s details updated successfully!`, 'success');
  }, [students, receipts, triggerNotification, updateMonthlyDataForDate]);

  const removeStudent = useCallback((studentId: number) => {
    const removalDate = new Date();
    const studentToRemove = students.find(s => s.id === studentId);
    if (!studentToRemove) return;

    const newStudentsArray = students.map(s =>
        s.id === studentId
            ? { ...s, status: 'removed' as 'removed', removedDate: removalDate.toISOString().split('T')[0] }
            : s
    );
    setStudents(newStudentsArray);

    // Start recalculation from the student's expiry date to ensure past months are updated.
    const expiryDate = new Date(studentToRemove.endDate);
    updateMonthlyDataForDate(expiryDate, newStudentsArray, receipts);
  }, [students, receipts, updateMonthlyDataForDate]);
  
  const payFee = useCallback((studentId: number, amount: number, method: 'Cash' | 'Online') => {
    let studentToPay: Student | undefined;
    const newStudentsArray = students.map(s => {
        if(s.id === studentId) {
            studentToPay = {...s, paidFees: s.paidFees + amount};
            return studentToPay;
        }
        return s;
    });
    setStudents(newStudentsArray);

    let newReceiptsArray = receipts;
    if (studentToPay) {
        const student = studentToPay;

        let latestTermIssueDate = new Date().toISOString().split('T')[0];
        const studentReceipt = receipts.find(r => r.studentId === student.id);
        if (studentReceipt) {
            const membershipItems = studentReceipt.items.filter(item => item.startDate);
            if (membershipItems.length > 0) {
                membershipItems.sort((a, b) => new Date(b.startDate!).getTime() - new Date(a.startDate!).getTime());
                latestTermIssueDate = membershipItems[0].issueDate;
            }
        }

        const newItem: ReceiptItem = {
            issueDate: latestTermIssueDate,
            description: `Due Fee Payment (${student.membershipPlan})`,
            membershipPlan: student.membershipPlan,
            planAmount: 0, 
            discount: 0,
            amountPaid: amount,
            paymentMethod: method,
        };

        const existingReceipt = receipts.find(r => r.studentId === student.id);
        if (existingReceipt) {
            newReceiptsArray = receipts.map(r => 
                r.studentId === student.id 
                    ? { ...r, items: [...r.items, newItem] } 
                    : r
            );
        } else {
            const newReceipt: Receipt = {
                id: student.id,
                receiptNo: `BZFC-${new Date().getFullYear()}-${String(receiptCounter).padStart(4, '0')}`,
                studentId: student.id,
                studentName: `${student.firstName} ${student.lastName}`,
                contactNumber: student.contactNumber,
                admissionDate: student.joinDate,
                items: [newItem],
            };
            setReceiptCounter(prev => prev + 1);
            newReceiptsArray = [newReceipt, ...receipts];
        }
        setReceipts(newReceiptsArray);
        updateMonthlyDataForDate(new Date(latestTermIssueDate), newStudentsArray, newReceiptsArray);
        playPaymentSound();
    }
  }, [students, receipts, receiptCounter, updateMonthlyDataForDate, playPaymentSound]);

  const renewMembership = useCallback((
    studentToRenewId: number,
    updatedPersonalData: Partial<Student>,
    renewalDetails: {
      newPlan: keyof typeof MEMBERSHIP_PLANS;
      discount: number;
      paidAmount: number;
      paymentMethod: 'Cash' | 'Online';
      newJoinDate: string;
    }
  ) => {
     let updatedStudent: Student | null = null;
     let newEndDateIso = '';
    const newStudentsArray = students.map(s => {
      if (s.id === studentToRenewId) {
        const planDetails = MEMBERSHIP_PLANS[renewalDetails.newPlan];
        
        const newStartDate = new Date(renewalDetails.newJoinDate);
        const newEndDate = new Date(newStartDate);
        newEndDate.setMonth(newStartDate.getMonth() + planDetails.durationMonths);
        newEndDateIso = newEndDate.toISOString().split('T')[0];

        updatedStudent = {
          ...s,
          ...updatedPersonalData,
          membershipPlan: renewalDetails.newPlan,
          endDate: newEndDateIso,
          joinDate: s.joinDate, // Admission date does not change
          totalFees: s.totalFees + planDetails.price - renewalDetails.discount,
          paidFees: s.paidFees + renewalDetails.paidAmount,
          status: 'active',
          removedDate: undefined,
        };
        return updatedStudent;
      }
      return s;
    });
    setStudents(newStudentsArray);

    let newReceiptsArray = receipts;
    if (updatedStudent && renewalDetails.paidAmount > 0) {
        const student = updatedStudent;
        const planDetails = MEMBERSHIP_PLANS[renewalDetails.newPlan];
        
        const newRenewalItem: ReceiptItem = {
            issueDate: renewalDetails.newJoinDate, // Use start date for receipt date
            description: `Membership Renewal (${renewalDetails.newPlan})`,
            membershipPlan: renewalDetails.newPlan,
            planAmount: planDetails.price,
            discount: renewalDetails.discount,
            amountPaid: renewalDetails.paidAmount,
            paymentMethod: renewalDetails.paymentMethod,
            startDate: renewalDetails.newJoinDate,
            endDate: newEndDateIso,
        };
        
        const latestReceipt = receipts.find(r => r.studentId === student.id);
        if (latestReceipt) {
            newReceiptsArray = receipts.map(r => 
                r.studentId === student.id
                    ? { ...r, items: [...r.items, newRenewalItem] }
                    : r
            );
        } else {
             const newRenewalReceipt: Receipt = {
                id: student.id,
                receiptNo: `BZFC-${new Date().getFullYear()}-${String(receiptCounter).padStart(4, '0')}`,
                studentId: student.id,
                studentName: `${student.firstName} ${student.lastName}`,
                contactNumber: student.contactNumber,
                admissionDate: student.joinDate,
                items: [newRenewalItem],
            };
            newReceiptsArray = [newRenewalReceipt, ...receipts];
            setReceiptCounter(prev => prev + 1);
        }
        
        setReceipts(newReceiptsArray);
        playPaymentSound();
    }
    const renewalDate = new Date(renewalDetails.newJoinDate);
    const originalJoinDate = new Date(students.find(s => s.id === studentToRenewId)?.joinDate || renewalDate);

    if (originalJoinDate.getFullYear() !== renewalDate.getFullYear() || originalJoinDate.getMonth() !== renewalDate.getMonth()){
        updateMonthlyDataForDate(originalJoinDate, newStudentsArray, newReceiptsArray);
    }
    updateMonthlyDataForDate(renewalDate, newStudentsArray, newReceiptsArray);
  }, [students, receipts, receiptCounter, updateMonthlyDataForDate, playPaymentSound]);

  const notificationList = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const notifications: NotificationItem[] = [];
    const notifiedStudentIds = new Set<number>();
    const activeStudents = students.filter(s => s.status === 'active');

    activeStudents.forEach(s => {
        const endDate = new Date(s.endDate);
        endDate.setHours(0, 0, 0, 0);
        const timeDiff = endDate.getTime() - today.getTime();
        const daysLeft = Math.floor(timeDiff / (1000 * 60 * 60 * 24));
        if (daysLeft <= 0) {
            notifications.push({ student: s, message: 'Membership Expired' });
            notifiedStudentIds.add(s.id);
        }
    });

    activeStudents.forEach(s => {
        if (notifiedStudentIds.has(s.id)) return;
        const dueAmount = s.totalFees - s.paidFees;
        if (dueAmount > 0) {
            notifications.push({ student: s, message: `Due Fees ₹${dueAmount}` });
            notifiedStudentIds.add(s.id);
        }
    });

    return notifications;
  }, [students]);
  
  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
  };

  const resetActionModals = () => {
    setStudentForAction(null);
    setIsPaymentModalOpen(false);
    setIsRenewalModalOpen(false);
  };

  const handlePayRequest = useCallback((student: Student) => {
      if (student.totalFees - student.paidFees > 0) {
        setStudentForAction(student);
        setIsPaymentModalOpen(true);
      } else {
        triggerNotification("No due fees for this student.", 'error');
      }
  }, [triggerNotification]);

  const handleRenewRequest = useCallback((student: Student) => {
      if (student.totalFees - student.paidFees > 0) {
        triggerNotification("Cannot renew membership. This student has due fees.", 'error');
      } else {
        setStudentForAction(student);
        setIsRenewalModalOpen(true);
      }
  }, [triggerNotification]);

  const handleViewRequest = useCallback((student: Student) => {
      setStudentToView(student);
      setActiveView(View.ViewStudent);
  }, []);

  const renderContent = useMemo(() => {
    const activeStudents = students.filter(s => s.status === 'active');
    switch (activeView) {
      case View.Dashboard:
        return <Dashboard students={students} monthlyData={monthlyData} receipts={receipts} />;
      case View.AddStudent:
        return <AddStudent 
                    onAddStudent={addStudent} 
                    setView={setActiveView} 
                    triggerNotification={triggerNotification}
                    studentToEdit={studentToEdit}
                    onUpdateStudent={handleUpdateStudent}
                    receipts={receipts}
                    clearStudentToEdit={clearStudentToEdit}
                />;
      case View.ViewStudent:
        return <ViewStudent students={students} receipts={receipts} studentToView={studentToView} clearStudentToView={clearStudentToView} />;
      case View.UpdateStudent:
        return <UpdateStudent 
                    students={students} 
                    onUpdateStudent={handleUpdateStudent}
                    receipts={receipts}
                    triggerNotification={triggerNotification}
                />;
      case View.RemovedStudent:
        return <RemovedStudent students={students} onRemoveStudent={removeStudent} onPayFee={payFee} />;
      case View.DueFees:
        return <DueFees students={activeStudents} receipts={receipts} onPayFee={payFee} companyProfile={companyProfile} />;
      case View.ExpiringMembership:
        return <ExpiringMembership students={activeStudents} onRenewMembership={renewMembership} onPayFee={payFee} triggerNotification={triggerNotification} />;
      case View.PayFees:
        return <PayFees students={activeStudents.filter(s => s.paidFees < s.totalFees)} onPayFee={payFee} />;
      case View.Receipts:
        return <Receipts receipts={receipts} students={students} companyProfile={companyProfile} />;
      case View.Settings:
        return <Settings 
                    adminProfile={adminProfile} 
                    setAdminProfile={setAdminProfile} 
                    companyProfile={companyProfile}
                    setCompanyProfile={setCompanyProfile}
                    triggerNotification={triggerNotification}
                    notificationList={notificationList}
                    students={students}
                    receipts={receipts}
                    handlePayRequest={handlePayRequest}
                    handleRenewRequest={handleRenewRequest}
                    handleViewRequest={handleViewRequest}
                />;
      default:
        return <Dashboard students={students} monthlyData={monthlyData} receipts={receipts} />;
    }
  }, [activeView, students, addStudent, handleUpdateStudent, removeStudent, payFee, monthlyData, receipts, triggerNotification, renewMembership, studentToEdit, clearStudentToEdit, studentToView, clearStudentToView, adminProfile, companyProfile, notificationList, handlePayRequest, handleRenewRequest, handleViewRequest]);

  if (!isAuthenticated) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <>
      <div id="particles-js-dashboard" className="fixed top-0 left-0 w-full h-full -z-10"></div>
      <div className="flex text-white min-h-screen">
        <Sidebar 
          isOpen={isSidebarOpen} 
          setIsOpen={setIsSidebarOpen} 
          activeView={activeView}
          setView={setActiveView}
          isMobile={isMobile}
          adminProfile={adminProfile}
          onLogout={handleLogout}
        />
        <div className={`flex-1 flex flex-col h-screen transition-all duration-300 ease-in-out ${isMobile ? 'ml-0' : (isSidebarOpen ? 'lg:ml-[260px]' : 'lg:ml-20')}`}>
          <TopBar
              title={activeView}
              onMenuClick={() => setIsSidebarOpen(!isSidebarOpen)}
              notifications={notificationList}
              setActiveView={setActiveView}
              setStudentToView={setStudentToView}
              adminProfile={adminProfile}
              onLogout={handleLogout}
          />
          <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto bg-transparent">
              {renderContent}
          </main>
        </div>
        <Notification message={notification.message} show={notification.show} onClose={closeNotification} type={notification.type} />

        {isPaymentModalOpen && studentForAction && (
            <PaymentModal
                student={studentForAction}
                onClose={resetActionModals}
                onPay={(amount, method) => {
                    payFee(studentForAction.id, amount, method);
                    triggerNotification(`✅ Payment for ${studentForAction.firstName} successful!`, 'success');
                    resetActionModals();
                }}
            />
        )}
        {isRenewalModalOpen && studentForAction && (
            <RenewalFormModal
                student={studentForAction}
                onClose={resetActionModals}
                onRenew={(updatedPersonalData, renewalDetails) => {
                    renewMembership(studentForAction!.id, updatedPersonalData, renewalDetails);
                    resetActionModals();
                }}
                triggerNotification={triggerNotification}
            />
        )}
      </div>
    </>
  );
};

export default App;