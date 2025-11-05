import React from 'react';
import { TrainSearch } from '../components/search/TrainSearch';
import './SearchPage.css';

export const SearchPage = () => {
  return (
    <div className="search-page">
      <div className="page-header">
        <h1>Search & Book Trains</h1>
        <p>Find the perfect train for your journey</p>
      </div>
      <div className="search-content">
        <TrainSearch />
      </div>
    </div>
  );
};
