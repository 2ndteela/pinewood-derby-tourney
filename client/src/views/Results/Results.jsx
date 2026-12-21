import React, { useContext, useMemo } from 'react'
import { Table, Typography, Flex, Tag } from 'antd'
import { LuCar, LuTrophy } from 'react-icons/lu'
import BracketContext from '../Bracket/BracketContext'
import { getFullCarStats, assignPlacements, DIVISIONS } from '../../utilities/data'
import { tournamentOrder } from '../../tournament'
import './Results.css'
import ResultsHeat from '../../components/ResultsHeat/ResultsHeat'

const { Text, Title } = Typography

export default function Results() {
  const { cars, heats, tournament } = useContext(BracketContext)
  const columns = [
    {
      title: 'Place',
      dataIndex: 'place',
      key: 'place',
      width: 80,
      render: (place) => <span className={`place-badge ${place <= 3 ? `place-badge-${place}` : ''}`}>{place}</span>
    },
    {
      title: 'Overall',
      dataIndex: 'overall',
      key: 'overall',
      render: (overall) => <Text type='secondary'>#{overall}</Text>
    },
    {
      title: 'Division',
      dataIndex: 'division',
      key: 'division',
      render: (division) => division === DIVISIONS.EXHIBITION
        ? <Tag color='default'>Exhibition</Tag>
        : <Tag color='blue'>Competitor</Tag>
    },
    {
      title: 'Status',
      dataIndex: 'note',
      key: 'note',
      render: (note, record) => <Text type={record.overall === 1 ? undefined : 'secondary'} strong={record.overall === 1}>{note}</Text>
    },
    {
      title: 'Car Number',
      dataIndex: 'number',
      key: 'number',
    },
    {
      title: 'Name',
      dataIndex: 'nickName',
      key: 'nickName',
    },
    {
      title: 'Heats Ran',
      dataIndex: 'heatsRunCount',
      key: 'heatsRunCount',
    },
    {
      title: '1st',
      dataIndex: 'firsts',
      key: 'firsts',
    },
    {
      title: '2nd',
      dataIndex: 'seconds',
      key: 'seconds',
    },
    {
      title: '3rd',
      dataIndex: 'thirds',
      key: 'thirds',
    },
    {
      title: '4th',
      dataIndex: 'fourths',
      key: 'fourths',
    },
    {
      title: 'Total Points',
      dataIndex: 'total',
      key: 'total',
      align: 'right',
      render: (total) => <Text strong>{total}</Text>
    }
  ]

  const fullStandings = useMemo(() => {
    const carsWithStats = cars.map((c, idx) => {
      const standingsStats = getFullCarStats(idx, heats)
      const { heatsRun } = standingsStats
      return {
        ...c,
        ...standingsStats,
        idx,
        heatsRunCount: heatsRun?.length,
        description: (
          <div style={{ display: 'flex', maxWidth: '65vw' }} >
            {
              heatsRun?.length > 0 ? heatsRun.map((h) => (
                <ResultsHeat
                  key={`heat-${h.number}`}
                  title={`Heat ${h.number}${h.label ? ` · ${h.label}` : ''}`}
                  style={{ marginRight: '8px', flex: '0 0 auto', width: '300px' }}
                  heat={h}
                  heatIndex={h.number}
                  carHighlightIndex={idx}
                />)) : null
            }
          </div>
        ),
        key: idx
      }
    })

    // Bracket and Swiss rank by their own rules; round robin and custom rank by points
    const order = tournamentOrder(tournament, heats, cars.length)
    const ordered = order
      ? order.map(({ idx, note }) => ({ ...carsWithStats[idx], note }))
      : [...carsWithStats].sort((a, b) => b.total - a.total || a.idx - b.idx)

    return assignPlacements(ordered)
  }, [cars, heats, tournament])

  const showStatus = fullStandings.some((row) => row.note)

  const remainingStandings = fullStandings

  return (
    <div className="results-container">

      <div className="table-container">
        <Table
          columns={showStatus ? columns : columns.filter((c) => c.key !== 'note')}
          dataSource={remainingStandings}
          pagination={false}
          size='middle'
          rowClassName={(record) => record.division === DIVISIONS.EXHIBITION ? 'results-row-exhibition' : ''}
          expandable={{
          expandedRowRender: record => <div style={{ margin: 0, overflowX: 'scroll' }}>{record.description}</div>,
          rowExpandable: record => record?.description
        }} />
      </div>
    </div>
  )
}