import React, { useState, useContext, useCallback } from 'react'
import './header.css'
import { Drawer, Button, Tabs } from 'antd'
import { Typography } from 'antd';
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PiFlagCheckeredFill } from 'react-icons/pi'
import { IoSettingsOutline } from 'react-icons/io5'
import CarCard from '../CarCard/CarCard'
import BracketContext from '../../views/Bracket/BracketContext';
import { formatEventDate } from '../../utilities/dates';

function BracketOptions() {
  const navigate = useNavigate()
  const { resetBracket } = useContext(BracketContext)

  function createNewBracket() {
    resetBracket()
    navigate('/setup')
  }

  return (
    <div>
      <Button block type='primary' size='large' onClick={() => navigate('/results')}>Present Results</Button>
      <div style={{ marginTop: '16px' }}>
        <Button onClick={createNewBracket} block size='large' >Create New Bracket</Button>
      </div>
    </div>
  )
}

function EditCars() {
  const [showNewCar, setShowNewCar] = useState(false)
  const [newCar, setNewCar] = useState({})
  const { cars, editCar, removeCar, addCar } = useContext(BracketContext)

  const modifyCar = useCallback((idx, field, value) => {
    editCar(idx, { ...cars[idx], [field]: value })
  }, [cars, editCar])

  const closeNewCar = useCallback(() => {
    setNewCar({})
    setShowNewCar(false)
  }, [])

  const updateNewCar = useCallback((_, field, value) => {
    setNewCar((c) => ({ ...c, [field]: value }))
  }, [])

  const buttonAction = useCallback(() => {
    if (showNewCar) {
      addCar(newCar)
      setNewCar(null)
      setShowNewCar(false)
    }
    else setShowNewCar(true)
  }, [addCar, newCar, showNewCar])

  return (
    <div>
      <div style={{ paddingBottom: '8px' }}>
        <Button type={showNewCar ? 'primary' : 'default'} block onClick={buttonAction}>{showNewCar ? 'Save' : 'Add New Car'}</Button>
      </div>
      {showNewCar && <CarCard car={newCar} removeCar={closeNewCar} modifyCar={updateNewCar} />}
      <div>
        {cars.map((car, idx) => <CarCard key={car.id ?? idx} {...{ car, idx, modifyCar, removeCar, confirmRemove: true }} />)}
      </div>
    </div>
  )
}

const tabItems = [
  {
    key: 1,
    label: 'Cars',
    children: <EditCars />
  },
  {
    key: 2,
    label: 'Bracket Options',
    children: <BracketOptions />
  }
]

const { Title, Text } = Typography
export default function Header() {

  const [drawerOpen, setDrawerOpen] = useState(false)
  const location = useLocation()
  const { event } = useContext(BracketContext)
  const showOptions = location.pathname === '/bracket'
  const showEvent = location.pathname !== '/' && event?.name?.trim()

  return (
    <header className='app-header'>
      <Link to='/' className='app-header-brand'>
        <PiFlagCheckeredFill size={26} />
        <Title level={4} className='app-header-title'>Pinewood Derby Manager</Title>
      </Link>
      {showEvent && (
        <div className='app-header-event'>
          <Text className='app-header-event-name' ellipsis>{event.name.trim()}</Text>
          <Text className='app-header-event-date'>{formatEventDate(event.date)}</Text>
        </div>
      )}
      {showOptions && <Button type='text' icon={<IoSettingsOutline />} onClick={() => setDrawerOpen(true)} className='app-header-button'>Options</Button>}
      <Drawer title="Options" open={drawerOpen && showOptions} onClose={() => setDrawerOpen(false)} size='300px'>
        <Tabs defaultActiveKey="1" items={tabItems} />
      </Drawer>
    </header>
  )
}
