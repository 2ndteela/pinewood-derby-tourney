import React from 'react'
import { Typography } from 'antd'

const { Text } = Typography

export default function Field({ label, children, hint }) {
  return (
    <div className='tournament-field'>
      <Text strong className='tournament-field-label'>{label}</Text>
      {children}
      {hint && <Text type='secondary' className='tournament-field-hint'>{hint}</Text>}
    </div>
  )
}
