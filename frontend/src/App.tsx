import { BrowserRouter, Route, Routes } from 'react-router-dom'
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

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="leaderboards" element={<LeaderboardsPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="players/:id" element={<PlayerPage />} />
          <Route path="head-to-head" element={<HeadToHeadPickerPage />} />
          <Route path="head-to-head/:batterId/:bowlerId" element={<HeadToHeadPage />} />          <Route path="*" element={<NotFoundPage />} />
          <Route path="players" element={<BrowsePage />} />
                    <Route path="partnerships" element={<PartnershipsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}