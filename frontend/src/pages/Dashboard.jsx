import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { getAnalytics } from '../utils/api';
import { CHART_COLORS, RISK_COLORS, CLUSTER_COLORS } from '../utils/constants';

const MOCK_TIMELINE = Array.from({ length: 30 }, (_, i) => ({
  day: `Day ${i + 1}`,
  probability: Math.round(20 + Math.random() * 50),
  count: Math.floor(3 + Math.random() * 12),
}));

const MOCK_RISK_DIST = [
  { name: 'High', value: 28, color: '#EF4444' },
  { name: 'Medium', value: 45, color: '#F59E0B' },
  { name: 'Low', value: 27, color: '#10B981' },
];

const MOCK_CLUSTER_DIST = [
  { name: 'High Risk Chronic', value: 22, color: '#EF4444' },
  { name: 'Moderate Risk', value: 35, color: '#F59E0B' },
  { name: 'Stable Low Risk', value: 28, color: '#10B981' },
  { name: 'Emergency Driven', value: 15, color: '#8B5CF6' },
];

const MOCK_DIAGNOSES = [
  { name: 'Diabetes Compl.', count: 2891 },
  { name: 'Heart Failure', count: 2456 },
  { name: 'COPD', count: 1823 },
  { name: 'Pneumonia', count: 1567 },
  { name: 'Renal Failure', count: 1234 },
  { name: 'Septicemia', count: 987 },
  { name: 'Stroke', count: 756 },
];

const MOCK_RECENT = Array.from({ length: 10 }, (_, i) => ({
  id: `PRD-${String(1000 + i).slice(1)}`,
  timestamp: new Date(Date.now() - i * 3600000).toISOString(),
  probability: Math.round(15 + Math.random() * 70),
  risk_level: ['Low', 'Medium', 'High'][Math.floor(Math.random() * 3)],
  cluster_label: ['High Risk Chronic', 'Moderate Risk', 'Stable Low Risk', 'Emergency Driven'][Math.floor(Math.random() * 4)],
  age: Math.floor(40 + Math.random() * 45),
  gender: Math.random() > 0.5 ? 'Male' : 'Female',
}));

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card-strong p-3 text-sm border border-white/10">
        <p className="font-medium text-gray-300 mb-1">{label}</p>
        {payload.map((p, i) => (
          <p key={i} style={{ color: p.color }} className="font-semibold">
            {p.name}: {p.value}{typeof p.value === 'number' && p.value < 100 ? '%' : ''}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const PieTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card-strong p-3 text-sm border border-white/10">
        <p className="font-semibold" style={{ color: payload[0].payload.color }}>
          {payload[0].name}: {payload[0].value}
        </p>
      </div>
    );
  }
  return null;
};

