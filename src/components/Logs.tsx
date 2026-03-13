import React, { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { Search, Filter, Trash2, ShieldAlert } from 'lucide-react';

import { handleFirestoreError, OperationType } from '../utils/errorHandlers';

export default function Logs() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const path = 'logs/default/entries';
    const q = query(collection(db, 'logs', 'default', 'entries'), orderBy('timestamp', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setLogs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
      setError(null);
    }, (err) => {
      const info = handleFirestoreError(err, OperationType.LIST, path);
      setError(info.error);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const filteredLogs = logs.filter(log => 
    log.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.reason?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.messageText?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8">
      <header className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight mb-2">Moderation Logs</h2>
          <p className="text-zinc-400">Detailed history of all automated actions.</p>
        </div>
      </header>

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-2xl flex items-center gap-3 text-red-500 text-sm">
          <ShieldAlert className="w-5 h-5 flex-shrink-0" />
          <div>
            <span className="font-bold">Access Denied:</span> {error}. 
            You may not have permission to view these logs.
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" />
          <input
            type="text"
            placeholder="Search logs by user, reason, or message..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#0f0f0f] border border-white/5 rounded-2xl py-4 pl-12 pr-4 focus:outline-none focus:border-emerald-500 transition-all"
          />
        </div>
        <button className="bg-[#0f0f0f] border border-white/5 p-4 rounded-2xl hover:bg-white/5 transition-all">
          <Filter className="w-5 h-5 text-zinc-400" />
        </button>
      </div>

      {/* Logs Table */}
      <div className="bg-[#0f0f0f] border border-white/5 rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <thead>
            <tr className="border-bottom border-white/5 bg-white/5">
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Timestamp</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">User</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Action</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Reason</th>
              <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-widest">Message</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {loading ? (
              <tr><td colSpan={5} className="px-6 py-12 text-center text-zinc-500">Loading logs...</td></tr>
            ) : filteredLogs.length > 0 ? filteredLogs.map((log) => (
              <tr key={log.id} className="hover:bg-white/5 transition-all group">
                <td className="px-6 py-4 text-sm font-mono text-zinc-500">
                  {new Date(log.timestamp).toLocaleString()}
                </td>
                <td className="px-6 py-4">
                  <div className="font-medium">@{log.username || 'Unknown'}</div>
                  <div className="text-xs text-zinc-500">ID: {log.userId}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    log.action === 'ban' ? 'bg-red-500/10 text-red-500' :
                    log.action === 'delete' ? 'bg-blue-500/10 text-blue-500' :
                    'bg-amber-500/10 text-amber-500'
                  }`}>
                    {log.action}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-zinc-300">
                  {log.reason}
                </td>
                <td className="px-6 py-4 text-sm text-zinc-500 italic max-w-xs truncate">
                  "{log.messageText}"
                </td>
              </tr>
            )) : (
              <tr><td colSpan={5} className="px-6 py-12 text-center text-zinc-500">No logs found matching your search.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
