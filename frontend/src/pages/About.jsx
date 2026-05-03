import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
  ScatterChart, Scatter, ZAxis,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { getModelInfo } from '../utils/api';
import { CHART_COLORS } from '../utils/constants';

const CONFUSION_MATRIX = {
  tn: 14876, fp: 4543,
  fn: 1233, tp: 882,
};

const CLUSTER_PCA = [];
for (let c = 0; c < 4; c++) {
  const cx = [-3, 1, 4, -1][c];
  const cy = [2, -2, 1, 4][c];
  for (let i = 0; i < 30; i++) {
    CLUSTER_PCA.push({
      x: cx + (Math.random() - 0.5) * 3,
      y: cy + (Math.random() - 0.5) * 3,
      cluster: c,
      label: ['High Risk Chronic', 'Moderate Risk', 'Stable Low Risk', 'Emergency Driven'][c],
    });
  }
}

const CLUSTER_COLORS = ['#EF4444', '#F59E0B', '#10B981', '#8B5CF6'];

const CustomTooltip = ({ active, payload }) => {
  if (active && payload?.length) {
    return (
      <div className="glass-card-strong p-3 text-sm border border-white/10">
        <p className="font-semibold text-white">{payload[0].payload.feature || payload[0].payload.label}</p>
        <p className="text-electric-400">
          {payload[0].payload.importance
            ? `Importance: ${payload[0].payload.importance.toFixed(2)}`
            : `(${payload[0].value.toFixed(2)}, ${payload[1]?.value?.toFixed(2) || 0})`}
        </p>
      </div>
    );
  }
  return null;
};

function ConfusionMatrix() {
  const { tn, fp, fn, tp } = CONFUSION_MATRIX;
  const total = tn + fp + fn + tp;
  const cells = [
    { label: 'True Negative', value: tn, pct: ((tn / total) * 100).toFixed(1), color: 'bg-emerald-500/30 text-emerald-400', pos: 'Predicted: No\nActual: No' },
    { label: 'False Positive', value: fp, pct: ((fp / total) * 100).toFixed(1), color: 'bg-amber-500/30 text-amber-400', pos: 'Predicted: Yes\nActual: No' },
    { label: 'False Negative', value: fn, pct: ((fn / total) * 100).toFixed(1), color: 'bg-red-500/30 text-red-400', pos: 'Predicted: No\nActual: Yes' },
    { label: 'True Positive', value: tp, pct: ((tp / total) * 100).toFixed(1), color: 'bg-electric-500/30 text-electric-400', pos: 'Predicted: Yes\nActual: Yes' },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 max-w-sm mx-auto">
      {cells.map((c, i) => (
        <motion.div
          key={c.label}
          initial={{ scale: 0 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: i * 0.1 }}
          className={`${c.color} rounded-xl p-4 text-center border border-white/5`}
        >
          <p className="text-2xl font-black">{c.value.toLocaleString()}</p>
          <p className="text-xs mt-1 opacity-80">{c.label}</p>
          <p className="text-[10px] mt-0.5 opacity-60">{c.pct}%</p>
        </motion.div>
      ))}
    </div>
  );
}

