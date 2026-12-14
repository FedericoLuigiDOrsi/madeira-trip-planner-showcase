import { HashRouter, Routes, Route } from 'react-router-dom';
import { AppShell } from './ui/AppShell';
import Explore from './screens/Explore';
import Planner from './screens/Planner';

export default function App() {
  return (
    <HashRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<Explore />} />
          <Route path="/plan" element={<Planner />} />
        </Routes>
      </AppShell>
    </HashRouter>
  );
}
