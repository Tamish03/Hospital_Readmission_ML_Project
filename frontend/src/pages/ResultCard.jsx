import { useContext, useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { PredictionContext } from '../App';
import { RISK_COLORS, CHART_COLORS } from '../utils/constants';

function AnimatedGauge({ value, size = 200 }) {
  const [animVal, setAnimVal] = useState(0);
  const radius = (size - 20) / 2;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const timer = setTimeout(() => setAnimVal(value), 300);
    return () => clearTimeout(timer);
  }, [value]);

  const offset = circumference - (animVal / 100) * circumference;
  const color = value > 60 ? '#EF4444' : value > 30 ? '#F59E0B' : '#10B981';

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size/2} cy={size/2} r={radius} stroke="rgba(255,255,255,0.05)" strokeWidth="12" fill="none" />
        <circle
          cx={size/2} cy={size/2} r={radius} stroke={color} strokeWidth="12" fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 1.5s ease-out, stroke 0.5s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className="text-4xl font-black"
          style={{ color }}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.5, type: 'spring' }}
        >
          {animVal.toFixed(1)}%
        </motion.span>
        <span className="text-xs text-gray-400 mt-1">Readmission Risk</span>
      </div>
    </div>
  );
}

function RiskBadge({ level }) {
  const colors = RISK_COLORS[level] || RISK_COLORS.Low;
  return (
    <motion.div
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 0.8, type: 'spring' }}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full ${colors.bg} ${colors.text} border ${colors.border} text-lg font-bold pulse-risk`}
    >
      <div className="w-3 h-3 rounded-full animate-pulse" style={{ backgroundColor: colors.hex }} />
      {level.toUpperCase()} RISK
    </motion.div>
  );
}

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card-strong p-3 text-sm">
        <p className="font-semibold text-white">{payload[0].payload.feature}</p>
        <p className="text-electric-400">{(payload[0].value * 100).toFixed(1)}% importance</p>
      </div>
    );
  }
  return null;
};

export default function ResultCard() {
  const { predictionResult } = useContext(PredictionContext);
  const navigate = useNavigate();
  const resultRef = useRef(null);

  if (!predictionResult) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="glass-card p-12">
          <svg className="w-16 h-16 text-gray-600 mx-auto mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0" />
          </svg>
          <h2 className="text-xl font-semibold text-gray-400 mb-2">No Prediction Yet</h2>
          <p className="text-gray-500 mb-6">Submit patient data to see results.</p>
          <Link to="/predict" className="btn-primary">Go to Prediction Form</Link>
        </div>
      </div>
    );
  }

  const r = predictionResult;

  const handleExportPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;
      const canvas = await html2canvas(resultRef.current, {
        backgroundColor: '#0F172A',
        scale: 2,
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const width = pdf.internal.pageSize.getWidth();
      const height = (canvas.height * width) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, width, height);
      pdf.save(`MediRisk_Report_${r.prediction_id}.pdf`);
    } catch (e) {
      console.error('PDF export failed:', e);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-12">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-8">
        <h1 className="text-3xl font-bold mb-2">Prediction <span className="gradient-text">Results</span></h1>
        <p className="text-gray-400 text-sm">ID: {r.prediction_id} &middot; {new Date(r.timestamp).toLocaleString()}</p>
      </motion.div>

      <div ref={resultRef} className="space-y-6">
        {/* Main Result Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.2 }}
          className="glass-card-strong p-8 glow-border text-center"
        >
          <AnimatedGauge value={r.readmission_probability} size={220} />
          <div className="mt-6">
            <RiskBadge level={r.risk_level} />
          </div>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2 }}
            className="mt-4 text-lg font-semibold"
          >
            {r.binary_prediction}
          </motion.p>
          <p className="text-gray-400 text-sm mt-1">
            Confidence: {r.confidence}% &middot; Threshold: {r.threshold_used}%
          </p>
        </motion.div>

        {/* Model Probabilities */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="grid grid-cols-3 gap-4">
          {Object.entries(r.model_probabilities).map(([name, prob]) => (
            <div key={name} className="glass-card p-4 text-center">
              <p className="text-xs text-gray-400 uppercase mb-1">{name}</p>
              <p className="text-2xl font-bold" style={{ color: prob > 50 ? '#EF4444' : prob > 30 ? '#F59E0B' : '#10B981' }}>
                {prob}%
              </p>
            </div>
          ))}
        </motion.div>

        {/* Cluster & Recommendation */}
        <div className="grid md:grid-cols-2 gap-6">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }} className="glass-card p-6">
            <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Patient Cluster</h3>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
                <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-lg">{r.cluster_label}</p>
                <p className="text-xs text-gray-400">Cluster {r.cluster_id}</p>
              </div>
            </div>
            <p className="text-sm text-gray-400 leading-relaxed">{r.cluster_description}</p>
          </motion.div>

          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.7 }} className="glass-card p-6">
            <h3 className="text-sm font-semibold text-gray-400 uppercase mb-3">Clinical Recommendation</h3>
            <p className="text-sm text-gray-300 leading-relaxed">{r.recommendation}</p>
          </motion.div>
        </div>

        {/* Feature Importance Chart */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase mb-4">Top Feature Importances</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={r.top_features} layout="vertical" margin={{ left: 120 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" domain={[0, 1]} tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <YAxis type="category" dataKey="feature" tick={{ fill: '#E2E8F0', fontSize: 12 }} width={110} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="importance" radius={[0, 6, 6, 0]} barSize={24}>
                {r.top_features.map((_, i) => (
                  <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>
      </div>

      {/* Actions */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="flex flex-wrap items-center justify-center gap-4 mt-8">
        <button onClick={handleExportPDF} className="btn-secondary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Export as PDF
        </button>
        <Link to="/predict" className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          New Prediction
        </Link>
        <Link to="/dashboard" className="btn-secondary flex items-center gap-2">View Dashboard</Link>
      </motion.div>
    </div>
  );
}
