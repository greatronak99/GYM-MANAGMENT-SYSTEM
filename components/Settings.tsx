import React, { useState, useEffect, useRef } from 'react';
import type { AdminProfile, CompanyProfile, NotificationItem, Student, Receipt } from '../types';

const TABS = ["Company", "Profile", "Notifications", "Data", "Security", "Appearance"];

interface SettingsProps {
    adminProfile: AdminProfile;
    setAdminProfile: (profile: AdminProfile) => void;
    companyProfile: CompanyProfile;
    setCompanyProfile: (profile: CompanyProfile) => void;
    triggerNotification: (message: string, type: 'success' | 'error') => void;
    notificationList: NotificationItem[];
    students: Student[];
    receipts: Receipt[];
    handlePayRequest: (student: Student) => void;
    handleRenewRequest: (student: Student) => void;
    handleViewRequest: (student: Student) => void;
}

const Icon: React.FC<{ path: string; className?: string }> = ({ path, className = "h-6 w-6" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const ImagePreviewModal: React.FC<{
    imageSrc: string;
    onCancel: () => void;
    onConfirm: () => void;
    title: string;
    confirmText: string;
}> = ({ imageSrc, onCancel, onConfirm, title, confirmText }) => {
    return (
        <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-[9999] p-4">
            <div className="bg-surface rounded-xl shadow-lg border border-border-color p-6 m-4 w-full max-w-sm text-center">
                <h3 className="text-xl font-bold text-primary mb-4">{title}</h3>
                <img src={imageSrc} alt="Preview" className="w-40 h-40 rounded-full object-cover mx-auto mb-6 border-4 border-border-color" />
                <div className="flex justify-center gap-4">
                    <button onClick={onCancel} className="bg-border-color text-white font-bold py-2 px-4 rounded-full hover:brightness-125 active:shadow-glow active:shadow-slate-400/50 transition-all">Cancel</button>
                    <button onClick={onConfirm} className="bg-primary text-black font-bold py-2 px-4 rounded-full hover:brightness-110 active:shadow-glow transition-all">{confirmText}</button>
                </div>
            </div>
        </div>
    );
};


const ActionDropdown: React.FC<{
  onView: () => void;
  onPay: () => void;
  onRenew: () => void;
}> = ({ onView, onPay, onRenew }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const createClickHandler = (action: () => void) => () => {
    action();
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
          <ul className="py-1" role="menu">
            <li><button onClick={createClickHandler(onView)} className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-primary/10" role="menuitem">View</button></li>
            <li><button onClick={createClickHandler(onPay)} className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-primary/10" role="menuitem">Pay Fees</button></li>
            <li><button onClick={createClickHandler(onRenew)} className="w-full text-left px-4 py-2 text-sm text-slate-200 hover:bg-primary/10" role="menuitem">Renew Membership</button></li>
          </ul>
        </div>
      )}
    </div>
  );
};

interface DataTabProps {
    students: Student[];
    receipts: Receipt[];
    adminProfile: AdminProfile;
    triggerNotification: (message: string, type: 'success' | 'error') => void;
}