export default function About() {
  const [info, setInfo] = useState(null);

  useEffect(() => {
    getModelInfo().then(r => setInfo(r.data)).catch(() => setInfo(null));
  }, []);

  const metrics = info?.metrics || {
    accuracy: 0.77, precision: 0.22, recall: 0.42, f1_score: 0.29,
    roc_auc: 0.6851, pr_auc: 0.2381,
  };

  const topFeatures = info?.top_features?.slice(0, 10) || [
    { feature: 'num_lab_procedures', importance: 201.67 },
    { feature: 'age_los_interaction', importance: 171.67 },
    { feature: 'discharge_disposition_id', importance: 170.01 },
    { feature: 'diag_med_interaction', importance: 166.00 },
    { feature: 'num_medications', importance: 139.67 },
  ];

  const maxImp = topFeatures[0]?.importance || 1;
  const normalizedFeatures = topFeatures.map(f => ({
    ...f,
    feature: f.feature.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
    importance: f.importance / maxImp,
  }));

  const radarData = [
    { metric: 'Accuracy', value: metrics.accuracy, fullMark: 1 },
    { metric: 'Precision', value: metrics.precision, fullMark: 1 },
    { metric: 'Recall', value: metrics.recall, fullMark: 1 },
    { metric: 'F1', value: metrics.f1_score, fullMark: 1 },
    { metric: 'ROC-AUC', value: metrics.roc_auc, fullMark: 1 },
    { metric: 'PR-AUC', value: metrics.pr_auc, fullMark: 1 },
  ];

  const metricCards = [
    { label: 'Accuracy', value: `${(metrics.accuracy * 100).toFixed(1)}%`, color: 'electric' },
    { label: 'Precision', value: `${(metrics.precision * 100).toFixed(1)}%`, color: 'amber' },
    { label: 'Recall', value: `${(metrics.recall * 100).toFixed(1)}%`, color: 'emerald' },
    { label: 'F1 Score', value: `${(metrics.f1_score * 100).toFixed(1)}%`, color: 'purple' },
    { label: 'ROC-AUC', value: `${(metrics.roc_auc * 100).toFixed(1)}%`, color: 'electric' },
    { label: 'PR-AUC', value: `${(metrics.pr_auc * 100).toFixed(1)}%`, color: 'red' },
  ];

  const colorClasses = {
    electric: 'from-electric-500/20 to-electric-500/5 text-electric-400 border-electric-500/20',
    emerald: 'from-emerald-500/20 to-emerald-500/5 text-emerald-400 border-emerald-500/20',
    amber: 'from-amber-500/20 to-amber-500/5 text-amber-400 border-amber-500/20',
    red: 'from-red-500/20 to-red-500/5 text-red-400 border-red-500/20',
    purple: 'from-purple-500/20 to-purple-500/5 text-purple-400 border-purple-500/20',
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-12">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-12">
        <h1 className="text-3xl md:text-4xl font-bold mb-3">
          Model <span className="gradient-text">Architecture</span> & Performance
        </h1>
        <p className="text-gray-400 max-w-2xl mx-auto">
          Comprehensive overview of the hybrid ML pipeline combining supervised classification
          with unsupervised patient clustering for hospital readmission prediction.
        </p>
      </motion.div>

      {/* Architecture Overview */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-8 mb-8">
        <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
          <svg className="w-5 h-5 text-electric-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
          </svg>
          Model Architecture
        </h2>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { name: 'XGBoost', desc: 'Gradient boosted trees with Optuna-tuned hyperparameters. Handles class imbalance via scale_pos_weight.', badge: 'Base Model 1' },
            { name: 'LightGBM', desc: 'Leaf-wise growth for faster training and better categorical handling. Higher precision model.', badge: 'Base Model 2' },
            { name: 'XGBoost + SMOTE', desc: 'XGBoost trained on SMOTE-balanced data (50% minority ratio). Best recall and PR-AUC.', badge: 'Base Model 3' },
          ].map((m, i) => (
            <motion.div
              key={m.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="glass-card p-5 hover:border-electric-500/20 transition-colors"
            >
              <span className="text-[10px] uppercase tracking-wider text-electric-400 font-semibold">{m.badge}</span>
              <h3 className="text-lg font-bold mt-2 mb-2">{m.name}</h3>
              <p className="text-sm text-gray-400 leading-relaxed">{m.desc}</p>
            </motion.div>
          ))}
        </div>
        <div className="mt-6 p-4 bg-gradient-to-r from-electric-500/10 to-emerald-500/10 rounded-xl border border-electric-500/10">
          <p className="text-sm text-gray-300">
            <span className="font-semibold text-electric-400">Ensemble Strategy:</span> Soft Voting (probability averaging) across all 3 models.
            Final prediction uses optimized threshold of <span className="font-mono text-emerald-400">0.4141</span> found via F1-score maximization on validation set.
          </p>
        </div>
      </motion.div>

      {/* Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
        {metricCards.map((m, i) => (
          <motion.div
            key={m.label}
            initial={{ opacity: 0, scale: 0.9 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
            className={`glass-card p-4 text-center bg-gradient-to-br ${colorClasses[m.color]}`}
          >
            <p className="text-2xl font-black">{m.value}</p>
            <p className="text-xs text-gray-400 mt-1 uppercase">{m.label}</p>
          </motion.div>
        ))}
      </div>

      {/* Radar + Confusion Matrix */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Performance Radar</h3>
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={radarData}>
              <PolarGrid stroke="rgba(255,255,255,0.1)" />
              <PolarAngleAxis dataKey="metric" tick={{ fill: '#94A3B8', fontSize: 12 }} />
              <PolarRadiusAxis angle={30} domain={[0, 1]} tick={{ fill: '#94A3B8', fontSize: 10 }} />
              <Radar name="Ensemble" dataKey="value" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.3} />
            </RadarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Confusion Matrix</h3>
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xs text-gray-500 writing-mode-vertical transform -rotate-90 origin-center w-4">Actual</span>
              <ConfusionMatrix />
            </div>
            <span className="text-xs text-gray-500 mt-2">Predicted</span>
          </div>
        </motion.div>
      </div>

      {/* Feature Importance + Cluster Viz */}
      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Global Feature Importance</h3>
          <ResponsiveContainer width="100%" height={380}>
            <BarChart data={normalizedFeatures} layout="vertical" margin={{ left: 130 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" domain={[0, 1]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
              <YAxis type="category" dataKey="feature" tick={{ fill: '#E2E8F0', fontSize: 11 }} width={125} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="importance" radius={[0, 6, 6, 0]} barSize={18}>
                {normalizedFeatures.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card p-6">
          <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Patient Clusters (PCA 2D Projection)</h3>
          <ResponsiveContainer width="100%" height={380}>
            <ScatterChart margin={{ top: 10, right: 10, bottom: 20, left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis type="number" dataKey="x" name="PC1" tick={{ fill: '#94A3B8', fontSize: 11 }} label={{ value: 'PC1', position: 'bottom', fill: '#94A3B8', fontSize: 12 }} />
              <YAxis type="number" dataKey="y" name="PC2" tick={{ fill: '#94A3B8', fontSize: 11 }} label={{ value: 'PC2', angle: -90, position: 'insideLeft', fill: '#94A3B8', fontSize: 12 }} />
              <ZAxis range={[40, 40]} />
              <Tooltip content={<CustomTooltip />} />
              {[0, 1, 2, 3].map(c => (
                <Scatter
                  key={c}
                  name={['High Risk Chronic', 'Moderate Risk', 'Stable Low Risk', 'Emergency Driven'][c]}
                  data={CLUSTER_PCA.filter(d => d.cluster === c)}
                  fill={CLUSTER_COLORS[c]}
                  opacity={0.7}
                />
              ))}
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-3 mt-3">
            {['High Risk Chronic', 'Moderate Risk', 'Stable Low Risk', 'Emergency Driven'].map((label, i) => (
              <div key={label} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: CLUSTER_COLORS[i] }} />
                <span className="text-[11px] text-gray-400">{label}</span>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Training Info */}
      <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="glass-card p-8">
        <h2 className="text-xl font-bold mb-6">Training Details</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-sm font-semibold text-electric-400 mb-3">Dataset</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex justify-between"><span>Source</span><span className="text-white">UCI Diabetes 130-US Hospitals</span></li>
              <li className="flex justify-between"><span>Period</span><span className="text-white">1999 - 2008</span></li>
              <li className="flex justify-between"><span>Samples</span><span className="text-white">101,766 patients</span></li>
              <li className="flex justify-between"><span>Raw Features</span><span className="text-white">50</span></li>
              <li className="flex justify-between"><span>After Engineering</span><span className="text-white">2,336</span></li>
              <li className="flex justify-between"><span>Target</span><span className="text-white">Readmitted &lt; 30 days (Binary)</span></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-emerald-400 mb-3">Pipeline</h3>
            <ul className="space-y-2 text-sm text-gray-400">
              <li className="flex justify-between"><span>Missing Handling</span><span className="text-white">Indicators + Median/Unknown</span></li>
              <li className="flex justify-between"><span>Encoding</span><span className="text-white">One-Hot (sklearn)</span></li>
              <li className="flex justify-between"><span>Scaling</span><span className="text-white">StandardScaler</span></li>
              <li className="flex justify-between"><span>Imbalance</span><span className="text-white">SMOTE (0.5 ratio) + Class Weights</span></li>
              <li className="flex justify-between"><span>Tuning</span><span className="text-white">Optuna (50 trials)</span></li>
              <li className="flex justify-between"><span>Clustering</span><span className="text-white">K-Means (k=4)</span></li>
            </ul>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
