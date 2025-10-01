import { useState } from 'react';
import styles from './SearchForm.module.css';

const SearchForm = ({ onSearch, isLoading }) => {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!from || !to || !date) {
      alert('Please fill in all fields.');
      return;
    }
    // In a real app, 'from' and 'to' would be station codes or IDs
    onSearch({ from, to, date });
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <input 
        type="text" 
        placeholder="From Station" 
        value={from}
        onChange={(e) => setFrom(e.target.value)}
      />
      <input 
        type="text" 
        placeholder="To Station" 
        value={to}
        onChange={(e) => setTo(e.target.value)}
      />
      <input 
        type="date" 
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Searching...' : 'Search Trains'}
      </button>
    </form>
  );
};

export default SearchForm;