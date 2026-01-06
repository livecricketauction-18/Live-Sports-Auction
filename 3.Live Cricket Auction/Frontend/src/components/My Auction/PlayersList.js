import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import { baseURL } from "../../http";
import { FaArrowLeft, FaEdit, FaTrash } from "react-icons/fa";
import "./PlayersList.css";
import { customAlert } from "../SweetAlertCommon/Custom";
import { formatIndianNumber } from "../numberFormatter";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { getImageUrl } from "../../utils/imageUrl";

export default function PlayerList() {
  const navigate = useNavigate();
  const { state } = useLocation();

  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);

  const [searchField, setSearchField] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingPlayerId, setDeletingPlayerId] = useState(null);

  // Get from navigation state if available
  const auctionId = state?.auctionId;
  const [auctionName, setAuctionName] = useState(state?.auctionName || "");
  const [auctionSeason, setAuctionSeason] = useState(state?.auctionSeason || "");

  // PUBLIC_URL for static sold/unsold stamp images
  const publicUrl = process.env.PUBLIC_URL || "";
  const soldStampUrl = `/sold1.png`;
  const unsoldStampUrl = `/unsold1.png`;

  useEffect(() => {
    if (!auctionId) {
      customAlert("Error", "Auction ID not found.", "error");
      return;
    }

    const fetchPlayers = async () => {
      try {
        const res = await axios.get(`${baseURL}/players/${auctionId}`);
        // API might return array OR { players: [...] }
        const payload = res.data;
        let list = [];

        if (Array.isArray(payload)) {
          list = payload;
        } else if (Array.isArray(payload.players)) {
          list = payload.players;
        } else if (Array.isArray(payload.data)) {
          // sometimes payload.data could be array
          list = payload.data;
        } else {
          // try to find the first array inside payload
          const possibleArray = Object.values(payload).find(v => Array.isArray(v));
          list = possibleArray || [];
        }

        setPlayers(list);
      } catch (error) {
        console.error("Error fetching players:", error);
        customAlert("Error", "Failed to fetch players.", "error");
        setPlayers([]); // ensure it's always an array
      }
    };

    const fetchTeams = async () => {
      try {
        const res = await axios.get(`${baseURL}/auction/${auctionId}/teams`);
        // teams may come as { teams: [...] } or array
        const tPayload = res.data;
        let tList = [];
        if (Array.isArray(tPayload)) tList = tPayload;
        else if (Array.isArray(tPayload.teams)) tList = tPayload.teams;
        else {
          const possibleArray = Object.values(tPayload).find(v => Array.isArray(v));
          tList = possibleArray || [];
        }
        setTeams(tList);
      } catch (error) {
        console.error("Error fetching teams:", error);
        customAlert("Error", "Failed to fetch teams.", "error");
        setTeams([]);
      }
    };

    // Fallback: fetch auction details from backend if name/season missing
    const fetchAuctionDetails = async () => {
      try {
        const res = await axios.get(`${baseURL}/auction/${auctionId}`);
        const auction = res.data.auction || res.data;

        if (!auctionName) {
          setAuctionName(
            auction.auction_name || auction.name || auction.title || ""
          );
        }

        if (!auctionSeason) {
          setAuctionSeason(
            auction.auction_season ||
            auction.season ||
            auction.year ||
            auction.season_year ||
            ""
          );
        }
      } catch (error) {
        console.error("Error fetching auction details:", error);
      }
    };

    const fetchData = async () => {
      setLoading(true);
      await Promise.all([fetchPlayers(), fetchTeams(), fetchAuctionDetails()]);
      setLoading(false);
    };

    fetchData();
  }, [auctionId, auctionName, auctionSeason]);

  const handleEdit = (id) => {
    navigate(`/auction/players/edit`, { state: { playerId: id, auctionId } });
  };

  const handleDelete = async (id) => {
    if (deletingPlayerId) return;

    const result = await customAlert(
      "Delete Player?",
      "This action cannot be undone.",
      "warning",
      true
    );

    if (!result?.isConfirmed) return;

    setDeletingPlayerId(id);

    try {
      await axios.delete(`${baseURL}/players/delete/${id}`);
      setPlayers((prev) => prev.filter((p) => p.id !== id));
      await customAlert("Deleted!", "Player deleted successfully.", "success");
    } catch (error) {
      console.error("Error deleting player:", error);
      customAlert("Error", "Failed to delete player.", "error");
    } finally {
      setDeletingPlayerId(null);
    }
  };


  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
  };

  const handleFieldChange = (e) => {
    setSearchField(e.target.value);
    setSearchQuery("");
  };

  const getTeamShortName = (teamId) => {
    const team = teams.find((t) => t.id === teamId);
    return team ? team.team_short_name : "";
  };

  // Defensive: ensure players is always an array
  const playersArray = Array.isArray(players) ? players : [];

  const auctionSportType = playersArray.length
    ? playersArray[0].sport_type
    : "cricket";

  const filteredPlayers = playersArray.filter((player) => {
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
        return (
          (player.player_style || "").toLowerCase().includes(query)
        );
      }

      if (searchField === "competitive_level") {
        return (
          (player.competitive_level || "").toLowerCase().includes(query)
        );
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
  });

  const drawTeamBoxes = (doc, teams) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const marginX = 14;
    const titleY = 18;
    const startY = 42;

    const teamsPerPage = 8;
    const boxGap = 6;
    const boxHeight = 24;

    let teamIndex = 0;
    let pageTeamCount = 0;
    let y = startY;

    // Always start teams on a NEW page (after players table)
    doc.addPage();

    while (teamIndex < teams.length) {
      // ---- New Page Setup ----
      if (pageTeamCount === 0) {
        doc.setFontSize(18);
        doc.setFont("helvetica", "bold");
        doc.text("Team Purchase Sheet", pageWidth / 2, titleY, {
          align: "center",
        });

        y = startY;
      }

      const team = teams[teamIndex];

      // ---- Team Title ----
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text(
        `${teamIndex + 1}. Team : ${team.team_name || team.team_short_name}`,
        marginX,
        y - 2
      );

      // ---- Writing Box ----
      doc.setFont("helvetica", "normal");
      doc.rect(marginX, y, pageWidth - marginX * 2, boxHeight);

      y += boxHeight + boxGap;
      teamIndex++;
      pageTeamCount++;

      // ---- Page Break (EXACTLY after 8 teams) ----
      if (pageTeamCount === teamsPerPage && teamIndex < teams.length) {
        doc.addPage();
        pageTeamCount = 0;
      }
    }
  };


  const handleDownloadPlayersPdf = () => {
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

    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Players List", pageWidth / 2, 20, { align: "center" });

    doc.setFontSize(12);
    doc.setFont("helvetica", "normal");

    const lineAuction = `Auction Name : ${auctionName || ""}`;
    const lineSeason = `Season       : ${auctionSeason || ""}`;
    const lineTeam = "Team Name    : ________________________________";

    doc.text(lineAuction, 14, 30);
    doc.text(lineSeason, 14, 38);
    doc.text(lineTeam, 14, 46);

    const styleColumnTitle =
      auctionSportType === "badminton"
        ? "Competitive Level"
        : "Playing Style";

    const head = [["S.No", "Player Name", styleColumnTitle, "Base Price", "Sold Price", "Sold Team"]];

    const body = filteredPlayers.map((player, index) => {
      const soldTeamName =
        player.sold_status === "sold"
          ? getTeamShortName(player.sold_team_id) || ""
          : "";

      const basePrice =
        player.base_price != null
          ? formatIndianNumber(Math.floor(player.base_price))
          : "";

      const soldPrice =
        player.sold_status === "sold" && player.sold_price != null
          ? formatIndianNumber(Math.floor(player.sold_price))
          : "";

      const styleOrLevel =
        auctionSportType === "badminton"
          ? (player.competitive_level || player.player_style || "")
          : (player.playing_style || "");

      return [
        index + 1,
        player.name || "",
        styleOrLevel,
        basePrice,
        soldPrice,
        soldTeamName
      ];
    });

    autoTable(doc, {
      head,
      body,
      startY: 54,
      theme: "grid",
      styles: { fontSize: 9, cellPadding: 2 },
      headStyles: { fillColor: [0, 0, 0], textColor: [255, 255, 255], halign: "center" },
      bodyStyles: { halign: "center" },
      columnStyles: {
        1: { halign: "left" },
        2: { halign: "center" },
      },
      margin: { top: 20, left: 12, right: 12, bottom: 20 },
      pageBreak: "auto",
      didDrawPage: function () {
        const pageCount = doc.internal.getNumberOfPages();
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.text(`Page ${pageCount}`, pageWidth - 12, doc.internal.pageSize.getHeight() - 10, { align: "right" });
        doc.text(today, 12, doc.internal.pageSize.getHeight() - 10);
      },
    });

    // ===== NEW PAGE: TEAM PURCHASE SHEETS =====
    drawTeamBoxes(doc, teams);

    doc.save(`players_list_${today}.pdf`);
  };

  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading Players List...</p>
      </div>
    );
  }

  return (
    <div className="PlayersList-container">
      <div className="PlayersList-header-container">
        <button className="PlayersList-back-button" onClick={() => navigate("/my-auction")}>
          <FaArrowLeft /> Back
        </button>
        <h2 className="PlayersList-dashboard-title">Players List</h2>
        <button className="PlayersList-add-button" onClick={() => navigate(`/auction/players/add`, { state: { auctionId } })}>
          + Add
        </button>
      </div>

      <div className="PlayersList-filter-bar">
        <div className="PlayersList-dropdown-new">
          <select
            id="searchField"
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

            {teams.map((team) => (
              <option key={team.id} value={`team_${team.id}`}>
                {team.team_short_name} Players
              </option>
            ))}
          </select>
        </div>

        <input type="text" placeholder="Search by player name..." className="PlayersList-search-bar" value={searchQuery} onChange={handleSearchChange} disabled={searchField === ""} />

        <button className="PlayersList-download-button" onClick={handleDownloadPlayersPdf} disabled={!filteredPlayers.length}>
          Download Players PDF
        </button>
      </div>

      <div className="teamslist">
        {filteredPlayers.length === 0 ? (
          <p>No Players found Please add Players</p>
        ) : (
          <div className="player-grid">
            {filteredPlayers.map((player, index) => (
              <div key={player.id} className="player-card">
                <div className="player-index">{index + 1}</div>

                <div className="player-left-column">
                  <img
                    src={getImageUrl(player.image)}
                    alt={player.name}
                    className="player-image"
                  />
                  {player.sold_status === "sold" && <img src={soldStampUrl} alt="Sold" className="statusonp-stamp1" />}
                  {player.sold_status === "unsold" && <img src={unsoldStampUrl} alt="Unsold" className="statusonp-stamp2" />}
                  <div className="player-actions-row">
                    <div title="Edit Player" className="action-icon edit" onClick={() => handleEdit(player.id)}><FaEdit /></div>
                    <div
                      title="Delete Player"
                      className={`action-icon delete ${deletingPlayerId === player.id ? "disabled" : ""}`}
                      onClick={() => deletingPlayerId !== player.id && handleDelete(player.id)}
                    >
                      {deletingPlayerId === player.id ? (
                        <span className="delete-spinner" />
                      ) : (
                        <FaTrash />
                      )}
                    </div>
                  </div>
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

                      <div className="player-actions-style">
                        <p>Bowling Style :</p>
                        <div className="player-style">{player.bowling_style}</div>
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
                      <div className="player-actions-style">
                        <p>Age :</p>
                        <div className="player-style">{player.age}</div>
                      </div>
                    </>
                  )}

                  <div className="player-actions-style">
                    <p>Base Bid :</p>
                    <div className="player-base">₹ {formatIndianNumber(Math.floor(player.base_price || 0))}</div>
                  </div>

                  {player.sold_status === "sold" && (
                    <div className="player-actions-style">
                      <p>Sold To :</p>
                      <div className="player-base">
                        {getTeamShortName(player.sold_team_id)} - ₹ {formatIndianNumber(Math.floor(player.sold_price || 0))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
