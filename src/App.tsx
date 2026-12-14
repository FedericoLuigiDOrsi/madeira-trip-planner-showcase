import { HashRouter, Route, Routes } from 'react-router-dom';
import Join from './screens/Join';
import Onboarding from './screens/Onboarding';
import Profile from './screens/Profile';
import Swipe from './screens/Swipe';
import Lobby from './screens/Lobby';
import Plan from './screens/Plan';
import MapScreen from './screens/Map';
import Share from './screens/Share';
import Hiking from './screens/Hiking';

export default function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<Join />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/swipe" element={<Swipe />} />
        <Route path="/lobby" element={<Lobby />} />
        <Route path="/plan" element={<Plan />} />
        <Route path="/map" element={<MapScreen />} />
        <Route path="/hiking" element={<Hiking />} />
        <Route path="/share/:inviteCode" element={<Share />} />
      </Routes>
    </HashRouter>
  );
}
