import Link from 'next/link';
import styles from './not-found.module.css'; // импорт CSS-модуля
export default function NotFound() {
  return (
    <div className={styles['not-found-container']}>
      <div className={styles['not-found-content']}>
        <img
          src="/icons/free-icon-404-868843.png"
          alt="Иллюстрация потерянного пути"
          className={styles['not-found-image']}
        />
        <h1 className={styles['not-found-title']}>Страница не найдена</h1>
        <p className={styles['not-found-text']}>
          Ой! Кажется, вы свернули не туда.
        </p>
        <Link href="/" className={styles['not-found-button']}>
          Вернуться на главную
        </Link>
      </div>
    </div>
  );
}
