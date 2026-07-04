/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Bell, Check, Trash2, AlertTriangle, CheckCircle, Info } from 'lucide-react';
import { Notification } from '../types';

interface NotificationsProps {
  notifications: Notification[];
  onMarkAsRead: (id: string) => Promise<void>;
  onClearAll: () => Promise<void>;
}

export default function Notifications({
  notifications,
  onMarkAsRead,
  onClearAll,
}: NotificationsProps) {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const formatDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm" id="notifications-panel">
      <div className="flex justify-between items-center mb-5 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <div className="relative">
            <Bell className="w-5 h-5 text-slate-800" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white animate-pulse" />
            )}
          </div>
          <div>
            <h3 className="text-base font-bold font-display text-slate-900">Finance Alerts & Notifications</h3>
            <p className="text-xs text-slate-400 mt-0.5">Real-time alerts regarding budget limits and summaries.</p>
          </div>
        </div>

        {notifications.length > 0 && (
          <button
            onClick={onClearAll}
            className="flex items-center gap-1.5 px-2.5 py-1.5 hover:bg-rose-50 hover:text-rose-600 text-slate-400 rounded-xl text-xs font-semibold cursor-pointer transition-all"
            id="clear-all-notif-btn"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear All
          </button>
        )}
      </div>

      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
        {notifications.length === 0 ? (
          <div className="text-center py-12 text-slate-400" id="no-notif-state">
            <Bell className="w-8 h-8 text-slate-200 mx-auto mb-2" />
            <p className="text-xs font-semibold">All Quiet</p>
            <p className="text-[11px] mt-0.5">No new notifications or budget alerts triggered yet.</p>
          </div>
        ) : (
          notifications.map((notif) => {
            // Pick icon and color scheme based on notification type
            let containerClass = 'bg-slate-50 border-slate-200';
            let iconElement = <Info className="w-4 h-4 text-slate-500" />;
            if (notif.type === 'warning') {
              containerClass = 'bg-rose-50/55 border-rose-200 hover:bg-rose-50';
              iconElement = <AlertTriangle className="w-4 h-4 text-rose-500 animate-pulse" />;
            } else if (notif.type === 'success') {
              containerClass = 'bg-emerald-50/50 border-emerald-200 hover:bg-emerald-50';
              iconElement = <CheckCircle className="w-4 h-4 text-emerald-500" />;
            }

            return (
              <div
                key={notif.id}
                className={`p-3.5 border rounded-xl flex gap-3 transition-all relative ${containerClass} ${
                  !notif.read ? 'ring-1 ring-slate-200 shadow-sm' : 'opacity-75'
                }`}
                id={`notification-card-${notif.id}`}
              >
                <div className="shrink-0 mt-0.5">{iconElement}</div>
                <div className="flex-1 min-w-0 pr-6">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-slate-900">{notif.title}</h4>
                    {!notif.read && (
                      <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full shrink-0" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-normal">{notif.message}</p>
                  <span className="text-[9px] text-slate-400 font-medium block mt-1.5">
                    {formatDate(notif.date)}
                  </span>
                </div>

                {!notif.read && (
                  <button
                    onClick={() => onMarkAsRead(notif.id)}
                    className="absolute top-3.5 right-3.5 p-1 hover:bg-slate-200/80 hover:text-slate-700 text-slate-400 rounded-lg cursor-pointer transition-all"
                    id={`mark-read-btn-${notif.id}`}
                    title="Mark as read"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
