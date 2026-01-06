import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FaArrowLeft, FaCalendarAlt } from 'react-icons/fa';
import axios from 'axios';
import { baseURL } from "../../http";
import './JoinMatchSchedule.css';
import { getImageUrl } from "../../utils/imageUrl";

const JoinMatchSchedule = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [searchCode, setSearchCode] = useState('');
  const [auction, setAuction] = useState(null);
  const [fixtures, setFixtures] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (location.state?.auctionCode) {
      setSearchCode(location.state.auctionCode);
      setTimeout(() => handleSearch(location.state.auctionCode), 100);
    }
  }, [location.state]);

  const handleSearch = async (codeParam) => {
    const code = codeParam || searchCode;
    if (!code.trim()) return;

    setLoading(true);
    setError('');

    try {
      const auctionRes = await axios.get(`${baseURL}/auction/code/${code}`);
      const auctionData = auctionRes.data.auction;
      setAuction(auctionData);

      const fixtureRes = await axios.get(
        `${baseURL}/auction/${auctionData.id}/fixtures`
      );
      setFixtures(fixtureRes.data || []);
    } catch {
      setAuction(null);
      setFixtures([]);
      setError('No schedules found for this code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="JoinMatchPreview-container">
      <div className="JoinMatchPreview-header">
        <button
          className="JoinMatchPreview-back-button"
          onClick={() => navigate(-1)}
        >
          <FaArrowLeft /> Back
        </button>
        <h2 className="JoinMatchPreview-title">Join Match Schedule</h2>
      </div>

      <div className="JoinMatchPreview-search-bar">
        <label>Enter Schedule Code</label>
        <input
          type="text"
          placeholder="Enter Auction / Schedule Code"
          value={searchCode}
          onChange={(e) => setSearchCode(e.target.value.toUpperCase())}
        />
        <button onClick={() => handleSearch()}>Search</button>
      </div>

      {loading && (
        <div className="spinner-container">
          <div className="spinner"></div>
          <p>Loading match schedules...</p>
        </div>
      )}

      {error && <p className="JoinMatchPreview-error">{error}</p>}

      {!loading && auction && (
        <div className="JoinMatchPreview-auction-card">
          <img
            src={getImageUrl(auction.auction_logo, baseURL)}
            className="JoinMatchPreview-logo"
            alt="Auction Logo"
          />

          <h3>
            {auction.auction_name} ➣ Season {auction.auction_season}
          </h3>

          <p className="schedule-title">
            <FaCalendarAlt /> Match Schedules
          </p>

          {fixtures.length === 0 ? (
            <p className="no-schedule-text">
              No match schedules created for this auction yet.
            </p>
          ) : (
            <button
              className="JoinMatchPreview-enter-bar"
              onClick={() =>
                navigate('/view-match-schedule', {
                  state: { auctionId: auction.id }
                })
              }
            >
              View Schedule
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default JoinMatchSchedule;
