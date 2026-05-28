import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';

// Lazy load pages for efficient chunking and faster initial load times
const LandingPage = lazy(() => import('./pages/LandingPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const AnalyzerPage = lazy(() => import('./pages/AnalyzerPage'));
const RepurposePage = lazy(() => import('./pages/RepurposePage'));
const TranscriptomicsPage = lazy(() => import('./pages/TranscriptomicsPage'));
const SemanticSearchPage = lazy(() => import('./pages/SemanticSearchPage'));
const HypothesisPage = lazy(() => import('./pages/HypothesisPage'));
const WorkspacesPage = lazy(() => import('./pages/WorkspacesPage'));
const GraphPage = lazy(() => import('./pages/GraphPage'));
const ExportsPage = lazy(() => import('./pages/ExportsPage'));
const RadarPage = lazy(() => import('./pages/RadarPage'));

const ProjectWorkspacePage = lazy(() => import('./pages/ProjectWorkspacePage'));

// A sleek glassmorphic loading spinner matching the cinematic dark theme
const PageLoader = () => (
  <div className="flex h-screen w-full items-center justify-center bg-[#07090c] text-slate-400">
    <div className="relative flex flex-col items-center gap-4">
      {/* Pulse rings */}
      <div className="h-12 w-12 rounded-full border-t-2 border-indigo-500 animate-spin" />
      <div className="text-xs tracking-widest uppercase font-mono text-indigo-400 animate-pulse">
        Initializing Workspace...
      </div>
    </div>
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Cinematic Landing Page Route */}
          <Route path="/" element={<LandingPage />} />

          {/* Nested Dashboard Workspace SaaS Panel Routes */}
          <Route element={<DashboardLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/project/:id" element={<ProjectWorkspacePage />} />
            <Route path="/analyzer" element={<AnalyzerPage />} />
            <Route path="/repurpose" element={<RepurposePage />} />
            <Route path="/transcriptomics" element={<TranscriptomicsPage />} />
            <Route path="/semantic-search" element={<SemanticSearchPage />} />
            <Route path="/radar" element={<RadarPage />} />
            <Route path="/hypothesis" element={<HypothesisPage />} />
            <Route path="/workspaces" element={<WorkspacesPage />} />
            <Route path="/graph" element={<GraphPage />} />
            <Route path="/exports" element={<ExportsPage />} />
          </Route>

          {/* Redirection fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
