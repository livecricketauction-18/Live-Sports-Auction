import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { baseURL } from "../../http";
import './My Auction.css';
import { FaEdit, FaTrash, FaCalendarAlt, FaArrowLeft } from 'react-icons/fa';
import { IoIosPeople } from "react-icons/io";
import { BsMicrosoftTeams } from "react-icons/bs";
import { useNavigate } from 'react-router-dom';
import { customAlert } from "../SweetAlertCommon/Custom";
import { formatIndianNumber } from '../numberFormatter';
import { AuthContext } from '../../contexts/AuthContext';
import { getImageUrl } from "../../utils/imageUrl";

const MyAuction = () => {
  const [auctions, setAuctions] = useState([]);
  const [searchField, setSearchField] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const { user, loading } = useContext(AuthContext);
  const navigate = useNavigate();
  const [auctionsLoading, setAuctionsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    if (user && !loading) {
      fetchAuctions();
    } else if (!user && !loading) {
      customAlert('Please Log In', 'You must be logged in to view your auctions.', 'error');
      navigate(`/dashboard`);
    }
  }, [user, loading]);

  const fetchAuctions = async () => {
    const token = localStorage.getItem('token');
    setAuctionsLoading(true);
    try {
      const response = await axios.get(`${baseURL}/my-auctions`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      setAuctions(response.data.auctions || []);
    } catch (error) {
      console.error('Fetch auctions error:', error.response?.data || error);
      customAlert('Error', 'Failed to fetch auctions.', 'error');
    } finally {
      setAuctionsLoading(false);
    }
  };

  const handleDelete = async (auctionId) => {
    if (deletingId) return; // prevent multiple deletes

    const result = await customAlert(
      "Delete Auction?",
      "This action cannot be undone. All teams & players under this auction will be removed.",
      "warning",
      true // confirm dialog
    );

    if (!result?.isConfirmed) return;

    const token = localStorage.getItem("token");
    setDeletingId(auctionId);

    try {
      await axios.delete(`${baseURL}/delete-auction/${auctionId}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      await customAlert("Deleted!", "Auction deleted successfully.", "success");
      await fetchAuctions();
    } catch (error) {
      console.error("Delete auction error:", error.response?.data || error);
      const message =
        error.response?.data?.message || "Failed to delete auction.";
      customAlert("Error", message, "error");
    } finally {
      setDeletingId(null);
    }
  };


  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleFieldChange = (e) => {
    setSearchField(e.target.value);
    setSearchQuery('');
  };

  const filteredAuctions = auctions.filter((auction) => {
    if (!searchField) return true;
    const value = auction[searchField]?.toString().toLowerCase();
    return value && value.includes(searchQuery.toLowerCase());
  });

  if (auctionsLoading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading Auctions...</p>
      </div>
    );
  }
  return (
    <div className="MyAuction-container">
      <div className="MyAuction-header">
        <button className="MyAuction-back-btn" onClick={() => navigate("/dashboard")}>
          <FaArrowLeft /> Back
        </button>
        <h1 className="MyAuction-title">My Auctions</h1>
      </div>

      <div className="MyAuction-filter-bar">
        <select
          value={searchField}
          onChange={handleFieldChange}
          className="MyAuction-select-bar"
        >
          <option value="" disabled>Select Category ↓</option>
          <option value="auction_name">Auction Name</option>
          <option value="auction_date">Auction Date</option>
          <option value="auction_time">Auction Time</option>
          <option value="points_per_team">Points Per Team</option>
          <option value="base_bid">Base Bid</option>
          <option value="bid_increase_by">Bid Increase</option>
          <option value="max_players_per_team">Max Players Per Team</option>
        </select>
        <input
          type="text"
          placeholder="Search..."
          className="MyAuction-search-bar"
          value={searchQuery}
          onChange={handleSearchChange}
          disabled={!searchField}
        />
      </div>

      <div className="MyAuction-list">
        {filteredAuctions.length === 0 ? (
          <p>No auctions found. Please add an auction.</p>
        ) : (
          filteredAuctions.map((auction) => (
            <div key={auction.id} className="MyAuction-card">
              <div className="MyAuction-card-header">
                <span>
                  Auction Code : {auction.auction_code}
                </span>

                <span
                  className={`MyAuction-sport-badge ${auction.sport_type}`}
                >
                  {auction.sport_type === "cricket" ? "Cricket" : "Badminton"}
                </span>
              </div>

              <div className="MyAuction-card-body">
                <img
                  src={getImageUrl(auction.auction_logo, baseURL)}
                  className="MyAuction-logo"
                  alt={auction.auction_name}
                />
                <div>
                  <h3 className="MyAuction-name">{auction.auction_name}</h3>
                  <h3 className="MyAuction-name">➤ Season - {auction.auction_season}</h3>
                  <p className="MyAuction-date">
                    <FaCalendarAlt />{' '}{new Date(`${auction.auction_date}T${auction.auction_time}`).toLocaleString('en-IN', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    }).replace(/am|pm/i, match => match.toUpperCase())}</p>
                </div>
              </div>

              <div className="MyAuction-info">
                <div>
                  <p><strong>Points:</strong> ₹{formatIndianNumber(auction.points_per_team)}</p>
                  <p><strong>Base Bid:</strong> ₹{formatIndianNumber(auction.base_bid)}</p>
                </div>
                <div>
                  <p><strong>Bid Increase:</strong> ₹{formatIndianNumber(auction.bid_increase_by)}</p>
                  <p><BsMicrosoftTeams /> {formatIndianNumber(auction.max_players_per_team)}/Team</p>
                </div>
              </div>

              <div className="MyAuction-actions">
                <BsMicrosoftTeams className="MyAuction-teams-icon" title="Team" onClick={() => navigate('/auction/teams', { state: { auctionId: auction.id } })} />
                <IoIosPeople
                  className="MyAuction-people-icon"
                  title="Players"
                  onClick={() =>
                    navigate('/auction/players', {
                      state: {
                        auctionId: auction.id,
                        auctionName: auction.auction_name,
                        auctionSeason: auction.auction_season,
                      },
                    })
                  }
                />

                <FaEdit className="MyAuction-edit-icon" title="Edit" onClick={() => navigate('/edit-auction', { state: { auctionId: auction.id } })} />
                <div
                  className={`MyAuction-delete-wrapper ${deletingId === auction.id ? "disabled" : ""
                    }`}
                  onClick={() =>
                    deletingId !== auction.id && handleDelete(auction.id)
                  }
                  title="Delete"
                >
                  {deletingId === auction.id ? (
                    <span className="delete-spinner" />
                  ) : (
                    <FaTrash className="MyAuction-delete-icon" />
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default MyAuction;
