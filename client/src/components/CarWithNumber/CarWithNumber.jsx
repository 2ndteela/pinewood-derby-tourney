import React from 'react'
import { colorClassByHex, isDarkColor } from '../../utilities/colors'
import { IoMdCar } from 'react-icons/io'

export default function CarWithNumber({ car }) {
  const colorClass = colorClassByHex[car?.color?.toLowerCase?.()] || 'heat-car-number-color-default'
  console.log('color', car)
  const carStyle = {
    position: 'absolute',
    top: '32px',
    left: '12px',
    color: isDarkColor(car.color) ? '#FFF' : '#000',
    width: '48px',
    textAlign: 'center',
    fontWeight: 'bold'
  }

  return (
    <div style={{ position: 'relative', marginBottom: '-16px' }} >
      <IoMdCar color={car.color} size={72} />
      <span className={colorClass} style={carStyle} >{car.number}</span>
    </div>
  )
}
