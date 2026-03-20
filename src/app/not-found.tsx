import Link from 'next/link';
import styles from './not-found.module.css'; 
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
           Мы ещё работаем над созданием этого компонента. Скоро он будет доступен!
        </p>
        <Link href="/" className={styles['not-found-button']}>
          Вернуться на главную
        </Link>
      </div>
    </div>
  );
}
