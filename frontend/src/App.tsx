import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import TemperaturePlayground from './pages/TemperaturePlayground';
import HallucinationLab from './pages/HallucinationLab';
import ContextWindow from './pages/ContextWindow';
import PromptSensitivity from './pages/PromptSensitivity';
import TokenVisualization from './pages/TokenVisualization';
import LearningGuide from './pages/LearningGuide';
import AgentPlayground from './pages/AgentPlayground';
import AgentGuide from './pages/AgentGuide';
import ResearchAgent from './pages/ResearchAgent';

const App: React.FC = () => {
    return (
        <BrowserRouter>
            <div className="min-h-screen">
                <Navbar />
                <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/temperature" element={<TemperaturePlayground />} />
                    <Route path="/hallucination" element={<HallucinationLab />} />
                    <Route path="/context" element={<ContextWindow />} />
                    <Route path="/prompt-sensitivity" element={<PromptSensitivity />} />
                    <Route path="/tokens" element={<TokenVisualization />} />
                    <Route path="/learning-guide" element={<LearningGuide />} />
                    <Route path="/agent" element={<AgentPlayground />} />
                    <Route path="/agent-guide" element={<AgentGuide />} />
                    <Route path="/research" element={<ResearchAgent />} />
                </Routes>
            </div>
        </BrowserRouter>
    );
};

export default App;
