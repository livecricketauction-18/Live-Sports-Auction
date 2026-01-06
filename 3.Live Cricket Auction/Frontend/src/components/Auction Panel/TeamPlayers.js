import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import axios from 'axios';
import { formatIndianNumber } from '../numberFormatter';
import { customAlert } from "../SweetAlertCommon/Custom";
import { baseURL } from "../../http";
import './TeamPlayer.css';
import { getImageUrl } from "../../utils/imageUrl";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const TeamPlayers = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const auction_id = location.state?.auction_id;
  const teamId = location.state?.teamId;

  const [players, setPlayers] = useState([]);
  const [teamName, setTeamName] = useState('');
  const [searchField, setSearchField] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [teamOwnerName, setTeamOwnerName] = useState('');
  const auctionSportType = players.length
    ? players[0].sport_type
    : "cricket";


  // ✅ Use PUBLIC_URL for static assets (sold / unsold stamps)
  const publicUrl = process.env.PUBLIC_URL || '';
  const soldStampUrl = `/sold1.png`;
  const unsoldStampUrl = `/unsold1.png`;

  useEffect(() => {
    if (!auction_id) {
      customAlert(
        "Missing Auction ID",
        "Auction ID was not provided. Redirecting back.",
        "error"
      );
      navigate('/auction-panel');
    }
  }, [auction_id, navigate]); // ✅ fixed dependency list

  useEffect(() => {
    fetchTeamPlayers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchTeamPlayers = async () => {
    setLoading(true);
    try {
      const res = await axios.get(
        `${baseURL}/auction/${auction_id}/team/${teamId}/players`
      );

      setPlayers(res.data.players);
      setTeamName(res.data.team_name);

      // ✅ ADD THIS
      setTeamOwnerName(res.data.team_owner_name || "—");

    } catch (error) {
      console.error('Error fetching players:', error);
      customAlert('Error', 'Failed to fetch team players.', 'error');
    }
    setLoading(false);
  };


  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleFieldChange = (e) => {
    setSearchField(e.target.value);
    setSearchQuery('');
  };

  const filteredPlayers = players.filter((player) => {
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

    // -------- SOLD / UNSOLD --------
    if (searchField === "sold") {
      return player.sold_status === "sold" && name.includes(query);
    }
    if (searchField === "unsold") {
      return player.sold_status === "unsold" && name.includes(query);
    }
    if (searchField === "unpicked") {
      return (!player.sold_status || player.sold_status === "") && name.includes(query);
    }

    // -------- PRICE FILTERS --------
    if (searchField === "base_price") {
      return String(player.base_price || "").includes(query);
    }
    if (searchField === "sold_price") {
      return String(player.sold_price || "").includes(query);
    }

    return name.includes(query);
  });

  const handleDownloadTeamPlayersPdf = () => {
    if (!filteredPlayers.length) {
      customAlert("Info", "No players to download.", "info");
      return;
    }

    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const today = new Date().toISOString().slice(0, 10);

    // ===== Title =====
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Team Players List", pageWidth / 2, 20, { align: "center" });

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");

    // ===== Header Details =====
    doc.text(`Team Name   : ${teamName}`, 14, 32);
    doc.text(`Team Owner Name: ________________________`, 14, 40);
    doc.text(`Date       : ${today}`, 14, 48);

    // ===== Table =====
    const head = [["S.No", "Player Name", "Base Price", "Sold Price"]];

    const body = filteredPlayers.map((player, index) => [
      index + 1,
      player.name || "",
      formatIndianNumber(Math.floor(player.base_price || 0)),
      formatIndianNumber(Math.floor(player.sold_price || 0)),
    ]);

    autoTable(doc, {
      head,
      body,
      startY: 56,
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: {
        fillColor: [0, 0, 0],
        textColor: [255, 255, 255],
        halign: "center",
      },
      bodyStyles: { halign: "center" },
      columnStyles: { 1: { halign: "left" } },
      margin: { left: 12, right: 12 },
      didDrawPage: () => {
        const pageHeight = doc.internal.pageSize.getHeight();

        // ---- Signature lines (above footer) ----
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");

        // Left side signature
        doc.text(
          "Team Owner Sign : ________________________",
          14,
          pageHeight - 22
        );

        // Right side signature
        doc.text(
          "Auctioneer Sign : ________________________",
          pageWidth - 14,
          pageHeight - 22,
          { align: "right" }
        );

        // ---- Page number footer ----
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(9);
        doc.text(
          `Page ${pageCount}`,
          pageWidth - 12,
          pageHeight - 10,
          { align: "right" }
        );
      },
    });

    doc.save(`${teamName}_players_${today}.pdf`);
  };

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading Team Players...</p>
      </div>
    );
  }

  return (
    <div className="teamplayer-container">
      <div className="teamplayer-header">
        <button className="all-back-button" onClick={() => navigate(-1)}>
          <FaArrowLeft /> Back
        </button>
        <h2 className="all-auction-title">{teamName} - Players</h2>
        <button
          className="teamplayer-download-button"
          onClick={handleDownloadTeamPlayersPdf}
          disabled={!filteredPlayers.length}
        >
          Download Team Players PDF
        </button>
      </div>

      <div className="teamplayer-filter-bar">
        <div className="teamplayer-dropdown-bar">
          <select
            id="searchField"
            value={searchField}
            onChange={handleFieldChange}
            className="teamplayer-select-bar"
          >
            <option value="">Select Category ↓</option>
            <option value="name">Player Name</option>

            {auctionSportType === "cricket" && (
              <>
                <option value="batsman">Batsman</option>
                <option value="bowler">Bowler</option>
                <option value="allrounder">All-Rounder</option>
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
            <option value="base_price">Base Price</option>
            <option value="sold_price">Sold Price</option>
          </select>
        </div>

        <input
          type="text"
          placeholder="Search..."
          className="teamplayer-search-bar"
          value={searchQuery}
          onChange={handleSearchChange}
          disabled={!searchField}
        />
      </div>

      <div className="player-grid">
        {filteredPlayers.length ? (
          filteredPlayers.map((player, index) => (
            <div key={player.id} className="player-card">
              <div className="player-index">{index + 1}</div>

              <div className="team-player-left-column-new">
                <img
                  src={getImageUrl(player.image, baseURL)}
                  alt={player.name}
                  className="team-player-image-new"
                />
                {player.sold_status === 'sold' && (
                  <img
                    src={soldStampUrl}
                    alt="Sold"
                    className="statusonp-stamp1"
                  />
                )}
                {player.sold_status === 'unsold' && (
                  <img
                    src={unsoldStampUrl}
                    alt="Unsold"
                    className="statusonp-stamp2"
                  />
                )}
              </div>

              <div className="player-info">
                <div className="player-name">{player.name}</div>

                {/* -------- CRICKET DISPLAY -------- */}
                {auctionSportType === "cricket" && (
                  <>
                    <div className="player-actions-style">
                      <p>Playing Style :</p>
                      <div className="player-style">{player.playing_style}</div>
                    </div>
                    <div className="player-actions-style">
                      <p>Batting Style :</p>
                      <div className="player-style">{player.batting_style}</div>
                    </div>
                  </>
                )}

                {/* -------- BADMINTON DISPLAY -------- */}
                {auctionSportType === "badminton" && (
                  <>
                    <div className="player-actions-style">
                      <p>Competitive Level :</p>
                      <div className="player-style">{player.competitive_level}</div>
                    </div>
                    <div className="player-actions-style">
                      <p>Player Style :</p>
                      <div className="player-style">{player.player_style}</div>
                    </div>
                  </>
                )}

                <div className="player-actions-style">
                  <p>Base Price :</p>
                  <div className="player-style">
                    ₹ {formatIndianNumber(Math.floor(player.base_price || 0))}
                  </div>
                </div>

                <div className="player-actions-base">
                  <p>Sold Price :</p>
                  <div className="team-player-base-new">
                    ₹{' '}
                    {player.sold_price
                      ? formatIndianNumber(Math.floor(player.sold_price))
                      : '0'}
                  </div>
                </div>
              </div>
            </div>
          ))
        ) : (
          <h3>No players found.</h3>
        )}
      </div>
    </div>
  );
};

export default TeamPlayers;