const DataTabContent: React.FC<DataTabProps> = ({ students, receipts, adminProfile, triggerNotification }) => {
    const [sheetLink, setSheetLink] = useState('');
    const [isSheetConnected, setIsSheetConnected] = useState(false);
    const [isLocalSave, setIsLocalSave] = useState(false);
    const [selectedFolder, setSelectedFolder] = useState<FileSystemDirectoryHandle | null>(null);
    const [isSaving, setIsSaving] = useState(false);


    const handleSheetLinkChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const link = e.target.value;
        setSheetLink(link);
        setIsSheetConnected(link.includes('docs.google.com/spreadsheets/'));
    };
    
    const handleSelectFolderClick = async () => {
        try {
            // @ts-ignore - showDirectoryPicker is a new API and might not be in all TS defs
            const dirHandle = await window.showDirectoryPicker();
            setSelectedFolder(dirHandle);
            setIsSaving(true);
            
            // Create Admin Credentials
            const adminDir = await dirHandle.getDirectoryHandle('Admin Credentials', { create: true });
            const adminFileHandle = await adminDir.getFileHandle('username_password.json', { create: true });
            let writable = await adminFileHandle.createWritable();
            await writable.write(JSON.stringify(adminProfile, null, 2));
            await writable.close();

            // Create Data folder for Students
            const dataDir = await dirHandle.getDirectoryHandle('Data', { create: true });
            const studentDataDir = await dataDir.getDirectoryHandle('Student Data', { create: true });
            const studentFileHandle = await studentDataDir.getFileHandle('all_students.json', { create: true });
            writable = await studentFileHandle.createWritable();
            await writable.write(JSON.stringify(students, null, 2));
            await writable.close();

            // Create Receipts folder and subfolders
            const receiptsDir = await dirHandle.getDirectoryHandle('Receipts', { create: true });
            for (const receipt of receipts) {
                const issueDate = new Date(receipt.items[receipt.items.length - 1].issueDate);
                const year = issueDate.getFullYear().toString();
                const month = issueDate.toLocaleString('default', { month: 'long' });

                const yearDir = await receiptsDir.getDirectoryHandle(year, { create: true });
                const monthDir = await yearDir.getDirectoryHandle(month, { create: true });

                const receiptFileName = `Receipt_${receipt.receiptNo}_${receipt.studentName.replace(/\s/g, '_')}.json`;
                const receiptFileHandle = await monthDir.getFileHandle(receiptFileName, { create: true });
                writable = await receiptFileHandle.createWritable();
                await writable.write(JSON.stringify(receipt, null, 2));
                await writable.close();
            }

            triggerNotification('✅ Data and folders created successfully!', 'success');

        } catch (error: any) {
            console.error('Error selecting or writing to folder:', error);
            if (error.name === 'AbortError') {
                 triggerNotification('Folder selection was cancelled.', 'error');
            } else if (error.message.includes("Cross origin sub frames")) {
                 triggerNotification("Error: This feature is blocked by the browser in this environment.", 'error');
            }
            else {
                 triggerNotification('Error creating local data backup.', 'error');
            }
            setSelectedFolder(null);
        } finally {
            setIsSaving(false);
        }
    };
    
    const inputClasses = "w-full h-[50px] px-5 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
    const labelClasses = "block text-sm font-bold text-slate-300 mb-2 ml-4";
    const buttonClasses = "bg-primary text-black font-bold py-3 px-6 rounded-full hover:brightness-110 active:shadow-glow transition-all flex items-center justify-center gap-2";
    
    return (
        <div className="space-y-8">
            {/* Google Sheet Sync */}
            <div>
                <label htmlFor="googleSheetLink" className={labelClasses}>Enter Google Spreadsheet Link (Visual Only)</label>
                <input id="googleSheetLink" type="url" value={sheetLink} onChange={handleSheetLinkChange} placeholder="https://docs.google.com/spreadsheets/d/your-sheet-id/edit" className={inputClasses} />
                {isSheetConnected && (
                    <div className="mt-4 p-4 bg-green-500/10 border border-green-500/30 rounded-lg text-green-300">
                        <p className="font-semibold mb-2">✔ Google Sheets connected.</p>
                    </div>
                )}
            </div>

            {/* Local Save */}
            <div className="border-t border-border-color pt-8">
                <div className="flex items-center justify-between">
                    <label htmlFor="localSaveToggle" className="font-bold text-slate-300">Save data in local device?</label>
                    <button onClick={() => setIsLocalSave(!isLocalSave)} className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors ${isLocalSave ? 'bg-primary' : 'bg-border-color'}`}>
                        <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform ${isLocalSave ? 'translate-x-6' : 'translate-x-1'}`} />
                    </button>
                </div>
                {isLocalSave && (
                    <div className="mt-4">
                        <button onClick={handleSelectFolderClick} className={`${buttonClasses} w-full md:w-auto`} disabled={isSaving}>
                          {isSaving ? 'Saving...' : 'Select Folder & Save Data'}
                        </button>
                        {selectedFolder && (
                            <div className="mt-4 p-4 bg-primary/10 border border-primary/30 rounded-lg text-primary">
                               <p className="font-semibold">Folder selected: <span className="text-white">{selectedFolder.name}</span>. Data has been saved.</p>
                            </div>
                        )}
                         <p className="text-xs text-slate-500 mt-2">This will create folders for Admin, Student Data, and Receipts inside your chosen directory.</p>
                    </div>
                )}
            </div>
        </div>
    );
};


