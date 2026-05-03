import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useState, createContext } from 'react';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import PredictionForm from './pages/PredictionForm';
import ResultCard from './pages/ResultCard';
import Dashboard from './pages/Dashboard';
import About from './pages/About';
import './index.css';

export const ThemeContext = createContext();
export const PredictionContext = createContext();

function App() {
  const [darkMode, setDarkMode] = useState(true);
  const [predictionResult, setPredictionResult] = useState(null);

  return (
    <ThemeContext.Provider value={{ darkMode, setDarkMode }}>
      <PredictionContext.Provider value={{ predictionResult, setPredictionResult }}>
        <div className={darkMode ? 'dark' : 'light'}>
          <div className="min-h-screen bg-navy-900 text-white transition-colors duration-500">
            <Router>
              <Navbar />
              <main>
                <Routes>
                  <Route path="/" element={<Landing />} />
                  <Route path="/predict" element={<PredictionForm />} />
                  <Route path="/result" element={<ResultCard />} />
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/about" element={<About />} />
                </Routes>
              </main>
              {/* Footer */}
              <footer className="border-t border-white/5 py-8 mt-20">
                <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-br from-electric-500 to-emerald-500 rounded-lg flex items-center justify-center text-sm font-bold">M</div>
                    <span className="text-sm text-gray-400">MediRisk AI &copy; {new Date().getFullYear()}</span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Hospital Readmission Prediction System &middot; Built with XGBoost + LightGBM + React
                  </p>
                  <div className="flex gap-4">
                    <a href="https://github.com" className="text-gray-400 hover:text-electric-400 transition-colors text-sm">GitHub</a>
                    <a href="https://huggingface.co" className="text-gray-400 hover:text-electric-400 transition-colors text-sm">HuggingFace</a>
                  </div>
                </div>
              </footer>
            </Router>
          </div>
        </div>
      </PredictionContext.Provider>
    </ThemeContext.Provider>
  );
}

export default App;
