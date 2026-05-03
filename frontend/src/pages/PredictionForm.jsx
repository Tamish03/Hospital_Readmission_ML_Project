import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { PredictionContext } from '../App';
import { predictReadmission } from '../utils/api';

const STEPS = [
  { id: 1, title: 'Demographics', icon: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z' },
  { id: 2, title: 'Clinical Data', icon: 'M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15.3' },
  { id: 3, title: 'Hospital Info', icon: 'M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21' },
];

const initialForm = {
  age: '', gender: '', race: '',
  admission_type_id: '', discharge_disposition_id: '', admission_source_id: '',
  time_in_hospital: '', num_lab_procedures: '', num_procedures: '',
  num_medications: '', number_outpatient: '', number_emergency: '',
  number_inpatient: '', number_diagnoses: '',
  max_glu_serum: 'None', A1Cresult: 'None', insulin: 'No',
  diabetesMed: 'No', change: 'No',
};

export default function PredictionForm() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const { setPredictionResult } = useContext(PredictionContext);
  const navigate = useNavigate();

  const update = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
  };

  const validateStep = () => {
    const e = {};
    if (step === 1) {
      if (!form.age || form.age < 0 || form.age > 120) e.age = 'Age must be 0-120';
      if (!form.gender) e.gender = 'Select gender';
      if (!form.race) e.race = 'Select race';
    }
    if (step === 2) {
      if (form.num_lab_procedures === '' || form.num_lab_procedures < 0) e.num_lab_procedures = 'Required (0+)';
      if (form.num_procedures === '' || form.num_procedures < 0) e.num_procedures = 'Required (0+)';
      if (form.num_medications === '' || form.num_medications < 0) e.num_medications = 'Required (0+)';
      if (form.number_diagnoses === '' || form.number_diagnoses < 1) e.number_diagnoses = 'Required (1+)';
    }
    if (step === 3) {
      if (!form.admission_type_id || form.admission_type_id < 1) e.admission_type_id = 'Required (1-8)';
      if (!form.discharge_disposition_id || form.discharge_disposition_id < 1) e.discharge_disposition_id = 'Required (1-30)';
      if (!form.admission_source_id || form.admission_source_id < 1) e.admission_source_id = 'Required (1-26)';
      if (!form.time_in_hospital || form.time_in_hospital < 1) e.time_in_hospital = 'Required (1-14)';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleNext = () => { if (validateStep()) setStep(s => s + 1); };
  const handleBack = () => setStep(s => s - 1);

  const handleSubmit = async () => {
    if (!validateStep()) return;
    setLoading(true);
    setApiError('');
    try {
      const payload = {
        ...form,
        age: Number(form.age),
        admission_type_id: Number(form.admission_type_id),
        discharge_disposition_id: Number(form.discharge_disposition_id),
        admission_source_id: Number(form.admission_source_id),
        time_in_hospital: Number(form.time_in_hospital),
        num_lab_procedures: Number(form.num_lab_procedures),
        num_procedures: Number(form.num_procedures),
        num_medications: Number(form.num_medications),
        number_outpatient: Number(form.number_outpatient || 0),
        number_emergency: Number(form.number_emergency || 0),
        number_inpatient: Number(form.number_inpatient || 0),
        number_diagnoses: Number(form.number_diagnoses),
      };
      const res = await predictReadmission(payload);
      setPredictionResult(res.data);
      navigate('/result');
    } catch (err) {
      setApiError(err.response?.data?.error || 'Failed to connect to the API. Make sure the Flask backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const Field = ({ label, field, type = 'number', options, placeholder, hint }) => (
    <div>
      <label className="block text-sm font-medium text-gray-300 mb-1.5">
        {label}
        {hint && <span className="text-gray-500 font-normal ml-1">({hint})</span>}
      </label>
      {options ? (
        <select value={form[field]} onChange={e => update(field, e.target.value)} className="select-field">
          <option value="">Select...</option>
          {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
        </select>
      ) : (
        <input
          type={type}
          value={form[field]}
          onChange={e => update(field, type === 'number' ? e.target.value : e.target.value)}
          placeholder={placeholder}
          className="input-field"
        />
      )}
      {errors[field] && (
        <motion.p initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-red-400 text-xs mt-1">
          {errors[field]}
        </motion.p>
      )}
    </div>
  );

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center mb-10">
        <h1 className="text-3xl md:text-4xl font-bold mb-3">
          Patient <span className="gradient-text">Risk Assessment</span>
        </h1>
        <p className="text-gray-400">Enter patient clinical data to predict 30-day readmission risk.</p>
      </motion.div>

      {/* Progress Bar */}
      <div className="mb-10">
        <div className="flex items-center justify-between mb-3">
          {STEPS.map((s, i) => (
            <div key={s.id} className="flex items-center">
              <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-300 ${
                step >= s.id ? 'bg-electric-500/20 text-electric-400 border border-electric-500/30' : 'bg-white/5 text-gray-500 border border-white/5'
              }`}>
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={s.icon} />
                </svg>
                <span className="hidden sm:inline">{s.title}</span>
                <span className="sm:hidden">{s.id}</span>
              </div>
              {i < STEPS.length - 1 && (
                <div className={`w-8 md:w-16 h-0.5 mx-2 rounded-full transition-colors duration-300 ${
                  step > s.id ? 'bg-electric-500' : 'bg-white/10'
                }`} />
              )}
            </div>
          ))}
        </div>
        <div className="w-full bg-white/5 rounded-full h-1.5">
          <motion.div
            className="bg-gradient-to-r from-electric-500 to-emerald-500 h-1.5 rounded-full"
            animate={{ width: `${(step / 3) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      </div>

      {/* Form Steps */}
      <motion.div className="glass-card p-8">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.3 }}>
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <span className="w-8 h-8 bg-electric-500/20 rounded-lg flex items-center justify-center text-electric-400 text-sm font-bold">1</span>
                Patient Demographics
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Age" field="age" placeholder="e.g. 65" hint="0-120" />
                <Field label="Gender" field="gender" options={['Male', 'Female', 'Unknown/Invalid']} />
                <Field label="Race" field="race" options={['Caucasian', 'AfricanAmerican', 'Hispanic', 'Asian', 'Other', 'Unknown']} />
                <Field label="Max Glucose Serum" field="max_glu_serum" options={['None', '>200', '>300', 'Norm']} />
                <Field label="A1C Result" field="A1Cresult" options={['None', '>7', '>8', 'Norm']} />
                <Field label="Diabetes Medication" field="diabetesMed" options={['Yes', 'No']} />
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.3 }}>
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <span className="w-8 h-8 bg-electric-500/20 rounded-lg flex items-center justify-center text-electric-400 text-sm font-bold">2</span>
                Clinical & Medication Data
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Lab Procedures" field="num_lab_procedures" placeholder="e.g. 44" hint="0-132" />
                <Field label="Procedures" field="num_procedures" placeholder="e.g. 1" hint="0-6" />
                <Field label="Medications" field="num_medications" placeholder="e.g. 18" hint="0-81" />
                <Field label="Number of Diagnoses" field="number_diagnoses" placeholder="e.g. 9" hint="1-16" />
                <Field label="Insulin" field="insulin" options={['No', 'Down', 'Steady', 'Up']} />
                <Field label="Change in Medication" field="change" options={[{value:'Ch',label:'Changed'}, {value:'No',label:'No Change'}]} />
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.3 }}>
              <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
                <span className="w-8 h-8 bg-electric-500/20 rounded-lg flex items-center justify-center text-electric-400 text-sm font-bold">3</span>
                Hospital & Visit Information
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Field label="Admission Type" field="admission_type_id" placeholder="1-8" hint="1=Emergency, 2=Urgent, 3=Elective" />
                <Field label="Discharge Disposition" field="discharge_disposition_id" placeholder="1-30" hint="1=Home, 3=SNF, 6=Home Health" />
                <Field label="Admission Source" field="admission_source_id" placeholder="1-26" hint="1=Physician Referral, 7=ER" />
                <Field label="Time in Hospital" field="time_in_hospital" placeholder="e.g. 5" hint="1-14 days" />
                <Field label="Outpatient Visits" field="number_outpatient" placeholder="e.g. 0" hint="prior 1yr" />
                <Field label="Emergency Visits" field="number_emergency" placeholder="e.g. 0" hint="prior 1yr" />
                <Field label="Inpatient Visits" field="number_inpatient" placeholder="e.g. 1" hint="prior 1yr" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error message */}
        {apiError && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
            {apiError}
          </motion.div>
        )}

        {/* Navigation Buttons */}
        <div className="flex items-center justify-between mt-8 pt-6 border-t border-white/5">
          {step > 1 ? (
            <button onClick={handleBack} className="btn-secondary flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
              Back
            </button>
          ) : <div />}

          {step < 3 ? (
            <button onClick={handleNext} className="btn-primary flex items-center gap-2">
              Next
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          ) : (
            <button onClick={handleSubmit} disabled={loading} className="btn-primary flex items-center gap-2 disabled:opacity-50">
              {loading ? (
                <>
                  <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Analyzing...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0" />
                  </svg>
                  Run Prediction
                </>
              )}
            </button>
          )}
        </div>
      </motion.div>

      {/* Quick Test */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }} className="mt-6 text-center">
        <button
          onClick={() => {
            setForm({
              age: '65', gender: 'Male', race: 'Caucasian',
              admission_type_id: '1', discharge_disposition_id: '3', admission_source_id: '7',
              time_in_hospital: '7', num_lab_procedures: '52', num_procedures: '2',
              num_medications: '20', number_outpatient: '0', number_emergency: '1',
              number_inpatient: '3', number_diagnoses: '9',
              max_glu_serum: 'None', A1Cresult: '>8', insulin: 'Steady',
              diabetesMed: 'Yes', change: 'Ch',
            });
            setStep(1);
          }}
          className="text-sm text-electric-400 hover:text-electric-300 transition-colors underline underline-offset-2"
        >
          Load sample high-risk patient data
        </button>
      </motion.div>
    </div>
  );
}