const TabContent: React.FC<{ 
    activeTab: string;
    adminProfile: AdminProfile;
    setAdminProfile: (profile: AdminProfile) => void;
    companyProfile: CompanyProfile;
    setCompanyProfile: (profile: CompanyProfile) => void;
    triggerNotification: (message: string, type: 'success' | 'error') => void;
    notificationList: NotificationItem[];
    students: Student[];
    receipts: Receipt[];
    handlePayRequest: (student: Student) => void;
    handleRenewRequest: (student: Student) => void;
    handleViewRequest: (student: Student) => void;
}> = ({ 
    activeTab, 
    adminProfile, 
    setAdminProfile, 
    companyProfile, 
    setCompanyProfile, 
    triggerNotification,
    notificationList,
    students,
    receipts,
    handlePayRequest,
    handleRenewRequest,
    handleViewRequest
}) => {
    const [profileData, setProfileData] = useState(adminProfile);
    const [companyData, setCompanyData] = useState(companyProfile);
    
    const [profileImagePreview, setProfileImagePreview] = useState<string | null>(null);
    const [logoPreview, setLogoPreview] = useState<string | null>(null);
    const [signaturePreview, setSignaturePreview] = useState<string | null>(null);
    
    const profileFileInputRef = useRef<HTMLInputElement>(null);
    const logoFileInputRef = useRef<HTMLInputElement>(null);
    const signatureFileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => { setProfileData(adminProfile); }, [adminProfile]);
    useEffect(() => { setCompanyData(companyProfile); }, [companyProfile]);

    const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            const numericValue = value.replace(/[^0-9]/g, '');
            if (numericValue.length > 10) return;
            const updatedProfile = { ...profileData, [name]: numericValue };
            setProfileData(updatedProfile);
            setAdminProfile(updatedProfile);
        } else {
            const updatedProfile = { ...profileData, [name]: value };
            setProfileData(updatedProfile);
            setAdminProfile(updatedProfile);
        }
    };
    
    const handleCompanyChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            const numericValue = value.replace(/[^0-9]/g, '');
            if (numericValue.length > 10) return;
            setCompanyData(prev => ({ ...prev, [name]: numericValue }));
        } else {
            setCompanyData(prev => ({ ...prev, [name]: value }));
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, setPreview: (src: string) => void) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                triggerNotification("File is too large. Max size is 2MB.", 'error');
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => setPreview(reader.result as string);
            reader.readAsDataURL(file);
        }
    };
    
    const confirmProfilePicture = () => {
        if (profileImagePreview) {
            const updatedProfile = { ...profileData, avatar: profileImagePreview };
            setProfileData(updatedProfile);
            setAdminProfile(updatedProfile);
            setProfileImagePreview(null);
        }
    };

    const confirmCompanyLogo = () => {
        if (logoPreview) {
            setCompanyData(prev => ({ ...prev, logo: logoPreview }));
            setLogoPreview(null);
        }
    };

     const confirmSignature = () => {
        if (signaturePreview) {
            setCompanyData(prev => ({ ...prev, authorizedSignature: signaturePreview }));
            setSignaturePreview(null);
        }
    };
    
    const handleCompanySave = () => {
        setCompanyProfile(companyData);
        triggerNotification('✅ Company details updated successfully!', 'success');
    };

    const inputClasses = "w-full h-[50px] px-5 bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-colors";
    const labelClasses = "block text-sm font-bold text-slate-300 mb-2 ml-4";
    const buttonClasses = "bg-primary text-black font-bold py-3 px-6 rounded-full hover:brightness-110 active:shadow-glow transition-all flex items-center justify-center gap-2";

    const renderContent = () => {
        switch(activeTab) {
            case 'Company':
                return (
                    <div className="space-y-8">
                        {/* Company Logo Section */}
                        <div className="flex flex-col sm:flex-row items-center gap-6 pb-8 border-b border-border-color">
                             <img src={companyData.logo} alt="Company Logo" className="w-24 h-24 rounded-full object-cover border-4 border-border-color" />
                             <div className="text-center sm:text-left">
                                 <input type="file" ref={logoFileInputRef} onChange={(e) => handleFileUpload(e, setLogoPreview)} accept="image/png, image/jpeg, image/gif" style={{ display: 'none' }} />
                                 <button onClick={() => logoFileInputRef.current?.click()} className="text-sm bg-border-color text-white font-semibold py-2 px-4 rounded-full hover:brightness-125 flex items-center gap-2">
                                     <Icon path="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" className="h-4 w-4" />
                                     Upload Logo
                                 </button>
                                 <p className="text-xs text-slate-500 mt-2">JPG, PNG or GIF. Max size 2MB.</p>
                             </div>
                        </div>

                        {/* Company Information Form */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            <div>
                                <label htmlFor="companyName" className={labelClasses}>Company Name</label>
                                <input id="companyName" name="name" type="text" value={companyData.name} onChange={handleCompanyChange} className={inputClasses} placeholder="Company Name" required />
                            </div>
                            <div>
                                <label htmlFor="companyEmail" className={labelClasses}>Company Email <span className="text-slate-400 font-normal">(Optional)</span></label>
                                <input id="companyEmail" name="email" type="email" value={companyData.email || ''} onChange={handleCompanyChange} className={inputClasses} placeholder="Company Email" />
                            </div>
                            <div>
                                <label htmlFor="phoneNumber" className={labelClasses}>Phone Number</label>
                                <div className={`${inputClasses} flex items-center gap-2 px-3`}>
                                    <span className="text-slate-400 font-semibold pl-2">+91</span>
                                    <input 
                                        id="phoneNumber" 
                                        name="phone" 
                                        type="tel" 
                                        value={companyData.phone} 
                                        onChange={handleCompanyChange} 
                                        className="bg-transparent w-full outline-none text-white/90" 
                                        placeholder="XXXXXXXXXX"
                                        required 
                                        maxLength={10} 
                                        pattern="\d{10}"
                                    />
                                </div>
                            </div>
                             <div>
                                <label htmlFor="website" className={labelClasses}>Website <span className="text-slate-400 font-normal">(Optional)</span></label>
                                <input id="website" name="website" type="url" value={companyData.website || ''} onChange={handleCompanyChange} className={inputClasses} placeholder="Website" />
                            </div>
                            <div className="md:col-span-2">
                                <label htmlFor="address" className={labelClasses}>Address</label>
                                <input id="address" name="address" type="text" value={companyData.address} onChange={handleCompanyChange} className={inputClasses} placeholder="Address" required />
                            </div>
                        </div>
                        
                        {/* Terms and Signature */}
                        <div className="space-y-4 border-t border-border-color pt-8">
                            <div>
                                <label htmlFor="termsAndConditions" className={labelClasses}>Terms & Conditions</label>
                                <textarea id="termsAndConditions" name="termsAndConditions" value={companyData.termsAndConditions || ''} onChange={handleCompanyChange} className={`${inputClasses} h-auto py-3 resize-y`} rows={4} placeholder="Enter terms to display on receipts..."/>
                            </div>
                            <div className="flex flex-col sm:flex-row items-center gap-6 pt-4">
                                {companyData.authorizedSignature ? 
                                    <img src={companyData.authorizedSignature} alt="Signature Preview" className="h-16 w-40 object-contain bg-white/5 rounded p-1"/>
                                    : <div className="h-16 w-40 bg-black/20 rounded border-2 border-dashed border-border-color flex items-center justify-center text-xs text-slate-500">No Signature</div>
                                }
                                <div className="text-center sm:text-left">
                                    <input type="file" ref={signatureFileInputRef} onChange={(e) => handleFileUpload(e, setSignaturePreview)} accept="image/png, image/jpeg, image/gif" style={{ display: 'none' }} />
                                    <button onClick={() => signatureFileInputRef.current?.click()} className="text-sm bg-border-color text-white font-semibold py-2 px-4 rounded-full hover:brightness-125 flex items-center gap-2">
                                        <Icon path="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" className="h-4 w-4" />
                                        Upload Signature
                                    </button>
                                    <p className="text-xs text-slate-500 mt-2">JPG, PNG or GIF. Max size 2MB.</p>
                                </div>
                            </div>
                        </div>


                         <div className="flex justify-end mt-8 border-t border-border-color pt-8">
                            <button onClick={handleCompanySave} className={buttonClasses}>
                                <Icon path="M5 13l4 4L19 7" className="h-5 w-5" />
                                Save Changes
                            </button>
                        </div>
                    </div>
                );
            case 'Profile':
                return (
                     <div>
                        {/* Profile Picture Section */}
                        <div className="flex flex-col sm:flex-row items-center gap-6 mb-8 pb-8 border-b border-border-color">
                             <img src={profileData.avatar} alt="Admin Avatar" className="w-24 h-24 rounded-full object-cover border-4 border-border-color" />
                             <div className="text-center sm:text-left">
                                 <input type="file" ref={profileFileInputRef} onChange={(e) => handleFileUpload(e, setProfileImagePreview)} accept="image/png, image/jpeg, image/gif" style={{ display: 'none' }} />
                                 <button onClick={() => profileFileInputRef.current?.click()} className="text-sm bg-border-color text-white font-semibold py-2 px-4 rounded-full hover:brightness-125 flex items-center gap-2">
                                     <Icon path="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" className="h-4 w-4" />
                                     Upload Photo
                                 </button>
                                 <p className="text-xs text-slate-500 mt-2">JPG, PNG or GIF. Max size 2MB.</p>
                             </div>
                        </div>

                        {/* Personal Information Section */}
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                            <div>
                                <label htmlFor="firstName" className={labelClasses}>First Name</label>
                                <input id="firstName" name="firstName" type="text" value={profileData.firstName} onChange={handleProfileChange} className={inputClasses} />
                            </div>
                            <div>
                                <label htmlFor="lastName" className={labelClasses}>Last Name</label>
                                <input id="lastName" name="lastName" type="text" value={profileData.lastName} onChange={handleProfileChange} className={inputClasses} />
                            </div>
                            <div>
                                <label htmlFor="email" className={labelClasses}>Email Address <span className="text-slate-400 font-normal">(Optional)</span></label>
                                <input id="email" name="email" type="email" value={profileData.email || ''} onChange={handleProfileChange} placeholder="example@email.com" className={inputClasses} />
                            </div>
                            <div>
                                <label htmlFor="phone" className={labelClasses}>Phone Number</label>
                                <div className={`${inputClasses} flex items-center gap-2 px-3`}>
                                    <span className="text-slate-400 font-semibold pl-2">+91</span>
                                    <input 
                                        id="phone" 
                                        name="phone" 
                                        type="tel" 
                                        value={profileData.phone || ''} 
                                        onChange={handleProfileChange} 
                                        className="bg-transparent w-full outline-none text-white/90" 
                                        placeholder="XXXXXXXXXX"
                                        maxLength={10}
                                        pattern="\d{10}"
                                    />
                                </div>
                            </div>
                            <div className="md:col-span-2">
                                <label htmlFor="role" className={labelClasses}>Role</label>
                                <select id="role" name="role" value={profileData.role} onChange={handleProfileChange} className={`${inputClasses} appearance-none`}>
                                    <option className="bg-surface" value="Manager">Manager</option>
                                    <option className="bg-surface" value="Administrator">Administrator</option>
                                </select>
                            </div>
                        </div>
                         <div className="flex justify-end mt-8 pt-8 border-t border-border-color">
                            <button className={buttonClasses}>
                                <Icon path="M5 13l4 4L19 7" className="h-5 w-5" />
                                Update Profile
                            </button>
                        </div>
                    </div>
                );
            case 'Notifications':
                const notificationsToRender = notificationList.map(n => ({
                    ...n,
                    notifiedAt: new Date(),
                }));
                return (
                    <div className="space-y-4">
                        {notificationsToRender.length > 0 ? (
                            notificationsToRender.map(({ student, message, notifiedAt }) => {
                                const dueAmount = student.totalFees - student.paidFees;
                                const isDue = message.includes('Due Fees');

                                return (
                                    <div key={`${student.id}-${message}`} className="flex items-center justify-between p-4 bg-black/20 rounded-lg border border-border-color hover:border-primary/50 transition-all">
                                        <div className="flex items-center gap-4">
                                            <div className={`w-2 h-12 rounded-full ${isDue ? 'bg-red-400' : 'bg-yellow-400'}`}></div>
                                            <div>
                                                <p className="font-bold text-white">{student.firstName} {student.lastName}</p>
                                                <p className="text-sm text-slate-400">
                                                    {/* FIX: Corrected the ternary operator's false condition to be a valid template string. */}
                                                    {isDue ? <span className="font-semibold text-red-500">Due: ₹{dueAmount}</span> : `Expires: ${new Date(student.endDate).toLocaleDateString('en-GB')} | Plan: ${student.membershipPlan}`}
                                                </p>
                                                <p className="text-xs text-slate-500">
                                                    {notifiedAt.toLocaleString()}
                                                </p>
                                            </div>
                                        </div>
                                        <ActionDropdown
                                            onView={() => handleViewRequest(student)}
                                            onPay={() => handlePayRequest(student)}
                                            onRenew={() => handleRenewRequest(student)}
                                        />
                                    </div>
                                );
                            })
                        ) : (
                            <div className="text-center p-8 text-slate-400">No new notifications.</div>
                        )}
                    </div>
                );
            case 'Data':
                return <DataTabContent 
                    students={students}
                    receipts={receipts}
                    adminProfile={adminProfile}
                    triggerNotification={triggerNotification}
                />;
            case 'Security':
            case 'Appearance':
                return (
                    <div className="under-construction-container flex flex-col items-center justify-center text-center p-8 min-h-[400px]">
                        <h2 className="text-3xl font-bold text-white mb-4">UNDER CONSTRUCTION</h2>
                        <svg className="under-construction-svg w-64 h-64 my-4" viewBox="0 0 250 250" xmlns="http://www.w3.org/2000/svg">
                            <defs>
                                <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
                                    <feGaussianBlur stdDeviation="3.5" result="coloredBlur"/>
                                    <feMerge>
                                        <feMergeNode in="coloredBlur"/>
                                        <feMergeNode in="SourceGraphic"/>
                                    </feMerge>
                                </filter>
                            </defs>
                            <g filter="url(#glow)" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" fill="none">
                                {/* Crane Base */}
                                <path d="M165 210 L195 210 L200 195 L160 195 Z" stroke="rgba(44, 71, 102, 0.7)" fill="#1e293b"/>
                                <g className="blinking-lights">
                                    <circle cx="168" cy="202" r="3" />
                                    <circle cx="178" cy="202" r="3" />
                                    <circle cx="188" cy="202" r="3" />
                                </g>

                                {/* Crane Tower */}
                                <path d="M180 195 L180 80 M170 80 L190 80" stroke="#0ef"/>
                                <path d="M180 195 L170 175 L180 155 L190 175 Z M180 155 L170 135 L180 115 L190 135 Z M180 115 L170 95 L180 75 L190 95 Z" stroke="#2c4766"/>

                                {/* Crane Arm */}
                                <path d="M180 80 L50 80 M180 90 L210 90" stroke="#0ef"/>
                                <path d="M175 80 L55 80 L60 70 L170 70 Z" fill="rgba(14, 239, 255, 0.1)" stroke="#2c4766"/>
                                <path d="M50 80 L60 60 L70 80 Z M80 80 L90 60 L100 80 Z M110 80 L120 60 L130 80 Z M140 80 L150 60 L160 80 Z" stroke="#2c4766"/>
                                
                                {/* Crane Cabin */}
                                <path d="M165 80 L165 100 L195 100 L195 80" stroke="#0ef"/>
                                <circle cx="180" cy="70" r="5" stroke="#0ef"/>
                                <path d="M177 68 L177 72 M183 68 L183 72 M177 70 L183 70" strokeWidth="1.5" stroke="#fff"/>
                                
                                {/* Hook Line */}
                                <path d="M80 80 L80 120" stroke="#0ef"/>
                                
                                {/* Blueprint */}
                                <path d="M70 125 C 65 120, 65 115, 75 115 L145 115 C 155 115, 155 120, 150 125 L150 185 C 155 190, 155 195, 145 195 L75 195 C 65 195, 65 190, 70 185 Z" fill="rgba(14, 239, 255, 0.15)" stroke="#0ef"/>
                                <path d="M145 115 L150 125 L140 120 Z" fill="#0b1120"/>
                                <path d="M85 135 L100 135 L100 145 L85 145 Z" stroke="#2c4766"/>
                                <path d="M90 138 L95 138 M90 142 L95 142" stroke="#2c4766" strokeWidth="1"/>
                                <path d="M110 135 L135 135 M110 140 L135 140 M110 145 L125 145" stroke="#2c4766"/>
                                <path d="M85 160 L100 160 L100 170 L85 170 Z M110 160 L125 160 L125 170 L110 170 Z M85 175 L100 175 L100 185 L85 185 Z" stroke="#2c4766"/>

                                {/* Gear */}
                                <g className="gear" transform="translate(140, 210)">
                                    <circle r="15" stroke="#0ef"/>
                                    <path d="M0 -18 L0 -14 M0 18 L0 14 M18 0 L14 0 M-18 0 L-14 0 M12.7 -12.7 L10.6 -10.6 M-12.7 12.7 L-10.6 10.6 M12.7 12.7 L10.6 10.6 M-12.7 -12.7 L-10.6 -10.6" stroke="#0ef"/>
                                    <circle r="5" stroke="#2c4766" fill="#0b1120"/>
                                </g>
                            </g>
                        </svg>
                        <p className="text-slate-400">This section is under construction.</p>
                        <p className="text-slate-400">New features will be available soon.</p>
                    </div>
                );
            default:
                return null;
        }
    };
    
    return (
        <>
            {profileImagePreview && <ImagePreviewModal imageSrc={profileImagePreview} onCancel={() => setProfileImagePreview(null)} onConfirm={confirmProfilePicture} title="Preview Profile Picture" confirmText="Set Profile Picture" />}
            {logoPreview && <ImagePreviewModal imageSrc={logoPreview} onCancel={() => setLogoPreview(null)} onConfirm={confirmCompanyLogo} title="Preview Company Logo" confirmText="Set Logo" />}
            {signaturePreview && <ImagePreviewModal imageSrc={signaturePreview} onCancel={() => setSignaturePreview(null)} onConfirm={confirmSignature} title="Preview Signature" confirmText="Set Signature" />}
            <div key={activeTab} className="mt-6 bg-surface p-6 md:p-8 rounded-2xl shadow-lg border border-border-color animate-fadeIn">
                {renderContent()}
            </div>
        </>
    );
};


