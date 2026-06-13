'use client';
import styles from './Toast.module.css';

export default function Toast({ text, type = 'error', onClose }) {
  return (
    <div className={`${styles.toast} ${type === 'error' ? styles.error : styles.success}`}>
      {text}
      <button className={styles.close} onClick={onClose} aria-label="Close">×</button>
    </div>
  );
}
