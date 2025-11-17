
import React, { useState, useMemo } from 'react';
import type { Student, MonthlyData, MonthlyStats, Receipt } from '../types';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface DashboardProps {
  students: Student[];
  monthlyData: MonthlyData;
  receipts: Receipt[];
}

const Icon: React.FC<{ path: string; className?: string }> = ({ path, className = "h-8 w-8 text-primary" }) => (
    <svg xmlns="http://www.w3.org/2000/svg" className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d={path} />
    </svg>
);

const ICONS = {
    totalStudents: <Icon path="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8zm6 2a4 4 0 100-8 4 4 0 000 8z" />,
    newStudents: <Icon path="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8zM19 8v6m-3-3h6" />,
    removedStudents: <Icon path="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2m8-10a4 4 0 100-8 4 4 0 000 8zM23 11h-6" />,
    dueFees: <Icon path="M21 12V7a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-5m-9 1a2 2 0 100-4 2 2 0 000 4z" />,
    expiringMemberships: <Icon path="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />,
};

const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: number | string; color: string }> = ({ icon, title, value, color }) => (
  <div className="bg-surface p-6 rounded-xl shadow-lg border border-border-color flex items-center space-x-4">
    <div className={`p-3 rounded-full ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-slate-400 text-sm">{title}</p>
      <p className="text-xl sm:text-2xl font-bold text-white">{value}</p>
    </div>
  </div>
);

export const Dashboard: React.FC<DashboardProps> = ({ students, monthlyData, receipts }) => {
    const currentYear = new Date().getFullYear();
    const currentMonth = new Date().getMonth();

    const [selectedYear, setSelectedYear] = useState(currentYear);
    const [selectedMonth, setSelectedMonth] = useState(currentMonth);
    
    const displayedStats: MonthlyStats = useMemo(() => {
        const selectedKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
        
        const today = new Date();
        const isCurrentMonthView = selectedYear === today.getFullYear() && selectedMonth === today.getMonth();

        // Path 1: Viewing a historical month, use the saved snapshot or show zeros
        if (!isCurrentMonthView) {
            const defaultStats: MonthlyStats = {
                totalStudents: 0,
                newStudents: 0,
                removedStudents: 0,
                dueFeesCount: 0,
                expiringMemberships: 0,
            };
            return monthlyData[selectedKey] || defaultStats;
        }

        // Path 2: Viewing the current month (real-time calculation)
        const activeStudents = students.filter(s => s.status === 'active');
        
        const newStudentsInMonth = students.filter(student => {
            const joinDate = new Date(student.joinDate);
            return joinDate.getFullYear() === selectedYear && joinDate.getMonth() === selectedMonth;
        }).length;

        const removedStudentsInMonth = students.filter(student => {
            if (student.status !== 'removed' || !student.removedDate) return false;
            const removedDate = new Date(student.removedDate);
            return removedDate.getFullYear() === selectedYear && removedDate.getMonth() === selectedMonth;
        }).length;
        
        const dueFeesCount = activeStudents.filter(s => s.paidFees < s.totalFees).length;

        const todayNormalized = new Date();
        todayNormalized.setHours(0, 0, 0, 0);

        const nextWeek = new Date(todayNormalized);
        nextWeek.setDate(todayNormalized.getDate() + 7);

        const expiringMemberships = activeStudents.filter(s => {
            const endDate = new Date(s.endDate);
            return endDate <= nextWeek;
        }).length;

        return { 
            totalStudents: activeStudents.length, 
            newStudents: newStudentsInMonth, 
            removedStudents: removedStudentsInMonth, 
            dueFeesCount, 
            expiringMemberships 
        };

    }, [students, monthlyData, selectedYear, selectedMonth]);
    
    const pieData = useMemo(() => {
        const today = new Date();
        const isCurrentMonthView = selectedYear === today.getFullYear() && selectedMonth === today.getMonth();

        if (!displayedStats || displayedStats.totalStudents === 0) {
            return [{ name: 'No Active Students', value: 1, color: '#374151' }];
        }
        
        const total = displayedStats.totalStudents;
        
        // Detailed analysis for real-time view
        if (isCurrentMonthView) {
            const activeStudents = students.filter(s => s.status === 'active');
            const nextWeek = new Date();
            nextWeek.setDate(new Date().getDate() + 7);

            const expiringIds = new Set(activeStudents.filter(s => new Date(s.endDate) <= nextWeek).map(s => s.id));
            const dueIds = new Set(activeStudents.filter(s => s.paidFees < s.totalFees).map(s => s.id));

            const expiringAndDue = activeStudents.filter(s => expiringIds.has(s.id) && dueIds.has(s.id)).length;
            const onlyDue = dueIds.size - expiringAndDue;
            const onlyExpiring = expiringIds.size - expiringAndDue;
            const completed = total - onlyDue - onlyExpiring - expiringAndDue;

            return [
                { name: 'Fees Completed', value: completed, color: '#10b981' },
                { name: 'Only Fees Due', value: onlyDue, color: '#ef4444' },
                { name: 'Only Expiring', value: onlyExpiring, color: '#f59e0b' },
                { name: 'Expiring & Due', value: expiringAndDue, color: '#8b5cf6' }
            ].filter(d => d.value > 0);
        }

        // Simplified, honest representation for historical data based on saved counts
        const completed = total - displayedStats.dueFeesCount - displayedStats.expiringMemberships;
        return [
            { name: 'Fees Completed (Approx)', value: Math.max(0, completed), color: '#10b981' },
            { name: 'Had Due Fees', value: displayedStats.dueFeesCount, color: '#ef4444' },
            { name: 'Were Expiring', value: displayedStats.expiringMemberships, color: '#f59e0b' }
        ].filter(d => d.value > 0);

    }, [displayedStats, students, selectedYear, selectedMonth]);

    const years = Array.from({ length: 11 }, (_, i) => 2020 + i); // 2020 to 2030
    const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const selectClasses = "w-full sm:w-auto p-3 h-[50px] bg-transparent text-white placeholder-gray-500 border-2 border-border-color rounded-full text-base focus:outline-none focus:border-primary focus:shadow-glow transition-all appearance-none text-center";

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold text-white">Dashboard</h1>
        <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-4 w-full sm:w-auto">
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(parseInt(e.target.value))} className={selectClasses}>
                {months.map((month, index) => <option className="bg-surface text-white" key={month} value={index}>{month}</option>)}
            </select>
            <select value={selectedYear} onChange={(e) => setSelectedYear(parseInt(e.target.value))} className={selectClasses}>
                {years.map(year => <option className="bg-surface text-white" key={year} value={year}>{year}</option>)}
            </select>
        </div>
      </div>
      
        <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
                <StatCard icon={ICONS.totalStudents} title="Total Students" value={displayedStats.totalStudents} color="bg-blue-500/20" />
                <StatCard icon={ICONS.newStudents} title="New Students" value={displayedStats.newStudents} color="bg-green-500/20" />
                <StatCard icon={ICONS.removedStudents} title="Removed Students" value={displayedStats.removedStudents} color="bg-red-500/20" />
                <StatCard icon={ICONS.dueFees} title="Due Fees" value={displayedStats.dueFeesCount} color="bg-red-500/20" />
                <StatCard icon={ICONS.expiringMemberships} title="Expiring Memberships" value={displayedStats.expiringMemberships} color="bg-yellow-500/20" />
            </div>

            <div className="bg-surface p-4 sm:p-6 rounded-xl shadow-lg border border-border-color">
                <h2 className="text-xl font-bold text-white mb-4">Membership Overview</h2>
                <div style={{ width: '100%', height: 400 }}>
                <ResponsiveContainer>
                    <PieChart>
                    <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        outerRadius="80%"
                        fill="#8884d8"
                        dataKey="value"
                        nameKey="name"
                    >
                        {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip 
                        contentStyle={{ backgroundColor: 'rgba(11, 17, 32, 0.8)', border: '1px solid #2c4766', borderRadius: '0.5rem' }}
                        labelStyle={{ color: '#fff' }}
                        formatter={(value, name) => {
                         if (!displayedStats || displayedStats.totalStudents === 0 || name === 'No Active Students') return [`${value} Students`];
                         const total = displayedStats.totalStudents;
                         const percentage = ((value as number / total) * 100).toFixed(1);
                         return [`${value} Students (${percentage}%)`];
                    }}/>
                    <Legend wrapperStyle={{ color: '#fff' }} />
                    </PieChart>
                </ResponsiveContainer>
                </div>
            </div>
        </>
    </div>
  );
};
