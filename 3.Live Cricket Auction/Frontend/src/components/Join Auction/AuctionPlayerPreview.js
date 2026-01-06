import { useEffect, useState } from "react";
import { useNavigate, useLocation } from 'react-router-dom';
import axios from "axios";
import { baseURL } from "../../http";
import { FaArrowLeft } from "react-icons/fa";
import './AuctionPlayerPreview.css';
import { formatIndianNumber } from '../numberFormatter';
import { getImageUrl } from "../../utils/imageUrl";

export default function PlayerListViewOnly() {
  const location = useLocation();
  const { auction_id } = location.state || {};
  const navigate = useNavigate();

  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [searchField, setSearchField] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const auctionSportType = players.length
    ? players[0].sport_type
    : "cricket";

  // ✅ Use PUBLIC_URL for static sold/unsold stamp images
  const publicUrl = process.env.PUBLIC_URL || "";
  const soldStampUrl = `/sold1.png`;
  const unsoldStampUrl = `/unsold1.png`;

  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        const res = await axios.get(`${baseURL}/players/${auction_id}`);
        setPlayers(res.data);
      } catch (error) {
        console.error('Error fetching players:', error);
      }
    };

    const fetchTeams = async () => {
      try {
        const res = await axios.get(`${baseURL}/auction/${auction_id}/teams`);
        setTeams(res.data.teams);
      } catch (error) {
        console.error('Error fetching teams:', error);
      }
    };

    const fetchData = async () => {
      setLoading(true);
      await Promise.all([fetchPlayers(), fetchTeams()]);
      setLoading(false);
    };

    if (auction_id) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [auction_id]);

  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleFieldChange = (e) => {
    setSearchField(e.target.value);
    setSearchQuery('');
  };

  const getTeamShortName = (teamId) => {
    const team = teams.find(t => t.id === teamId);
    return team ? team.team_short_name : "Unknown Team";
  };

  const filteredPlayers = players
    .filter((player) => {
      const query = (searchQuery || "").toLowerCase();
      const name = (player.name || "").toLowerCase();

      if (searchField === "name") {
        return name.includes(query);
      }

      // -------- CRICKET FILTERS --------
      if (auctionSportType === "cricket") {
        const playingStyle = (player.playing_style || "").toLowerCase();

        if (searchField === "batsman") {
          return playingStyle === "batsman" && name.includes(query);
        }
        if (searchField === "bowler") {
          return playingStyle === "bowler" && name.includes(query);
        }
        if (searchField === "allrounder") {
          return (
            ["allrounder", "all-rounder", "all rounder"].includes(playingStyle) &&
            name.includes(query)
          );
        }
      }

      // -------- BADMINTON FILTERS --------
      if (auctionSportType === "badminton") {
        if (searchField === "player_style") {
          return (player.player_style || "").toLowerCase().includes(query);
        }

        if (searchField === "competitive_level") {
          return (player.competitive_level || "").toLowerCase().includes(query);
        }
      }

      // -------- SOLD STATUS --------
      if (searchField === "sold") {
        return player.sold_status === "sold" && name.includes(query);
      }
      if (searchField === "unsold") {
        return player.sold_status === "unsold" && name.includes(query);
      }
      if (searchField === "unpicked") {
        return (!player.sold_status || player.sold_status === "") && name.includes(query);
      }

      // -------- TEAM FILTER --------
      if (searchField.startsWith("team_")) {
        const teamId = parseInt(searchField.split("_")[1]);
        return player.sold_team_id === teamId && name.includes(query);
      }

      return name.includes(query);
    })
    .sort((a, b) => {
      const priceA = a.sold_price ?? -1;
      const priceB = b.sold_price ?? -1;
      return priceB - priceA; // HIGH → LOW
    });



  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading Players List...</p>
      </div>
    );
  }

  return (
    <div className="AuctionPlayerPreview-container">
      <div className="AuctionPlayerPreview-header-container">
        <button className="AuctionPlayerPreview-back-button" onClick={() => navigate(-1)}>
          <FaArrowLeft /> Back
        </button>
        <h2 className="AuctionPlayerPreview-dashboard-title">Auction Players List</h2>
      </div>

      <div className="PlayersList-filter-bar">
        <div className="PlayersList-dropdown-new">
          <select
            value={searchField}
            onChange={handleFieldChange}
            className="PlayersList-select-bar"
          >
            <option value="" disabled>Select Category ↓</option>
            <option value="name">Player Name</option>

            {auctionSportType === "cricket" && (
              <>
                <option value="batsman">Batsmans</option>
                <option value="bowler">Bowlers</option>
                <option value="allrounder">All-Rounders</option>
              </>
            )}

            {auctionSportType === "badminton" && (
              <>
                <option value="player_style">Player Style</option>
                <option value="competitive_level">Competitive Level</option>
              </>
            )}

            <option value="sold">Sold Players</option>
            <option value="unsold">Unsold Players</option>
            <option value="unpicked">Unpicked Players</option>

            {teams.map(team => (
              <option key={team.id} value={`team_${team.id}`}>
                {team.team_short_name} Players
              </option>
            ))}
          </select>
        </div>

        <input
          type="text"
          placeholder="Search by player name..."
          className="PlayersList-search-bar"
          value={searchQuery}
          onChange={handleSearchChange}
          disabled={searchField === ''}
        />
      </div>

      <div className="AuctionPlayerPreview-player-grid">
        {filteredPlayers.length > 0 ? (
          filteredPlayers.map((player, index) => (
            <div key={player.id} className="AuctionPlayerPreview-player-card">
              <div className="AuctionPlayerPreview-player-index">{index + 1}</div>

              <div className="AuctionPlayerPreview-player-left-column">
                <img
                  src={getImageUrl(player.image, baseURL)}
                  alt={player.name}
                  className="AuctionPlayerPreview-player-image"
                />

                {player.sold_status === 'sold' && (
                  <img
                    src={soldStampUrl}
                    alt="Sold"
                    className="AuctionPlayerPreview-stamp-sold"
                  />
                )}
                {player.sold_status === 'unsold' && (
                  <img
                    src={unsoldStampUrl}
                    alt="Unsold"
                    className="AuctionPlayerPreview-stamp-unsold"
                  />
                )}
              </div>

              <div className="AuctionPlayerPreview-player-info">
                <div className="AuctionPlayerPreview-player-name">{player.name}</div>

                {/* -------- CRICKET DISPLAY -------- */}
                {auctionSportType === "cricket" && (
                  <>
                    <div className="AuctionPlayerPreview-player-attribute">
                      <p>Playing Style:</p>
                      <div className="player-style">{player.playing_style}</div>
                    </div>

                    <div className="AuctionPlayerPreview-player-attribute">
                      <p>Batting Style:</p>
                      <div className="player-style">{player.batting_style}</div>
                    </div>

                    <div className="AuctionPlayerPreview-player-attribute">
                      <p>Bowling Style:</p>
                      <div className="player-style">{player.bowling_style}</div>
                    </div>
                  </>
                )}

                {/* -------- BADMINTON DISPLAY -------- */}
                {auctionSportType === "badminton" && (
                  <>
                    <div className="AuctionPlayerPreview-player-attribute">
                      <p>Competitive Level:</p>
                      <div className="player-style">{player.competitive_level}</div>
                    </div>

                    <div className="AuctionPlayerPreview-player-attribute">
                      <p>Player Style:</p>
                      <div className="player-style">{player.player_style}</div>
                    </div>

                    <div className="AuctionPlayerPreview-player-attribute">
                      <p>Age:</p>
                      <div className="player-style">{player.age}</div>
                    </div>
                  </>
                )}

                <div className="AuctionPlayerPreview-player-attribute">
                  <p>Base Bid:</p>
                  <div className="AuctionPlayerPreview-player-base">
                    ₹ {formatIndianNumber(Math.floor(player.base_price || 0))}
                  </div>
                </div>

                {player.sold_status === 'sold' && (
                  <div className="AuctionPlayerPreview-player-attribute">
                    <p>Sold To:</p>
                    <div className="AuctionPlayerPreview-player-base">
                      {getTeamShortName(player.sold_team_id)} - ₹{" "}
                      {formatIndianNumber(Math.floor(player.sold_price || 0))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))
        ) : (
          <div className="AuctionPlayerPreview-no-players-text">
            No players found in this Auction...
          </div>
        )}
      </div>
    </div>
  );
}
