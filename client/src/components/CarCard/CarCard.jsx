import React from 'react'
import ColorPicker from '../ColorPicker/ColorPicker'
import { resolveColor } from '../../utilities/colors'
import { Card, InputNumber, Button, Input, Popover, Segmented, Space } from 'antd'
import { DIVISION_OPTIONS, getDivision } from '../../utilities/data'
import { TiDelete } from 'react-icons/ti'
import { LuCar } from 'react-icons/lu'
import './carCard.css'


function DeleteButton({ removeCar, carId }) {
  return (<Button className='car-card-remove' type='text' icon={<TiDelete size={18} />} shape='circle' onClick={() => removeCar(carId)} />)
}

export default function CarCard({ car, modifyCar, removeCar, idx, confirmRemove }) {

  return (
    <Card key={idx} className='car-card' styles={{ body: { padding: 12 } }}>
      {confirmRemove ?
        (
          <Popover
            trigger='click'
            content={<div className='car-card-confirm'>
              <span>Delete car? This can not be undone.</span>
              <Button danger type='primary' onClick={() => removeCar(car.id)}>Delete</Button>
            </div>}
          >
            <Button className='car-card-remove' type='text' icon={<TiDelete size={18} />} shape='circle' />
          </Popover>
        ) : <DeleteButton removeCar={removeCar} carId={car.id} />}

      <div className='car-card-preview'>
        <LuCar size={96} color={resolveColor(car?.color) || undefined} />
      </div>
      <Space.Compact block className='car-card-row'>
        <ColorPicker style={{ width: '65%' }} value={car?.color} onChange={(value) => modifyCar(idx, 'color', value)} />
        <InputNumber style={{ width: '35%' }} prefix='#' value={car.number} onChange={(value) => modifyCar(idx, 'number', value)} />
      </Space.Compact>
      <div className='car-card-row'>
        <Input placeholder='Nickname' value={car.nickName} onChange={({ target }) => modifyCar(idx, 'nickName', target.value)} />
      </div>
      <Segmented
        block
        value={getDivision(car)}
        options={DIVISION_OPTIONS}
        onChange={(value) => modifyCar(idx, 'division', value)}
      />
    </Card>
  )
}
