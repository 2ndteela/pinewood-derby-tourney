import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import './App.css'
import Header from './components/Header/Header'
import Home from './views/Home'
import Setup from './views/Setup/Setup'
import TournamentStep from './views/Setup/TournamentStep'
import CompetitorsStep from './views/Setup/CompetitorsStep'
import HeatsStep from './views/Setup/HeatsStep'
import Bracket from './views/Bracket/Bracket'
import Results from './views/Results/Results'
import { BracketProvider } from './views/Bracket/BracketProvider'

const theme = {
  token: {
    colorPrimary: '#1677FF',
    colorInfo: '#1677FF',
    colorBgLayout: '#F3F4F6',
    colorTextBase: '#1F2937',
    borderRadius: 10,
    fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  components: {
    Card: {
      colorBorderSecondary: '#E5E7EB',
      headerFontSize: 15,
    },
    Layout: {
      bodyBg: '#F3F4F6',
      siderBg: '#FFFFFF',
    },
    Table: {
      headerBg: '#F9FAFB',
      headerColor: '#6B7280',
      rowHoverBg: '#F9FAFB',
    },
  },
}

function App() {
  return (
    <ConfigProvider theme={theme}>
      <Router>
        <BracketProvider>
          <Header />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/setup" element={<Setup />}>
              <Route index element={<Navigate to="tournament" replace />} />
              <Route path="tournament" element={<TournamentStep />} />
              <Route path="competitors" element={<CompetitorsStep />} />
              <Route path="heats" element={<HeatsStep />} />
            </Route>
            <Route path="/bracket" element={<Bracket />} />
            <Route path="/results" element={<Results />} />
          </Routes>
        </BracketProvider>
      </Router>
    </ConfigProvider>
  )
}

export default App
