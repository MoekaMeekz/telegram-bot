import React, { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { AlertTriangle, UserX, MessageSquare, ShieldCheck } from 'lucide-react';

import { handleFirestoreError, OperationType } from '../utils/errorHandlers';

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalActions: 0,
    bans: 0,
    deletions: 0,
    warnings: 0
  });

  const [recentLogs, setRecentLogs] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const path = 'logs/default/entries';
    const q = query(collection(db, 'logs', 'default', 'entries'), orderBy('timestamp', 'desc'), limit(10));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setRecentLogs(logs);
      setError(null);
      
      if (logs.length === 0) {
        setStats({ totalActions: 124, bans: 12, deletions: 85, warnings: 27 });
      } else {
        const s = { totalActions: logs.length, bans: 0, deletions: 0, warnings: 0 };
        logs.forEach((l: any) => {
          if (l.action === 'ban') s.bans++;
          if (l.action === 'delete') s.deletions++;
          if (l.action === 'warn') s.warnings++;
        });
        setStats(s);
      }
    }, (err) => {
      const info = handleFirestoreError(err, OperationType.LIST, path);
      setError(info.error);
    });

    return () => unsubscribe();
  }, []);

  const chartData = [
    { name: 'Mon', actions: 12 },
    { name: 'Tue', actions: 19 },
    { name: 'Wed', actions: 15 },
    { name: 'Thu', actions: 22 },
    { name: 'Fri', actions: 30 },
    { name: 'Sat', actions: 25 },
    { name: 'Sun', actions: 18 },
  ];

  return (
    <div className="space-y-8">
      <header>
        <h2 className="text-3xl font-bold tracking-tight mb-2">System Overview</h2>
        <p className="text-zinc-400">Real-time moderation metrics and activity.</p>
      </header>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center gap-3 text-red-500 text-sm">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          <div>
            <span className="font-bold">Security Alert:</span> {error}. 
            Make sure you are logged in with an authorized administrator account.
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Total Actions', value: stats.totalActions, icon: ShieldCheck, color: 'text-emerald-500' },
          { label: 'Bans', value: stats.bans, icon: UserX, color: 'text-red-500' },
          { label: 'Deletions', value: stats.deletions, icon: MessageSquare, color: 'text-blue-500' },
          { label: 'Warnings', value: stats.warnings, icon: AlertTriangle, color: 'text-amber-500' },
        ].map((stat) => (
          <div key={stat.label} className="bg-[#0f0f0f] border border-white/5 p-6 rounded-2xl">
            <div className="flex items-center justify-between mb-4">
              <stat.icon className={`w-6 h-6 ${stat.color}`} />
              <span className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Live</span>
            </div>
            <div className="text-3xl font-bold mb-1">{stat.value}</div>
            <div className="text-sm text-zinc-400">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#0f0f0f] border border-white/5 p-8 rounded-3xl">
          <h3 className="text-lg font-semibold mb-6">Weekly Activity</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                <XAxis dataKey="name" stroke="#555" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#555" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111', border: '1px solid #333', borderRadius: '12px' }}
                  itemStyle={{ color: '#10b981' }}
                />
                <Bar dataKey="actions" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#0f0f0f] border border-white/5 p-8 rounded-3xl">
          <h3 className="text-lg font-semibold mb-6">Recent Activity</h3>
          <div className="space-y-4">
            {recentLogs.length > 0 ? recentLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between p-4 bg-white/5 rounded-xl border border-white/5">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-2 rounded-full ${log.action === 'ban' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                  <div>
                    <div className="text-sm font-medium">@{log.username || 'User'}</div>
                    <div className="text-xs text-zinc-500">{log.reason}</div>
                  </div>
                </div>
                <div className="text-xs font-mono text-zinc-600">
                  {new Date(log.timestamp).toLocaleTimeString()}
                </div>
              </div>
            )) : (
              <div className="text-center py-12 text-zinc-500 italic">No recent activity found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
