'use client';

import { useState, useRef, useEffect } from 'react';
import styles from './CustomSelect.module.css';

export default function CustomSelect({ id, name, value, onChange, options, placeholder, required }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // Close on outside click
  useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('touchstart', handleClick);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('touchstart', handleClick);
    };
  }, []);

  function select(val) {
    onChange({ target: { name, value: val } });
    setOpen(false);
  }

  const selectedLabel = options.find(o => o.value === value)?.label || '';

  return (
    <div className={styles.wrapper} ref={ref}>
      {/* Hidden native input for form validation */}
      <input
        type="text"
        name={name}
        value={value}
        required={required}
        readOnly
        style={{ position: 'absolute', opacity: 0, pointerEvents: 'none', width: 0, height: 0 }}
        tabIndex={-1}
      />

      {/* Trigger button */}
      <button
        type="button"
        id={id}
        className={`${styles.trigger} ${open ? styles.triggerOpen : ''} ${!value ? styles.placeholder : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span>{value ? selectedLabel : placeholder}</span>
        <svg
          className={`${styles.arrow} ${open ? styles.arrowUp : ''}`}
          viewBox="0 0 24 24" fill="none" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown list — always inside viewport */}
      {open && (
        <ul className={styles.dropdown} role="listbox">
          {options.map(opt => (
            <li
              key={opt.value}
              role="option"
              aria-selected={value === opt.value}
              className={`${styles.option} ${value === opt.value ? styles.optionSelected : ''}`}
              onMouseDown={() => select(opt.value)}
              onTouchEnd={(e) => { e.preventDefault(); select(opt.value); }}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
