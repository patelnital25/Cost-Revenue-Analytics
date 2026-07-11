import { Routes, Route } from 'react-router-dom';
import { FilterProvider } from './state/FilterContext';
import { Layout } from './components/layout/Layout';
import Home from './pages/Home';
import ReportPage from './pages/ReportPage';
import Glossary from './pages/Glossary';
import DashboardView from './pages/DashboardView';
import NewDashboard from './pages/NewDashboard';

export default function App() {
  return (
    <FilterProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/reports/:reportId" element={<ReportPage />} />
          <Route path="/dashboards/new" element={<NewDashboard />} />
          <Route path="/dashboards/:id" element={<DashboardView />} />
          <Route path="/glossary" element={<Glossary />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </FilterProvider>
  );
}
