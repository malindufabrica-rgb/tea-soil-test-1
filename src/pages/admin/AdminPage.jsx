import { useState } from "react";
import { motion } from "framer-motion";
import { ShieldCheck, Users, Activity, AlertTriangle, BarChart3, Trash2, UserCheck, UserX, Search } from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import { MultiLineChart } from "../../components/ui/Charts";
import { formatRelativeTime } from "../../lib/utils";

const DEMO_USERS = [
  { id: "u1", name: "Admin User",     email: "admin@soilanalyzer.io",   role: "admin", status: "active",   devices: 3, lastLogin: Date.now() - 3600000   },
  { id: "u2", name: "John Farmer",    email: "john@farm.io",            role: "user",  status: "active",   devices: 2, lastLogin: Date.now() - 86400000  },
  { id: "u3", name: "Sarah Chen",     email: "sarah@agritech.com",      role: "user",  status: "active",   devices: 1, lastLogin: Date.now() - 172800000 },
  { id: "u4", name: "Mike Johnson",   email: "mike@greenfields.com",    role: "user",  status: "inactive", devices: 0, lastLogin: Date.now() - 604800000 },
];

const DEMO_LOGS = [
  { id: 1, type: "info",    message: "User admin@soilanalyzer.io logged in",          time: Date.now() - 300000  },
  { id: 2, type: "warning", message: "Device device_003 went offline",                 time: Date.now() - 900000  },
  { id: 3, type: "success", message: "OTA update completed on device_001 (v2.4.1)",   time: Date.now() - 3600000 },
  { id: 4, type: "error",   message: "Sensor read failure on device_002 (EC sensor)", time: Date.now() - 7200000 },
  { id: 5, type: "info",    message: "New user registered: sarah@agritech.com",        time: Date.now() - 86400000},
];

const logColors = { info: "text-blue-400", warning: "text-amber-400", error: "text-red-400", success: "text-emerald-400" };

function genTrafficData() {
  const now = Date.now();
  return Array.from({ length: 14 }, (_, i) => ({
    time: new Date(now - (13 - i) * 86400000).toLocaleDateString("en", { month: "short", day: "numeric" }),
    requests: Math.floor(800 + Math.random() * 400),
    errors: Math.floor(Math.random() * 30),
  }));
}

export default function AdminPage() {
  const [users, setUsers] = useState(DEMO_USERS);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("users");
  const trafficData = genTrafficData();

  const filteredUsers = users.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase())
  );

  const toggleRole = (id) => setUsers(u => u.map(x => x.id === id ? { ...x, role: x.role === "admin" ? "user" : "admin" } : x));
  const toggleStatus = (id) => setUsers(u => u.map(x => x.id === id ? { ...x, status: x.status === "active" ? "inactive" : "active" } : x));
  const deleteUser = (id) => setUsers(u => u.filter(x => x.id !== id));

  const TABS = [
    { id: "users",   label: "Users",       icon: Users    },
    { id: "logs",    label: "System Logs", icon: Activity },
    { id: "traffic", label: "API Traffic", icon: BarChart3},
  ];

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2"><ShieldCheck className="w-6 h-6 text-red-400" />Admin Panel</h1>
          <p className="text-sm text-muted-foreground">System administration and monitoring</p>
        </div>
        <span className="px-3 py-1.5 rounded-full bg-red-500/10 text-red-400 border border-red-500/20 text-xs font-bold">ADMIN</span>
      </motion.div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Users",    value: users.length,                                    color: "text-blue-400"    },
          { label: "Active Users",   value: users.filter(u => u.status === "active").length, color: "text-emerald-400" },
          { label: "Admin Users",    value: users.filter(u => u.role === "admin").length,    color: "text-red-400"     },
          { label: "System Alerts",  value: DEMO_LOGS.filter(l => l.type !== "info").length, color: "text-amber-400"   },
        ].map(({ label, value, color }, i) => (
          <motion.div key={label} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }} className="glass-card p-4 text-center">
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
            <p className="text-xs text-muted-foreground mt-1">{label}</p>
          </motion.div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 glass rounded-xl p-1 w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all ${activeTab === id ? "bg-red-500/20 text-red-400 border border-red-500/30" : "text-muted-foreground hover:text-foreground"}`}>
            <Icon className="w-3.5 h-3.5" />{label}
          </button>
        ))}
      </div>

      {/* Users Tab */}
      {activeTab === "users" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8 flex items-center gap-3">
            <div className="relative flex-1 max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search users…"
                className="w-full pl-8 pr-4 py-2 rounded-lg bg-white/5 border border-white/10 text-xs focus:outline-none focus:border-red-500/40 placeholder:text-muted-foreground" />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-white/8 text-muted-foreground">
                <tr>{["User", "Role", "Status", "Devices", "Last Login", "Actions"].map(h => <th key={h} className="px-5 py-3 text-left font-medium">{h}</th>)}</tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map(user => (
                  <tr key={user.id} className="hover:bg-white/3 transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center text-[11px] font-bold text-white">{user.name[0]}</div>
                        <div><p className="font-medium">{user.name}</p><p className="text-muted-foreground">{user.email}</p></div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${user.role === "admin" ? "bg-red-500/15 text-red-400 border-red-500/30" : "bg-white/5 text-muted-foreground border-white/10"}`}>{user.role}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${user.status === "active" ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/30" : "bg-white/5 text-muted-foreground border-white/10"}`}>{user.status}</span>
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{user.devices}</td>
                    <td className="px-5 py-3 text-muted-foreground">{formatRelativeTime(user.lastLogin)}</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => toggleRole(user.id)} title="Toggle role" className="p-1.5 rounded hover:bg-white/10 text-muted-foreground hover:text-amber-400 transition-colors">{user.role === "admin" ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}</button>
                        <button onClick={() => toggleStatus(user.id)} title="Toggle status" className="p-1.5 rounded hover:bg-white/10 text-muted-foreground hover:text-cyan-400 transition-colors"><Activity className="w-3.5 h-3.5" /></button>
                        <button onClick={() => deleteUser(user.id)} title="Delete" className="p-1.5 rounded hover:bg-white/10 text-muted-foreground hover:text-red-400 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      )}

      {/* Logs Tab */}
      {activeTab === "logs" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
          <div className="px-5 py-4 border-b border-white/8"><h3 className="font-semibold text-sm">System Event Logs</h3></div>
          <div className="divide-y divide-white/5">
            {DEMO_LOGS.map(log => (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3 hover:bg-white/3 transition-colors">
                <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${log.type === "error" ? "bg-red-400" : log.type === "warning" ? "bg-amber-400" : log.type === "success" ? "bg-emerald-400" : "bg-blue-400"}`} />
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-medium ${logColors[log.type]}`}>[{log.type.toUpperCase()}]</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{log.message}</p>
                </div>
                <span className="text-[10px] text-muted-foreground flex-shrink-0">{formatRelativeTime(log.time)}</span>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Traffic Tab */}
      {activeTab === "traffic" && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="chart-container">
          <h3 className="font-semibold text-sm mb-1">API Traffic (14 days)</h3>
          <p className="text-xs text-muted-foreground mb-4">Requests & Error distribution</p>
          <MultiLineChart data={trafficData} height={280}
            lines={[{ key: "requests", name: "Requests" }, { key: "errors", name: "Errors" }]} />
        </motion.div>
      )}
    </AppLayout>
  );
}