function StatCard({ title, value, subtitle, icon, color = 'electric', delay = 0 }) {
  const colorMap = {
    electric: 'from-electric-500/20 to-electric-500/5 text-electric-400 border-electric-500/20',
    emerald: 'from-emerald-500/20 to-emerald-500/5 text-emerald-400 border-emerald-500/20',
    amber: 'from-amber-500/20 to-amber-500/5 text-amber-400 border-amber-500/20',
    red: 'from-red-500/20 to-red-500/5 text-red-400 border-red-500/20',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className={`glass-card p-6 bg-gradient-to-br ${colorMap[color]} hover:scale-[1.02] transition-transform duration-300`}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-2">{title}</p>
          <p className="text-3xl font-black">{value}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
          {icon}
        </div>
      </div>
    </motion.div>
  );
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getAnalytics();
        setData(res.data);
      } catch {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const totalPredictions = data?.total_predictions || 1847;
  const highRisk = data?.high_risk_count || 523;
  const avgProb = data?.avg_probability || 38.4;
  const accuracy = (data?.model_accuracy || 0.77) * 100;

  const riskDist = data?.risk_distribution
    ? Object.entries(data.risk_distribution).map(([k, v]) => ({
        name: k, value: v, color: RISK_COLORS[k]?.hex || '#3B82F6',
      }))
    : MOCK_RISK_DIST;

  const timeline = data?.prediction_timeline?.length > 0
    ? data.prediction_timeline.map((p, i) => ({ day: `#${i+1}`, probability: p.probability }))
    : MOCK_TIMELINE;

  const recentPredictions = data?.recent_predictions?.length > 0 ? data.recent_predictions : MOCK_RECENT;

  const clusterDist = data?.cluster_distribution && Object.keys(data.cluster_distribution).length > 0
    ? Object.entries(data.cluster_distribution).map(([k, v]) => ({
        name: k, value: v, color: CLUSTER_COLORS[k] || '#3B82F6',
      }))
    : MOCK_CLUSTER_DIST;

  const diagnoses = data?.top_readmission_factors || MOCK_DIAGNOSES;

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="glass-card p-6 animate-pulse">
              <div className="h-4 bg-white/10 rounded w-20 mb-3" />
              <div className="h-8 bg-white/10 rounded w-24" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-gradient-to-br from-electric-500 to-emerald-500 rounded-xl flex items-center justify-center shadow-lg">
            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3" />
            </svg>
          </div>
          <div>
            <h1 className="text-3xl font-bold">Analytics <span className="gradient-text">Dashboard</span></h1>
            <p className="text-sm text-gray-400">Real-time prediction monitoring and clinical insights</p>
          </div>
        </div>
      </motion.div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard
          title="Total Predictions" value={totalPredictions.toLocaleString()}
          subtitle="All time" color="electric" delay={0.1}
          icon={<svg className="w-5 h-5 text-electric-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5" /></svg>}
        />
        <StatCard
          title="High Risk" value={highRisk.toLocaleString()}
          subtitle={`${((highRisk / totalPredictions) * 100).toFixed(1)}% of total`} color="red" delay={0.2}
          icon={<svg className="w-5 h-5 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126z" /></svg>}
        />
        <StatCard
          title="Avg Probability" value={`${avgProb}%`}
          subtitle="Readmission risk" color="amber" delay={0.3}
          icon={<svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18L9 11.25l4.306 4.307a11.95 11.95 0 015.814-5.519l2.74-1.22m0 0l-5.94-2.28m5.94 2.28l-2.28 5.941" /></svg>}
        />
        <StatCard
          title="Model Accuracy" value={`${accuracy}%`}
          subtitle="Ensemble" color="emerald" delay={0.4}
          icon={<svg className="w-5 h-5 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Prediction Timeline */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Prediction Timeline</h3>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={timeline}>
              <defs>
                <linearGradient id="gradProb" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="probability" stroke="#3B82F6" fill="url(#gradProb)" strokeWidth={2} name="Risk %" />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Risk Distribution */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Risk Distribution</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={riskDist} cx="50%" cy="50%" innerRadius={70} outerRadius={110} paddingAngle={4} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                {riskDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip content={<PieTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Top Diagnoses */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Top Readmission Diagnoses</h3>
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={diagnoses} layout="vertical" margin={{ left: 100 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" tick={{ fill: '#94A3B8', fontSize: 11 }} />
              <YAxis type="category" dataKey={d => d.name || d.factor} tick={{ fill: '#E2E8F0', fontSize: 11 }} width={95} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey={d => d.count} radius={[0, 6, 6, 0]} barSize={20} name="Patients">
                {diagnoses.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Cluster Distribution */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Patient Cluster Distribution</h3>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie data={clusterDist} cx="50%" cy="50%" outerRadius={110} paddingAngle={3} dataKey="value" label={({ name, percent }) => `${name.split(' ')[0]} ${(percent * 100).toFixed(0)}%`}>
                {clusterDist.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Tooltip content={<PieTooltip />} />
              <Legend
                formatter={(value, entry) => <span className="text-xs text-gray-300">{value}</span>}
                wrapperStyle={{ fontSize: 12 }}
              />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Recent Predictions Table */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="glass-card p-6">
        <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Recent Predictions</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5">
                <th className="text-left py-3 px-4 text-gray-400 font-medium">ID</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Time</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Age</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Gender</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Risk %</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Risk Level</th>
                <th className="text-left py-3 px-4 text-gray-400 font-medium">Cluster</th>
              </tr>
            </thead>
            <tbody>
              {recentPredictions.map((p, i) => (
                <motion.tr
                  key={p.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 1 + i * 0.05 }}
                  className="border-b border-white/5 hover:bg-white/[0.02] transition-colors"
                >
                  <td className="py-3 px-4 font-mono text-electric-400 text-xs">{p.id}</td>
                  <td className="py-3 px-4 text-gray-400 text-xs">
                    {new Date(p.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </td>
                  <td className="py-3 px-4">{p.age || '-'}</td>
                  <td className="py-3 px-4 text-gray-300">{p.gender || '-'}</td>
                  <td className="py-3 px-4 font-semibold">{p.probability}%</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                      p.risk_level === 'High' ? 'bg-red-500/20 text-red-400' :
                      p.risk_level === 'Medium' ? 'bg-amber-500/20 text-amber-400' :
                      'bg-emerald-500/20 text-emerald-400'
                    }`}>
                      {p.risk_level}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-gray-400">{p.cluster_label || '-'}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
