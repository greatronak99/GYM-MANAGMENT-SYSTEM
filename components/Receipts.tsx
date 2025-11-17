import React, { useState, useMemo, useRef } from 'react';
import type { Receipt, Student, CompanyProfile, ReceiptItem } from '../types';

declare const jspdf: any;
declare const html2canvas: any;

const numberToWords = (num: number): string => {
    const a = ['', 'one ', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine ', 'ten ', 'eleven ', 'twelve ', 'thirteen ', 'fourteen ', 'fifteen ', 'sixteen ', 'seventeen ', 'eighteen ', 'nineteen '];
    const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

    const inWords = (n: number): string => {
        let str = '';
        if (n > 99) {
            str += a[Math.floor(n / 100)] + 'hundred ';
            n %= 100;
        }
        if (n > 19) {
            str += b[Math.floor(n / 10)] + ' ' + a[n % 10];
        } else {
            str += a[n];
        }
        return str;
    };
    
    if (num === 0) return 'Zero Rupees Only';
    let word = '';
    const crore = Math.floor(num / 10000000);
    num %= 10000000;
    const lakh = Math.floor(num / 100000);
    num %= 100000;
    const thousand = Math.floor(num / 1000);
    num %= 1000;
    const hundred = Math.floor(num / 100);

    if (crore > 0) word += inWords(crore) + 'crore ';
    if (lakh > 0) word += inWords(lakh) + 'lakh ';
    if (thousand > 0) word += inWords(thousand) + 'thousand ';
    if (hundred > 0) word += inWords(hundred); // hundred is handled in inWords
    if (num % 100 > 0) word += inWords(num % 100);

    return word.trim().replace(/\s+/g, ' ').split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') + ' Rupees Only';
};


const ReceiptModal: React.FC<{
  receipt: Receipt; // This will be a "monthly" receipt object
  student: Student;
  companyProfile: CompanyProfile;
  onClose: () => void;
}> = ({ receipt, student, companyProfile, onClose }) => {
    const [isDownloading, setIsDownloading] = useState(false);
    
    const totals = useMemo(() => {
        return receipt.items.reduce((acc, item) => {
            acc.totalFees += item.planAmount;
            acc.totalDiscount += item.discount;
            acc.totalPaid += item.amountPaid;
            return acc;
        }, { totalFees: 0, totalDiscount: 0, totalPaid: 0 });
    }, [receipt.items]);
    
    const totalPayable = totals.totalFees - totals.totalDiscount;
    const totalDue = Math.max(0, totalPayable - totals.totalPaid);

    const handleDownloadPdf = () => {
        const input = document.getElementById('printable-receipt');
        const modalContent = document.querySelector('.receipt-modal-content');

        if (!input || !modalContent) {
            console.error("Required elements for PDF generation not found!");
            return;
        }

        setIsDownloading(true);

        // Add a class to the parent to trigger A4 styling on the receipt element
        modalContent.classList.add('pdf-export-active');

        html2canvas(input, {
            scale: 3, // Higher scale for better quality
            useCORS: true,
            logging: false,
            width: input.offsetWidth,
            height: input.offsetHeight,
            windowWidth: input.scrollWidth,
            windowHeight: input.scrollHeight,
        }).then(canvas => {
            // Immediately remove the class after capture
            modalContent.classList.remove('pdf-export-active');
            
            const imgData = canvas.toDataURL('image/png');
            const { jsPDF } = jspdf;
            
            const pdf = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const imgProps = pdf.getImageProperties(imgData);
            const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
            
            pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
            
            const fileName = `Receipt_${receipt.receiptNo}_${receipt.studentName.replace(/\s/g, '_')}.pdf`;
            pdf.save(fileName);

            setIsDownloading(false);
        }).catch(err => {
            // Ensure cleanup even on error
            modalContent.classList.remove('pdf-export-active');
            console.error("Failed to generate PDF", err);
            alert("Sorry, could not generate PDF. Please try again.");
            setIsDownloading(false);
        });
    };

    const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-GB');
    const buttonClasses = "bg-primary text-black font-bold py-2 px-4 rounded-full hover:brightness-110 active:shadow-glow transition-all disabled:opacity-50 disabled:cursor-not-allowed";

  return (
      <div id="receipt-modal-wrapper" className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-start z-50 p-4 overflow-y-auto" onClick={onClose}>
        <div className="bg-surface rounded-xl shadow-lg border border-border-color mt-8 mb-8 w-full max-w-4xl receipt-modal-content" onClick={e => e.stopPropagation()}>
            <div className="p-4 flex justify-between items-center border-b border-border-color no-print">
                <h2 className="text-xl font-bold text-primary">Monthly Statement</h2>
                <div>
                    <button onClick={handleDownloadPdf} disabled={isDownloading} className={`${buttonClasses} mr-2`}>
                        {isDownloading ? 'Downloading...' : 'Print / Download'}
                    </button>
                    <button onClick={onClose} className="text-slate-500 hover:text-white text-3xl font-bold">&times;</button>
                </div>
            </div>

            <div id="printable-receipt" className="p-6 bg-white text-black">
                {/* Header */}
                <div className="text-center mb-6 pb-4 border-b">
                    <img src={companyProfile.logo} alt="Company Logo" className="w-20 h-20 rounded-full object-cover mx-auto mb-3" />
                    <h1 className="text-2xl font-bold text-black">{companyProfile.name}</h1>
                    <p className="text-sm text-gray-600">{companyProfile.address}</p>
                    <div className="flex flex-col sm:flex-row justify-center gap-x-6 gap-y-1 mt-2 text-sm text-gray-600">
                        <span>📞 Phone: {companyProfile.phone}</span>
                        <span>✉️ Email: {companyProfile.email || 'N/A'}</span>
                    </div>
                </div>
                
                {/* Student Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 text-sm mb-6">
                    <div>
                        <p><strong className="text-gray-700">Receipt No:</strong> {receipt.receiptNo}</p>
                        <p><strong className="text-gray-700">Student Name:</strong> {receipt.studentName}</p>
                        <p><strong className="text-gray-700">Admission Date:</strong> {formatDate(student.joinDate)}</p>
                    </div>
                     <div className="text-left sm:text-right mt-2 sm:mt-0">
                        <p><strong className="text-gray-700">Statement Date:</strong> {formatDate(receipt.items[receipt.items.length - 1].issueDate)}</p>
                        <p><strong className="text-gray-700">Contact:</strong> {receipt.contactNumber}</p>
                    </div>
                </div>
                
                {/* Transaction Table */}
                <div className="overflow-x-auto">
                    <table className="printable-receipt-table mb-6 w-full border-collapse text-sm">
                        <thead className="text-black">
                            <tr>
                                <th className="p-2 border-b-2 border-gray-300">Sr. No</th>
                                <th className="p-2 border-b-2 border-gray-300 text-left">Description</th>
                                <th className="p-2 border-b-2 border-gray-300 text-left">Start Date</th>
                                <th className="p-2 border-b-2 border-gray-300 text-left">End Date</th>
                                <th className="p-2 border-b-2 border-gray-300 text-right">Total Fees</th>
                                <th className="p-2 border-b-2 border-gray-300 text-right">Discount</th>
                                <th className="p-2 border-b-2 border-gray-300 text-right">Payable</th>
                                <th className="p-2 border-b-2 border-gray-300 text-right">Paid</th>
                            </tr>
                        </thead>
                        <tbody className="text-black">
                            {receipt.items.map((item, index) => {
                                const payable = item.planAmount - item.discount;
                                return (
                                    <tr key={index}>
                                        <td data-label="Sr. No" className="p-2 border-b border-gray-200">{index + 1}</td>
                                        <td data-label="Description" className="p-2 border-b border-gray-200">{item.description}</td>
                                        <td data-label="Start Date" className="p-2 border-b border-gray-200">{item.startDate ? formatDate(item.startDate) : '-'}</td>
                                        <td data-label="End Date" className="p-2 border-b border-gray-200">{item.endDate ? formatDate(item.endDate) : '-'}</td>
                                        <td data-label="Total Fees" className="p-2 border-b border-gray-200 text-right">₹{item.planAmount.toFixed(2)}</td>
                                        <td data-label="Discount" className="p-2 border-b border-gray-200 text-right">₹{item.discount.toFixed(2)}</td>
                                        <td data-label="Payable" className="p-2 border-b border-gray-200 text-right">₹{payable.toFixed(2)}</td>
                                        <td data-label="Paid" className="p-2 border-b border-gray-200 text-right">₹{item.amountPaid.toFixed(2)}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                
                {/* Totals Section */}
                <div className="flex flex-col sm:flex-row justify-end text-sm font-semibold mb-4 text-black">
                   <div className="w-full sm:w-1/2 bg-gray-50 p-4 rounded-lg">
                        <div className="flex justify-between"><span className="text-gray-600">Subtotal (This Month):</span> ₹{totals.totalFees.toFixed(2)}</div>
                        <div className="flex justify-between"><span className="text-gray-600">Discount (This Month):</span> - ₹{totals.totalDiscount.toFixed(2)}</div>
                        <div className="flex justify-between border-t pt-2 mt-2"><span className="text-gray-800">Payable (This Month):</span> ₹{totalPayable.toFixed(2)}</div>
                        <div className="flex justify-between"><span className="text-gray-800 font-bold">Total Paid (This Month):</span> <span className="font-bold">₹{totals.totalPaid.toFixed(2)}</span></div>
                        <div className="flex justify-between border-t pt-2 mt-2 font-bold text-base">
                            <span className={totalDue > 0 ? 'text-red-500' : 'text-green-600'}>
                                {totalDue > 0 ? 'Due (This Month):' : 'Status:'}
                            </span> 
                             <span className={totalDue > 0 ? 'text-red-500' : 'text-green-600'}>
                                {totalDue > 0 ? `₹${totalDue.toFixed(2)}` : '✅ PAID'}
                            </span>
                        </div>
                   </div>
                </div>
                 <p className="font-semibold text-sm mb-8 text-black">In Words: <span className="italic">{numberToWords(totals.totalPaid)}</span></p>

                {/* Footer */}
                <div className="border-t pt-6 mt-6 text-xs text-gray-600">
                    <h4 className="font-bold text-sm mb-2 text-black">Terms & Conditions:</h4>
                    <p className="whitespace-pre-wrap mb-8">
                        {companyProfile.termsAndConditions || 'Fees once paid are non-refundable.\nMembership is non-transferable.\nMembers must follow all gym rules.'}
                    </p>
                    <div className="flex justify-between items-end">
                        <div className="text-center">
                            <div className="h-12 flex items-end justify-center">
                                {companyProfile.authorizedSignature && (
                                    <img src={companyProfile.authorizedSignature} alt="Signature" className="max-h-12" />
                                )}
                            </div>
                            <p className="border-t border-black pt-1 mt-1 w-48 font-semibold">Authorized Signature</p>
                        </div>
                        <div className="text-center">
                            <div className="h-12"></div>
                            <p className="border-t border-black pt-1 mt-1 w-48 font-semibold">Customer Signature</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      </div>
  );
};

interface ReceiptsProps {
  receipts: Receipt[];
  students: Student[];
  companyProfile: CompanyProfile;
}

export const Receipts: React.FC<ReceiptsProps> = ({ receipts, students, companyProfile }) => {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();
    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [selectedMonth, setSelectedMonth] = useState(currentMonth);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null);

    const monthlyAggregatedReceipts = useMemo(() => {
        const monthlyData: { [key: string]: Receipt[] } = {};

        receipts.forEach(receipt => {
            const itemsByMonth: { [monthKey: string]: ReceiptItem[] } = {};

            receipt.items.forEach(item => {
                const issueDate = new Date(item.issueDate);
                const monthKey = `${issueDate.getFullYear()}-${issueDate.getMonth()}`;
                if (!itemsByMonth[monthKey]) {
                    itemsByMonth[monthKey] = [];
                }
                itemsByMonth[monthKey].push(item);
            });

            for (const monthKey in itemsByMonth) {
                if (!monthlyData[monthKey]) {
                    monthlyData[monthKey] = [];
                }
                monthlyData[monthKey].push({
                    ...receipt,
                    items: itemsByMonth[monthKey]
                });
            }
        });
        return monthlyData;
    }, [receipts]);
    
    const filteredReceipts = useMemo(() => {
        const monthKey = `${selectedYear}-${selectedMonth}`;
        const receiptsForMonth = monthlyAggregatedReceipts[monthKey] || [];

        if (!searchTerm) return receiptsForMonth;

        const lowerSearch = searchTerm.toLowerCase();
        return receiptsForMonth.filter(receipt => {
            return (
                receipt.studentName.toLowerCase().includes(lowerSearch) ||
                receipt.contactNumber.includes(lowerSearch) ||
                receipt.receiptNo.toLowerCase().includes(lowerSearch)
            );
        });
    }, [monthlyAggregatedReceipts, selectedYear, selectedMonth, searchTerm]);

    const years = Array.from({ length: 11 }, (_, i) => 2020 + i); // 2020 to 2030
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const inputClasses = "h-[50px] p-3 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
    const buttonClasses = "bg-primary/80 text-primary font-bold py-1 px-4 rounded-full hover:bg-primary/100 active:shadow-glow transition-all";

    const getStudentForReceipt = (receipt: Receipt) => {
        return students.find(s => s.id === receipt.studentId);
    };

    return (
        <>
        <style>{`
            /* Responsive table for main screen (dark theme) */
            @media (max-width: 768px) {
                .receipts-table thead { display: none; }
                .receipts-table tr {
                    display: block; margin-bottom: 1rem; border: 1px solid var(--border-dark);
                    border-radius: 0.5rem; padding: 0.5rem;
                }
                .receipts-table td {
                    display: block; text-align: right; padding: 0.5rem;
                    border-bottom: 1px solid var(--border-dark);
                }
                .receipts-table td:last-child { border-bottom: none; }
                .receipts-table td::before {
                    content: attr(data-label); float: left; font-weight: bold;
                    color: var(--text-light);
                }
            }
            /* Responsive table for modal (light theme) */
            @media (max-width: 768px) {
                .printable-receipt-table thead { display: none; }
                .printable-receipt-table tr {
                    display: block; margin-bottom: 0.5rem; border: 1px solid #e5e7eb; /* gray-200 */
                    border-radius: 0.25rem; padding: 0.5rem;
                }
                .printable-receipt-table td {
                    display: block; text-align: right; padding: 0.5rem;
                    border-bottom: 1px solid #f3f4f6; /* gray-100 */
                }
                .printable-receipt-table td:last-child { border-bottom: none; }
                .printable-receipt-table td::before {
                    content: attr(data-label); float: left; font-weight: bold;
                    color: #4b5563; /* gray-600 */
                }
            }

            /* Styles for PDF generation to force desktop table layout */
            .pdf-export-active #printable-receipt {
                width: 210mm; /* A4 width */
                padding: 15mm;
                box-sizing: border-box;
                font-size: 10pt;
                color: #000;
                background: #fff;
            }
            .pdf-export-active .printable-receipt-table thead {
                display: table-header-group !important;
            }
            .pdf-export-active .printable-receipt-table tr {
                display: table-row !important;
                margin-bottom: 0 !important;
                border: none !important;
                border-radius: 0 !important;
                padding: 0 !important;
            }
            .pdf-export-active .printable-receipt-table td {
                display: table-cell !important;
                padding: 6px 4px !important;
                border-bottom: 1px solid #ccc !important;
                vertical-align: middle;
            }
            .pdf-export-active .printable-receipt-table td[data-label*="Fees"],
            .pdf-export-active .printable-receipt-table td[data-label*="Discount"],
            .pdf-export-active .printable-receipt-table td[data-label*="Payable"],
            .pdf-export-active .printable-receipt-table td[data-label*="Paid"] {
                text-align: right !important;
            }
            .pdf-export-active .printable-receipt-table td::before {
                content: none !important;
            }
        `}</style>
        <div className="bg-surface p-4 sm:p-8 rounded-xl shadow-lg border border-border-color">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <div className="w-full sm:w-1/3">
                    <input
                        type="text"
                        placeholder="Search by name, contact, receipt no..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className={`${inputClasses} w-full`}
                    />
                </div>
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 w-full sm:w-auto justify-end">
                    <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))} className={`${inputClasses} appearance-none`}>
                        {months.map((month, index) => <option className="bg-surface" key={month} value={index}>{month}</option>)}
                    </select>
                    <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} className={`${inputClasses} appearance-none`}>
                        {years.map(year => <option className="bg-surface" key={year} value={year}>{year}</option>)}
                    </select>
                </div>
            </div>
            
            <div className="overflow-x-auto">
                <table className="w-full text-left receipts-table">
                    <thead>
                        <tr className="border-b-2 border-border-color">
                            <th className="p-4 font-bold text-white">Receipt No</th>
                            <th className="p-4 font-bold text-white">Student Name</th>
                            <th className="p-4 font-bold text-white">Transaction Date</th>
                            <th className="p-4 font-bold text-white">Total Paid (Month)</th>
                            <th className="p-4 font-bold text-white">Status (Month)</th>
                            <th className="p-4 font-bold text-white">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredReceipts.map(receipt => {
                            const student = getStudentForReceipt(receipt);
                            if (!student) return null;
                            
                            const totalPaidInMonth = receipt.items.reduce((sum, item) => sum + item.amountPaid, 0);
                            const totalPayableInMonth = receipt.items.reduce((sum, item) => sum + (item.planAmount - item.discount), 0);
                            const dueInMonth = totalPayableInMonth - totalPaidInMonth;
                            const lastTransactionDate = receipt.items[receipt.items.length - 1].issueDate;

                            return (
                                <tr key={`${receipt.receiptNo}-${selectedMonth}`} className="border-b border-border-color hover:bg-primary/10">
                                    <td data-label="Receipt No" className="p-4 text-white font-semibold">{receipt.receiptNo}</td>
                                    <td data-label="Student Name" className="p-4 text-slate-300">{receipt.studentName}</td>
                                    <td data-label="Date" className="p-4 text-slate-300">{new Date(lastTransactionDate).toLocaleDateString('en-GB')}</td>
                                    <td data-label="Paid (Month)" className="p-4 text-slate-300">₹{totalPaidInMonth.toFixed(2)}</td>
                                    <td data-label="Status (Month)" className={`p-4 font-semibold ${dueInMonth > 0 ? 'text-red-500' : 'text-green-500'}`}>
                                        {dueInMonth > 0 ? `Due: ₹${dueInMonth.toFixed(2)}` : 'Paid'}
                                    </td>
                                    <td data-label="Action" className="p-4">
                                        <button onClick={() => setSelectedReceipt(receipt)} className={buttonClasses}>
                                            View
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {filteredReceipts.length === 0 && <p className="text-center py-8 text-slate-400">No receipts found for the selected month and year.</p>}
            </div>

            {selectedReceipt && getStudentForReceipt(selectedReceipt) && (
                <ReceiptModal
                    receipt={selectedReceipt}
                    student={getStudentForReceipt(selectedReceipt)!}
                    companyProfile={companyProfile}
                    onClose={() => setSelectedReceipt(null)}
                />
            )}
        </div>
        </>
    );
};