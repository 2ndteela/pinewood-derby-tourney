import { Button, Typography } from 'antd'
import React, { useCallback, useContext } from 'react'
import { IoAddSharp } from 'react-icons/io5'
import CarCard from '../../components/CarCard/CarCard'
import BracketContext from '../Bracket/BracketContext'

const { Title, Text } = Typography

export default function CompetitorsStep() {
  const { cars, addCar, editCar, removeCar } = useContext(BracketContext)

  const modifyCar = useCallback((idx, field, value) => {
    editCar(idx, { ...cars[idx], [field]: value })
  }, [cars, editCar])

  return (
    <>
      <div className='section-header'>
        <div>
          <Title level={2} className='page-title'>Competitors</Title>
          <Text className='section-subtitle'>{cars.length} registered</Text>
        </div>
        <Button size='large' type='primary' icon={<IoAddSharp />} onClick={() => addCar()}>Add Car</Button>
      </div>
      <div className='racers'>
        {cars.map((car, idx) => (<CarCard key={car.id ?? idx} {...{ car, idx, modifyCar, removeCar }} />))}
      </div>
    </>
  )
}
