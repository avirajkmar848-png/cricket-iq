import { BrowserRouter,Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import HomePage from './pages/HomePage'
import LeaderboardsPage from './pages/LeaderboardsPage'
import NotFoundPage from './pages/NotFoundPage'
import PlayerPage from './pages/PlayerPage'
import HeadToHeadPage from './pages/HeadToHeadPage'
import ComparePage from './pages/ComparePage'
import BrowsePage from './pages/BrowsePage'
import HeadToHeadPickerPage from './pages/HeadToHeadPickerPage'
import PartnershipsPage from './pages/PartnershipsPage'
import TeamsPage from './pages/TeamsPage'
import TeamPage from './pages/TeamPage'
import ExplorePage from './pages/ExplorePage'
import ChasePressurePage from './pages/ChasePressurePage'
import RecordsPage from './pages/RecordsPage'
import SeasonsPage from './pages/SeasonsPage'
import MatchesPage from './pages/MatchesPage'
import MatchPage from './pages/MatchPage'

export default function App() {
  return (
    <BrowserRouter>
            <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="leaderboards" element={<LeaderboardsPage />} />
          <Route path="players" element={<BrowsePage />} />
          <Route path="players/:id" element={<PlayerPage />} />
          <Route path="teams" element={<TeamsPage />} />
          <Route path="teams/:id" element={<TeamPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="head-to-head" element={<HeadToHeadPickerPage />} />
          <Route path="head-to-head/:batterId/:bowlerId" element={<HeadToHeadPage />} />
          <Route path="explore" element={<ExplorePage />} />
          <Route path="explore/partnerships" element={<PartnershipsPage />} />
          <Route path="partnerships" element={<Navigate to="/explore/partnerships" replace />} />
          <Route path="*" element={<NotFoundPage />} />
          <Route path="explore/chase-pressure" element={<ChasePressurePage />} />
          <Route path="explore/records" element={<RecordsPage />} />
          <Route path="explore/seasons" element={<SeasonsPage />} />
          <Route path="matches" element={<MatchesPage />} />
          <Route path="matches/:id" element={<MatchPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}