export const Settings: React.FC<SettingsProps> = (props) => {
    const [activeTab, setActiveTab] = useState('Company');
    const { students, receipts, adminProfile, triggerNotification } = props;

  return (
    <>
      <style>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
        
        .under-construction-svg .gear {
            animation: spin 10s linear infinite;
            transform-origin: 140px 210px;
        }
        @keyframes spin {
            from { transform: rotate(0deg); }
            to { transform: rotate(360deg); }
        }

        .under-construction-svg .blinking-lights circle {
            animation: blink 2s infinite ease-in-out;
        }
        .under-construction-svg .blinking-lights circle:nth-child(2) {
            animation-delay: 0.3s;
        }
        .under-construction-svg .blinking-lights circle:nth-child(3) {
            animation-delay: 0.6s;
        }
        @keyframes blink {
            0%, 100% { fill: #f59e0b; /* yellow-500 */ }
            50% { fill: #1e293b; /* slate-800 */ }
        }
      `}</style>
      <div className="p-4 sm:p-0 w-full max-w-5xl mx-auto text-white">
        <div className="mb-8">
            <h1 className="text-3xl md:text-4xl font-bold text-white">Settings</h1>
            <p className="text-slate-400 mt-1">Manage your application settings and preferences</p>
        </div>

        <div className="bg-black/30 rounded-xl p-1 flex flex-wrap gap-1 border border-border-color">
            {TABS.map(tab => (
                <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 text-center py-2.5 px-4 rounded-lg transition-all duration-300 text-sm md:text-base font-semibold focus:outline-none min-w-[100px]
                        ${activeTab === tab ? 'bg-surface text-primary shadow-md' : 'bg-transparent text-slate-400 hover:bg-white/10'}
                    `}
                >
                    {tab}
                </button>
            ))}
        </div>

        <TabContent 
            activeTab={activeTab} 
            {...props}
        />
      </div>
    </>
  );
};