import { Button, Popover } from 'antd'
import React, { useState } from 'react'
import { IoCheckmark, IoChevronDown } from 'react-icons/io5'
import { COLOR_FAMILIES, colorLabel, isDarkColor, resolveColor } from '../../utilities/colors'
import './colorPicker.css'

function Swatch({ shade, selected, onPick }) {
  return (
    <button
      type='button'
      className={`color-swatch ${selected ? 'color-swatch-selected' : ''}`}
      style={{ '--swatch': shade.value }}
      title={shade.label}
      aria-label={shade.label}
      aria-pressed={selected}
      onClick={() => onPick(shade.value)}
    >
      {selected && <IoCheckmark className={isDarkColor(shade.value) ? 'color-swatch-check-light' : 'color-swatch-check-dark'} />}
    </button>
  )
}

// One column per color family, lightest shade on top.
function Palette({ value, onPick }) {
  const selected = resolveColor(value)?.toLowerCase()
  return (
    <div className='color-palette' role='group' aria-label='Car color'>
      {COLOR_FAMILIES.map((family) => (
        <div key={family.name} className='color-palette-family'>
          {family.shades.map((shade) => (
            <Swatch key={shade.value} shade={shade} selected={shade.value.toLowerCase() === selected} onPick={onPick} />
          ))}
        </div>
      ))}
    </div>
  )
}

/** Button showing the current color; opens a popover grid of swatches. */
export default function ColorPicker({ value, onChange, placeholder = 'Car color', className, style }) {
  const [open, setOpen] = useState(false)
  const hex = resolveColor(value)
  const label = colorLabel(value) || (hex ? hex.toUpperCase() : null)

  const pick = (color) => {
    onChange?.(color)
    setOpen(false)
  }

  return (
    <Popover
      trigger='click'
      placement='bottomLeft'
      open={open}
      onOpenChange={setOpen}
      content={<Palette value={value} onPick={pick} />}
    >
      <Button className={`color-picker-trigger ${className || ''}`} style={style}>
        <span className='color-picker-current' style={{ '--swatch': hex || 'transparent' }} data-empty={!hex} />
        <span className={`color-picker-label ${label ? '' : 'color-picker-placeholder'}`}>{label || placeholder}</span>
        <IoChevronDown className='color-picker-caret' />
      </Button>
    </Popover>
  )
}
