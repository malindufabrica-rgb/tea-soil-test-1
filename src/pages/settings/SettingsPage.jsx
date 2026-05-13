import { useState, useCallback, memo } from "react";
import { motion } from "framer-motion";
import { Settings, Bell, Shield, Globe, Save, User } from "lucide-react";
import AppLayout from "../../components/layout/AppLayout";
import { useAuth } from "../../contexts/AuthContext";
import toast from "react-hot-toast";

const TABS = [
  { id: "profile",       label: "Profile",       icon: User   },
  { id: "notifications", label: "Notifications", icon: Bell   },
  { id: "security",      label: "Security",      icon: Shield },
  { id: "preferences",   label: "Preferences",   icon: Globe  },
];

// ── Toggle Component ────────────────────────────────────────
const Toggle = memo(function Toggle({ checked, onChange, id }) {
  return (
    <button
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`toggle-track ${checked ? "bg-emerald-500" : "bg-white/10"}`}
    >
      <span className={`toggle-thumb ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
});

function Section({ title, children }) {
  return (
    <div className="space-y-4">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pb-2 border-b border-white/[0.07]">
        {title}
      </h3>
      {children}
    </div>
  );
}

function SettingRow({ label, description, control }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white">{label}</p>
        {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
      </div>
      {control}
    </div>
  );
}

// ── Tab Panels ───────────────────────────────────────────────
function ProfileTab({ user, userProfile }) {
  const [profile, setProfile] = useState({
    name: userProfile?.displayName || "Operator",
    email: user?.email || "",
  });

  const update = useCallback((key, val) => setProfile(p => ({ ...p, [key]: val })), []);

  return (
    <div className="space-y-6">
      <Section title="Personal Information">
        {[
          ["Display Name", "name",  "text",  "Your full name"],
          ["Email",        "email", "email", "Your email address"],
        ].map(([label, key, type, ph]) => (
          <div key={key} className="space-y-1.5">
            <label className="text-sm font-medium text-white">{label}</label>
            <input
              type={type}
              value={profile[key]}
              onChange={e => update(key, e.target.value)}
              placeholder={ph}
              className="form-input"
            />
          </div>
        ))}
      </Section>
      <Section title="Account Info">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground">Role</p>
            <p className="font-medium text-white capitalize mt-1">{userProfile?.role || "user"}</p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground">Member since</p>
            <p className="font-medium text-white mt-1">
              {userProfile?.createdAt ? new Date(userProfile.createdAt).toLocaleDateString() : "—"}
            </p>
          </div>
        </div>
      </Section>
    </div>
  );
}

function NotificationsTab() {
  const [notifs, setNotifs] = useState({
    moisture: true, temperature: true, battery: true,
    ph: false, weekly: true, email: true, push: false,
  });
  const toggle = useCallback((key) => setNotifs(p => ({ ...p, [key]: !p[key] })), []);

  return (
    <div className="space-y-6">
      <Section title="Alert Triggers">
        {[
          ["Low Moisture Alert",    "Notify when moisture drops below 30%",    "moisture"    ],
          ["High Temperature Alert","Notify when temperature exceeds 35°C",    "temperature" ],
          ["Low Battery Alert",     "Notify when battery drops below 20%",     "battery"     ],
          ["pH Out of Range",       "Notify when pH drifts outside 4.5–5.5",  "ph"          ],
        ].map(([label, desc, key]) => (
          <SettingRow key={key} label={label} description={desc}
            control={<Toggle id={`notif-${key}`} checked={notifs[key]} onChange={() => toggle(key)} />}
          />
        ))}
      </Section>
      <Section title="Delivery Channels">
        {[
          ["Email Notifications", "Receive alerts to your registered email", "email" ],
          ["Push Notifications",  "Browser push notifications",              "push"  ],
          ["Weekly Digest",       "Weekly soil health summary report",       "weekly"],
        ].map(([label, desc, key]) => (
          <SettingRow key={key} label={label} description={desc}
            control={<Toggle id={`channel-${key}`} checked={notifs[key]} onChange={() => toggle(key)} />}
          />
        ))}
      </Section>
    </div>
  );
}

function SecurityTab() {
  return (
    <div className="space-y-6">
      <Section title="Change Password">
        {["Current Password", "New Password", "Confirm New Password"].map(label => (
          <div key={label} className="space-y-1.5">
            <label className="text-sm font-medium text-white">{label}</label>
            <input type="password" placeholder="••••••••" className="form-input" />
          </div>
        ))}
      </Section>
      <Section title="Active Sessions">
        <div className="glass rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-white">Current Session</p>
              <p className="text-xs text-muted-foreground mt-0.5">Windows · Chrome · India</p>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
              Active
            </span>
          </div>
        </div>
      </Section>
    </div>
  );
}

function PreferencesTab() {
  const [prefs, setPrefs] = useState({ language: "en", units: "metric", refreshInterval: "30" });

  return (
    <div className="space-y-6">
      <Section title="Localization">
        {[
          ["Language", "language", [["en","English"],["hi","Hindi"],["es","Spanish"]]],
          ["Units",    "units",    [["metric","Metric (°C, mm)"],["imperial","Imperial (°F, in)"]]],
        ].map(([label, key, opts]) => (
          <div key={key} className="space-y-1.5">
            <label className="text-sm font-medium text-white">{label}</label>
            <select
              value={prefs[key]}
              onChange={e => setPrefs(p => ({ ...p, [key]: e.target.value }))}
              className="form-input"
            >
              {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
        ))}
      </Section>
      <Section title="Data Refresh Interval">
        <div className="space-y-1.5">
          <label className="text-sm font-medium text-white">Polling Interval</label>
          <select
            value={prefs.refreshInterval}
            onChange={e => setPrefs(p => ({ ...p, refreshInterval: e.target.value }))}
            className="form-input"
          >
            {[["10","Every 10 seconds"],["30","Every 30 seconds"],["60","Every minute"]].map(([v,l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </div>
      </Section>
    </div>
  );
}

export default function SettingsPage() {
  const { user, userProfile } = useAuth();
  const [activeTab, setActiveTab] = useState("profile");

  const handleSave = useCallback(() => {
    toast.success("Settings saved successfully");
  }, []);

  const tabContent = {
    profile:       <ProfileTab user={user} userProfile={userProfile} />,
    notifications: <NotificationsTab />,
    security:      <SecurityTab />,
    preferences:   <PreferencesTab />,
  };

  return (
    <AppLayout>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Settings className="w-5 h-5 text-muted-foreground" /> Settings
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">Manage your account and platform preferences</p>
      </motion.div>

      <div className="flex flex-col lg:flex-row gap-5">
        {/* Tab List */}
        <div className="lg:w-44 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${
                activeTab === id
                  ? "bg-emerald-500/12 text-emerald-400 border border-emerald-500/25"
                  : "text-muted-foreground hover:text-white hover:bg-white/[0.05]"
              }`}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </button>
          ))}
        </div>

        {/* Tab Content */}
        <div className="flex-1 glass-card p-5 space-y-6">
          <motion.div key={activeTab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }}>
            {tabContent[activeTab]}
          </motion.div>

          {/* Save */}
          <div className="pt-4 border-t border-white/[0.07]">
            <button onClick={handleSave} className="btn-primary">
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
