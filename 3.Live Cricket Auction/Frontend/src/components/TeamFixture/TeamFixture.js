import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { baseURL } from "../../http";
import './TeamFixture.css';
import { useLocation, useNavigate } from 'react-router-dom';
import { customAlert } from '../SweetAlertCommon/Custom';
import { FaCalendarAlt, FaArrowLeft, FaTrash } from 'react-icons/fa';
import { IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { getImageUrl } from "../../utils/imageUrl";
import Swal from "sweetalert2";

const TeamFixture = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const auction_id = location.state?.auctionId;

  /* ===================== STATE ===================== */
  const [teams, setTeams] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  const [manualFixtures, setManualFixtures] = useState([]);
  const [allFixtures, setAllFixtures] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [savingIndex, setSavingIndex] = useState(null);
  const [deletingIndex, setDeletingIndex] = useState(null);
  const [confirmingFixture, setConfirmingFixture] = useState(false);

  const [selectedFixtureType, setSelectedFixtureType] = useState('all');
  const [editIndex, setEditIndex] = useState(null);
  const [originalFixtureBackup, setOriginalFixtureBackup] = useState(null);
  const [teamsChanged, setTeamsChanged] = useState({ team1: false, team2: false });

  const [showTeamModal, setShowTeamModal] = useState(false);
  const [teamEditInfo, setTeamEditInfo] = useState({ fixtureIndex: null, teamSide: '' });

  const [showTeamSelectModal, setShowTeamSelectModal] = useState(false);
  const [selectedTeams, setSelectedTeams] = useState([]);
  const [selectAllTeams, setSelectAllTeams] = useState(false);

  const [searchTerm, setSearchTerm] = useState('');

  const [showPointsTable, setShowPointsTable] = useState(false);
  const [pointsTable, setPointsTable] = useState([]);
  const [loadingPoints, setLoadingPoints] = useState(false);

  const [showResultModal, setShowResultModal] = useState(false);
  const [activeFixture, setActiveFixture] = useState(null);
  const isMatchCompleted = (fixture) => fixture.status === "completed";
  const isViewOnly = activeFixture?.status === "completed";

  const [resultData, setResultData] = useState({
    winner_team_id: "",
    team1_score: "",
    team2_score: "",
    team1_wickets: "",
    team2_wickets: "",
    games: [
      { team1: "", team2: "" },
      { team1: "", team2: "" },
      { team1: "", team2: "" },
    ],
  });

  /* ===================== SAFETY ===================== */
  useEffect(() => {
    if (!auction_id) {
      customAlert("Missing Data", "Auction ID not provided.", "error");
      navigate("/dashboard");
    }
  }, [auction_id, navigate]);

  /* ===================== HELPERS ===================== */
  const createGamesArray = (bestOf) =>
    Array.from({ length: bestOf }, () => ({ team1: "", team2: "" }));

  /* ===================== FETCH TEAMS ===================== */
  const fetchTeams = useCallback(async () => {
    try {
      setLoadingTeams(true);
      const res = await axios.get(`${baseURL}/auction/${auction_id}/teams`);
      setTeams(res.data.teams || []);
    } catch {
      customAlert("Error", "Failed to fetch teams.", "error");
    } finally {
      setLoadingTeams(false);
    }
  }, [auction_id]);

  /* ===================== FETCH FIXTURES ===================== */
  const fetchFixtures = useCallback(async () => {
    const res = await axios.get(`${baseURL}/auction/${auction_id}/fixtures`);
    const fetched = res.data.fixtures || [];
    setAllFixtures(fetched);

    if (selectedFixtureType === 'all') {
      setManualFixtures(fetched);
    } else if (selectedFixtureType === 'manual') {
      setManualFixtures(fetched.filter(f => f.fixture_type === 'manual'));
    } else {
      setManualFixtures(fetched.filter(f => f.fixture_type === selectedFixtureType));
    }
  }, [auction_id, selectedFixtureType]);

  useEffect(() => {
    fetchTeams();
    fetchFixtures();
  }, [fetchTeams, fetchFixtures]);

  /* ===================== FIXTURE TYPE ===================== */
  const handleFixtureTypeChange = (e) => {
    setSelectedFixtureType(e.target.value);
    setEditIndex(null);
  };

  /* ===================== GENERATE ===================== */
  const generateFixtures = () => {
    if (teams.length < 2) {
      customAlert("Error", "At least two teams required.", "error");
      return;
    }
    setShowTeamSelectModal(true);
  };

  const toggleTeamSelection = (teamId) => {
    setSelectedTeams(prev =>
      prev.includes(teamId)
        ? prev.filter(id => id !== teamId)
        : [...prev, teamId]
    );
  };

  const toggleSelectAllTeams = () => {
    if (selectAllTeams) {
      setSelectedTeams([]);
    } else {
      setSelectedTeams(teams.map(t => t.id));
    }
    setSelectAllTeams(!selectAllTeams);
  };

  const confirmTeamSelectionAndGenerate = async () => {
    try {
      setConfirmingFixture(true);
      await axios.post(`${baseURL}/auction/${auction_id}/generate-fixtures`, {
        fixture_type: selectedFixtureType,
        team_ids: selectedTeams,
      });
      customAlert("Success", "Fixtures generated", "success");
      setShowTeamSelectModal(false);
      fetchFixtures();
    } catch {
      customAlert("Error", "Generation failed", "error");
    } finally {
      setConfirmingFixture(false);
    }
  };

  /* ===================== EDIT ===================== */
  const handleInputChange = (idx, field, value) => {
    const updated = [...manualFixtures];
    updated[idx] = { ...updated[idx], [field]: value };
    setManualFixtures(updated);
  };

  const openTeamModal = (fixtureIndex, teamSide) => {
    setTeamEditInfo({ fixtureIndex, teamSide });
    setShowTeamModal(true);
  };

  const selectTeamForFixture = (team) => {
    const updated = [...manualFixtures];
    const { fixtureIndex, teamSide } = teamEditInfo;
    updated[fixtureIndex][`${teamSide}_id`] = team.id;
    updated[fixtureIndex][`${teamSide}_name`] = team.team_name;
    updated[fixtureIndex][`${teamSide}_logo`] = team.team_logo;
    setManualFixtures(updated);
    setShowTeamModal(false);
  };

  /* ===================== SAVE FIXTURE ===================== */
  const saveFixture = async (idx) => {
    const fixture = manualFixtures[idx];
    try {
      await axios.post(`${baseURL}/auction/${auction_id}/save-manual-fixtures`, {
        fixtures: [{
          ...fixture,
          fixture_type: "manual",
        }],
      });
      customAlert("Saved", "Fixture updated", "success");
      setEditIndex(null);
      fetchFixtures();
    } catch {
      customAlert("Error", "Save failed", "error");
    }
  };

  const deleteFixture = async (id) => {
    const result = await Swal.fire({
      title: "Delete Match?",
      html: `
      <p style="margin-bottom:8px;">
        This match has already affected the <b>Points Table</b>.
      </p>
      <p style="color:#d33;">
        Deleting it will <b>revert points, wins/losses, and standings</b>.
      </p>
      <p style="margin-top:8px;">
        Are you sure you want to proceed?
      </p>
    `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, Delete & Update Points",
      cancelButtonText: "No, Keep Match",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      await axios.delete(`${baseURL}/auction/${auction_id}/fixture/${id}`);

      customAlert("Deleted", "Match deleted and points table updated", "success");

      fetchFixtures();

      if (showPointsTable) {
        fetchPointsTable();
      }
    } catch (error) {
      customAlert("Error", "Delete failed", "error");
    }
  };

  /* ===================== RESULT HELPERS ===================== */

  // Get team name by id
  const getTeamName = (id) => {
    if (!id) return "";
    return id === activeFixture?.team1_id
      ? activeFixture?.team1_name
      : activeFixture?.team2_name;
  };

  // Get opponent name
  const getOpponentName = (winnerId) => {
    if (!winnerId) return "";
    return winnerId === activeFixture?.team1_id
      ? activeFixture?.team2_name
      : activeFixture?.team1_name;
  };

  // 🏸 Calculate badminton sets
  const calculateBadmintonSets = () => {
    let team1Sets = 0;
    let team2Sets = 0;

    (activeFixture?.game_scores || []).forEach((g) => {
      if (Number(g.team1) > Number(g.team2)) team1Sets++;
      if (Number(g.team2) > Number(g.team1)) team2Sets++;
    });

    return { team1Sets, team2Sets };
  };

  // 🏏 Calculate cricket result
  const calculateCricketResult = () => {
    const t1 = Number(activeFixture?.team1_score || 0);
    const t2 = Number(activeFixture?.team2_score || 0);

    if (t1 === t2) return "Match Tied";

    if (activeFixture?.winner_team_id === activeFixture?.team1_id) {
      return `by ${t1 - t2} runs`;
    } else {
      return `by ${10 - (activeFixture?.team2_wickets || 0)} wickets`;
    }
  };

  /* ===================== MATCH ROW HELPERS ===================== */

  const getMatchMiniResultText = (fixture) => {
    if (fixture.status !== "completed") return "";

    // 🏏 Cricket
    if (fixture.sport_type === "cricket") {
      if (!fixture.team1_score || !fixture.team2_score) return "";

      if (fixture.winner_team_id === fixture.team1_id) {
        return `Won by ${fixture.team1_score - fixture.team2_score} runs`;
      } else {
        return `Won by ${10 - (fixture.team2_wickets || 0)} wickets`;
      }
    }

    // 🏸 Badminton
    if (fixture.sport_type === "badminton" && fixture.game_scores) {
      let t1 = 0, t2 = 0;
      fixture.game_scores.forEach(g => {
        if (g.team1 > g.team2) t1++;
        if (g.team2 > g.team1) t2++;
      });
      return `Won ${Math.max(t1, t2)}-${Math.min(t1, t2)}`;
    }
    return "";
  };

  const isWinner = (fixture, teamId) =>
    fixture.status === "completed" && fixture.winner_team_id === teamId;

  const isLoser = (fixture, teamId) =>
    fixture.status === "completed" && fixture.winner_team_id !== teamId;


  const resetFixtures = async () => {
    const result = await Swal.fire({
      title: "Reset All Fixtures?",
      html: `
      <p style="margin-bottom:8px;">
        This will <b>delete all matches</b> for this auction.
      </p>
      <p style="color:#d33;">
        Points table, results, wins/losses will be <b>fully reset</b>.
      </p>
      <p style="margin-top:8px;">
        Do you want to continue?
      </p>
    `,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "Yes, Reset Everything",
      cancelButtonText: "Cancel",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      setResetting(true);

      await axios.delete(`${baseURL}/auction/${auction_id}/fixtures/reset`);

      customAlert("Reset Successful", "All fixtures and points table cleared", "success");

      fetchFixtures();

      if (showPointsTable) {
        fetchPointsTable();
      }
    } catch {
      customAlert("Error", "Reset failed", "error");
    } finally {
      setResetting(false);
    }
  };

  /* ===================== POINTS ===================== */
  const fetchPointsTable = async () => {
    try {
      setLoadingPoints(true);
      const res = await axios.get(`${baseURL}/points-table/${auction_id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setPointsTable(res.data.points_table || []);
      setShowPointsTable(true);
    } catch {
      customAlert("Error", "Failed to load table", "error");
    } finally {
      setLoadingPoints(false);
    }
  };

  /* ===================== SAVE RESULT ===================== */

  const saveResult = async (fixtureId) => {
    try {
      if (activeFixture?.status === "completed") {
        customAlert(
          "Info",
          "Match result already saved. You can only view it.",
          "info"
        );
        return;
      }
      if (!resultData.winner_team_id) {
        customAlert("Validation", "Select winner", "warning");
        return;
      }

      let payload = {};

      if (activeFixture.sport_type === "cricket") {
        payload = {
          team1_score: Number(resultData.team1_score),
          team2_score: Number(resultData.team2_score),
          team1_wickets: Number(resultData.team1_wickets || 0),
          team2_wickets: Number(resultData.team2_wickets || 0),
          winner_team_id: Number(resultData.winner_team_id),
          result_text: "Match Completed",
        };
      }

      if (activeFixture.sport_type === "badminton") {
        payload = {
          match_type: "singles",
          best_of_games: Number(activeFixture.best_of_games),
          game_scores: resultData.games.map(g => ({
            team1: Number(g.team1),
            team2: Number(g.team2),
          })),
          winner_team_id: Number(resultData.winner_team_id),
          result_text: "Match Completed",
        };
      }

      await axios.post(
        `${baseURL}/fixtures/${fixtureId}/result`,
        payload,
        { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }
      );

      customAlert("Success", "Result saved", "success");
      setShowResultModal(false);
      fetchFixtures();
    } catch {
      customAlert("Error", "Result save failed", "error");
    }
  };

  const openResultModal = (fixture) => {
    setActiveFixture(fixture);

    if (fixture.sport_type === "cricket") {
      setResultData({
        winner_team_id: fixture.winner_team_id ? String(fixture.winner_team_id) : "",
        team1_score: fixture.team1_score ?? "",
        team2_score: fixture.team2_score ?? "",
        team1_wickets: fixture.team1_wickets ?? "",
        team2_wickets: fixture.team2_wickets ?? "",
        games: [],
      });
    }

    if (fixture.sport_type === "badminton") {
      setResultData({
        winner_team_id: fixture.winner_team_id ? String(fixture.winner_team_id) : "",
        team1_score: "",
        team2_score: "",
        team1_wickets: "",
        team2_wickets: "",
        games: fixture.game_scores && fixture.game_scores.length
          ? fixture.game_scores.map(g => ({
            team1: g.team1,
            team2: g.team2,
          }))
          : createGamesArray(fixture.best_of_games || 1),
      });
    }

    setShowResultModal(true);
  };
  // 🔑 Determine auction sport type safely (for points table)
  const auctionSportType =
    pointsTable[0]?.team?.sport_type ||
    manualFixtures[0]?.sport_type ||
    allFixtures[0]?.sport_type ||
    "cricket";

  return (
    <div className="fixture-container">
      <div className="fixture-header">
        <button className="AuctionFixture-back-btn" onClick={() => navigate(-1)}><FaArrowLeft /> Back</button>
        <h2 className="teamslist-title">Team Schedules</h2>
      </div>

      <div className="fixture-teams-list">
        <h2>➤ All Teams</h2>
        <div className="teams-container">
          {loadingTeams ? (
            <div className="spinner-container">
              <div className="spinner"></div>
              <p>Loading Teams...</p>
            </div>
          ) : (
            teams.map((team, index) => (
              <div key={team.id} className="team-entry">
                <span className="team-number">{index + 1}.</span>
                <div className="team-details">
                  <img
                    src={getImageUrl(team.team_logo, baseURL)}
                    alt={team.team_name}
                    className="teamfixter-logo"
                  />
                  <span className="team-name">{team.team_name} ({team.team_short_name})</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="fixture-type-select">
        <label><h2>➤ Fixtures : </h2></label>
        <select value={selectedFixtureType} onChange={handleFixtureTypeChange}>
          <option value="all">All Matches</option>
          <option value="manual">Manual</option>
          <option value="round_robin">Round Robin</option>
          <option value="double_round_robin">Double Round Robin</option>
          <option value="knockout">Knockout</option>
          <option value="playoff">Playoff</option>
          <option value="best_of">Best of Three Matches</option>
          <option value="triangular">Triangular</option>
          <option value="quadrangular">Quadrangular</option>
          <option value="royal_rumble">Royal Rumble</option>
        </select>
        <input
          type="text"
          placeholder="Search teams ..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="fixture-search-match-input"
        />
        {selectedFixtureType !== 'all' && selectedFixtureType !== 'manual' && (
          <>
            <button onClick={generateFixtures} disabled={loading} className="fixture-generate-btn">
              {loading ? "Generating..." : "Generate Fixtures"}
            </button>
            {loading}
          </>
        )}
        <button onClick={resetFixtures} disabled={resetting} className="fixture-reset-btn">
          {resetting ? "Resetting..." : "Reset All Fixtures"}
        </button>
        <button
          onClick={fetchPointsTable}
          className="fixture-reset-btn"
        >
          🏆 Points Table
        </button>

      </div>

      <div className="text-field">
        <h4>• You Can Add Matches Manually or Select Fixture Type to generate the matches Automatically.</h4>
        <h4>• After generating the Fixtures Click on the team logos in edit mode to manually change the teams for a match.</h4>
        <h4>• On changing or editing fixture data, the fixture is treated as a manual type and moved under the Manual fixtures category.</h4>
        <h4>• Generating fixtures after switching to a new fixture type (e.g., Round Robin) will reset and replace existing fixture data.</h4>
      </div>

      <div className="fixture-table">
        {manualFixtures.length === 0 ? (
          <p>No fixtures found.</p>
        ) : (
          manualFixtures
            .filter((fixture, index) => {
              const searchLower = searchTerm.toLowerCase();
              const matchNumber = `match ${index + 1}`;
              const date = fixture.date ? new Date(fixture.date) : null;
              const day = date ? date.toLocaleDateString('en-IN', { weekday: 'long' }).toLowerCase() : '';
              const dateStr = date ? date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).toLowerCase() : '';
              return (
                matchNumber.includes(searchLower) ||
                fixture.team1_name?.toLowerCase().includes(searchLower) ||
                fixture.team2_name?.toLowerCase().includes(searchLower) ||
                fixture.venue?.toLowerCase().includes(searchLower) ||
                dateStr.includes(searchLower) ||
                day.includes(searchLower)
              );
            })
            .map((fixture, idx) => (
              <div
                className={`fixture-row ${isMatchCompleted(fixture) ? "match-completed" : ""}`}
                key={fixture.id || idx}
              >
                <div className="match-number">
                  <span className="match-label">MATCH {idx + 1}</span>
                  <div className="match-date">
                    {fixture.date ? new Date(fixture.date).toLocaleDateString('en-IN', {
                      weekday: 'short',
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric'
                    }) : 'Date TBD'}
                  </div>
                  <div className="match-time">
                    <FaCalendarAlt />{' '}
                    {fixture.time ? new Date(`2000-01-01T${fixture.time}`).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true
                    }).replace(/am|pm/i, match => match.toUpperCase()) : 'Time TBD'}
                  </div>
                </div>

                <div className="match-details">
                  <span
                    className={`team-name ${isLoser(fixture, fixture.team1_id) ? "loser-team" : ""
                      }`}
                  >
                    <img
                      src={getImageUrl(fixture.team1_logo, baseURL)}
                      alt="logo"
                      className={`team-logo 
    ${isLoser(fixture, fixture.team1_id) ? "loser-logo" : ""}
    ${editIndex === idx ? "editable-team-logo" : ""}
  `}
                      onClick={() => {
                        if (editIndex === idx) {
                          openTeamModal(idx, "team1");
                        }
                      }}
                    />

                    {fixture.team1_name}
                  </span>

                  <span className="vs-text">v/s</span>

                  <span
                    className={`team-name ${isLoser(fixture, fixture.team2_id) ? "loser-team" : ""
                      }`}
                  >
                    {fixture.team2_name}
                    <img
                      src={getImageUrl(fixture.team2_logo, baseURL)}
                      alt="logo"
                      className={`team-logo 
    ${isLoser(fixture, fixture.team2_id) ? "loser-logo" : ""}
    ${editIndex === idx ? "editable-team-logo" : ""}
  `}
                      onClick={() => {
                        if (editIndex === idx) {
                          openTeamModal(idx, "team2");
                        }
                      }}
                    />

                  </span>

                  {/* 🔹 MINI RESULT TEXT */}
                  {fixture.status === "completed" && (
  <div className="match-mini-result-badge">
    <div className="badge-team">
      {fixture.winner_team_id === fixture.team1_id
        ? fixture.team1_name
        : fixture.team2_name}
    </div>
    <div className="badge-result">
      {getMatchMiniResultText(fixture)}
    </div>
  </div>
)}

                </div>


                <div className="match-meta">
                  {fixture.venue || 'Venue TBD'}

                  {fixture.sport_type === 'cricket' && (
                    <> | {fixture.overs ?? 20} overs</>
                  )}
                  {fixture.sport_type === 'badminton' && (
                    <> | Best of {fixture.best_of_games}</>
                  )}
                </div>

                <button
                  className={`fixture-reset-btn ${isMatchCompleted(fixture) ? "view-result-btn" : ""
                    }`}
                  onClick={() => openResultModal(fixture)}
                >
                  {isMatchCompleted(fixture) ? "View Result" : "Add Result"}
                </button>

                {!isMatchCompleted(fixture) ? (
                  <div
                    className="edit-icon"
                    onClick={() => {
                      setOriginalFixtureBackup(JSON.parse(JSON.stringify(manualFixtures[idx])));
                      setEditIndex(idx);
                    }}
                    title="Edit Match"
                  >
                    ✎
                  </div>
                ) : (
                  <div
                    className="edit-icon disabled"
                    title="Match has ended"
                    style={{ cursor: "not-allowed", opacity: 0.4 }}
                  >
                    ✎
                  </div>
                )}

                <div className="delete-icon" onClick={() => deleteFixture(fixture.id)}>
                  {deletingIndex === idx ? <span className="spinner-mini" /> : <FaTrash />}
                </div>

                {editIndex === idx && (
                  <div className="inline-edit">
                    <input type="date" value={fixture.date || ''} onChange={(e) => handleInputChange(idx, 'date', e.target.value)} />
                    <input type="time" value={fixture.time || ''} onChange={(e) => handleInputChange(idx, 'time', e.target.value)} />
                    <input type="text" placeholder="Venue" value={fixture.venue || ''} onChange={(e) => handleInputChange(idx, 'venue', e.target.value)} />
                    {/* 🏏 Cricket Only */}
                    {fixture.sport_type === 'cricket' && (
                      <input
                        type="number"
                        placeholder="Overs"
                        min={1}
                        value={fixture.overs || ''}
                        onChange={(e) => handleInputChange(idx, 'overs', e.target.value)}
                      />
                    )}
                    {/* 🏸 Badminton Only */}
                    {fixture.sport_type === 'badminton' && (
                      <select
                        value={String(fixture.best_of_games ?? "3")}
                        onChange={(e) =>
                          handleInputChange(idx, 'best_of_games', e.target.value)
                        }
                      >
                        <option value={1}>Best of 1</option>
                        <option value={3}>Best of 3</option>
                        <option value={5}>Best of 5</option>
                      </select>
                    )}
                    <button onClick={() => saveFixture(idx)} disabled={savingIndex === idx} className="save-fixtures-btn">
                      {savingIndex === idx ? "Saving..." : "Save"}
                    </button>
                    <button onClick={() => {
                      const isNewFixture = !manualFixtures[idx]?.id;
                      if (isNewFixture) {
                        const updatedFixtures = [...manualFixtures];
                        updatedFixtures.splice(idx, 1);
                        setManualFixtures(updatedFixtures);
                      } else if (originalFixtureBackup) {
                        const updatedFixtures = [...manualFixtures];
                        updatedFixtures[idx] = originalFixtureBackup;
                        setManualFixtures(updatedFixtures);
                      }
                      setEditIndex(null);
                      setOriginalFixtureBackup(null);
                    }} className="cancel-edit-btn"> Cancel</button>
                  </div>
                )}
              </div>
            ))
        )}
      </div>

      {selectedFixtureType === 'manual' && (
        <button
          onClick={() => {
            // 🔑 determine sport type from existing fixtures (or fallback)
            const auctionSportType =
              manualFixtures[0]?.sport_type ||
              allFixtures[0]?.sport_type ||
              'cricket';

            const newFixture = {
              date: '',
              time: '',
              venue: '',
              sport_type: auctionSportType,

              // 🏏 Cricket
              overs: auctionSportType === 'cricket' ? '' : null,

              // 🏸 Badminton
              best_of_games: auctionSportType === 'badminton' ? 3 : null,

              team1_id: null,
              team2_id: null,
              team1_name: '',
              team2_name: '',
              team1_logo: '',
              team2_logo: '',
              fixture_type: 'manual',
            };

            setManualFixtures([...manualFixtures, newFixture]);
            setEditIndex(manualFixtures.length);
          }}
          className="fixture-manual-generate-btn"
        >
          ✚ Add Match
        </button>
      )}

      {showTeamModal && (
        <div className="team-modal-overlay" onClick={() => setShowTeamModal(false)}>
          <div className="team-modal" onClick={(e) => e.stopPropagation()}>
            <IconButton className="fixture-model-close" onClick={() => setShowTeamModal(false)}>
              <CloseIcon className="fixture-model-closex" />
            </IconButton>
            <div className="modal-team-list">
              {loadingTeams ? (
                <div className="spinner-container">
                  <div className="spinner"></div>
                  <p>Loading Teams...</p>
                </div>
              ) : (
                teams.map((team, index) => (
                  <div key={team.id} className="modal-team-row" onClick={() => selectTeamForFixture(team)}>
                    <span className="team-index">{index + 1}.</span>
                    <img
                      src={getImageUrl(team.team_logo, baseURL)}
                      alt={team.team_name}
                      className="team-logo-box"
                    />
                    <span className="team-name">{team.team_name} - ({team.team_short_name})</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showTeamSelectModal && (
        <div className="team-modal-overlay-two" onClick={() => setShowTeamSelectModal(false)}>
          <div className="team-modal-two" onClick={(e) => e.stopPropagation()}>
            <IconButton className="fixture-model-close-two" onClick={() => {
              setShowTeamSelectModal(false);
              setSelectedTeams([]);
              setSelectAllTeams(false);
            }}>
              <CloseIcon className="fixture-model-closex-two" />
            </IconButton>
            <h3>Select Teams for {selectedFixtureType} Fixture</h3>
            <div className="modal-team-list-two">
              <div className="modal-team-row cursor-pointer-two" onClick={toggleSelectAllTeams}>
                <input
                  type="checkbox"
                  checked={selectAllTeams}
                  onChange={toggleSelectAllTeams}
                  onClick={(e) => e.stopPropagation()}
                  className="checkbox-two"
                />
                <strong>Select All</strong>
              </div>
              {teams.map((team, index) => (
                <div key={team.id} className="modal-team-row-two" onClick={() => toggleTeamSelection(team.id)}>
                  <input
                    type="checkbox"
                    checked={selectedTeams.includes(team.id)}
                    onChange={() => toggleTeamSelection(team.id)}
                    className="checkbox-two"
                  />
                  <span className="team-index">{index + 1}.</span>
                  <img
                    src={getImageUrl(team.team_logo, baseURL)}
                    alt={team.team_name}
                    className="team-logo-box-two"
                  />
                  <span className="team-name-two">{team.team_name} - ({team.team_short_name})</span>
                </div>
              ))}
            </div>
            <div className="modal-actions">
              <button onClick={confirmTeamSelectionAndGenerate} disabled={confirmingFixture} className="fixture-generate-btn">
                {confirmingFixture ? "Generating..." : `Generate ${selectedFixtureType}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPointsTable && (
        <div className="team-modal-overlay-points-table" onClick={() => setShowPointsTable(false)}>
          <div className="team-modal-points-table" onClick={(e) => e.stopPropagation()}>
            <IconButton className="fixture-model-close" onClick={() => setShowPointsTable(false)}>
              <CloseIcon className="fixture-model-closex-two" />
            </IconButton>

            <h2 style={{ textAlign: "center", marginBottom: 15 }}>🏆 Points Table</h2>

            {loadingPoints ? (
              <div className="spinner-container">
                <div className="spinner"></div>
                <p>Loading Points Table...</p>
              </div>
            ) : pointsTable.length === 0 ? (
              <p style={{ textAlign: "center" }}>No data available</p>
            ) : (
              <div className="points-modal">
                <div className="points-table-wrapper">
                  <table className="ipl-points-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Team</th>
                        <th>P</th>
                        <th>W</th>
                        <th>L</th>
                        <th>Pts</th>
                        <th>
                          {auctionSportType === "cricket" ? "NRR" : "Sets"}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pointsTable.map((row, index) => (
                        <tr key={row.id}>
                          <td>{index + 1}</td>
                          <td className="team-cell">
                            <img
                              src={getImageUrl(row.team.team_logo, baseURL)}
                              alt={row.team.team_name}
                              className="points-team-logo"
                            />
                            {row.team.team_name}
                          </td>
                          <td>{row.played}</td>
                          <td>{row.won}</td>
                          <td>{row.lost}</td>
                          <td><strong>{row.points}</strong></td>
                          <td><strong>
                            {auctionSportType === "cricket" ? (
                              Number(row.net_run_rate ?? 0).toFixed(2)
                            ) : (
                              `${row.sets_won ?? 0}-${row.sets_lost ?? 0}`
                            )}</strong>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            )}
          </div>
        </div>
      )}

      {showResultModal && activeFixture?.sport_type === 'cricket' && (
        <div className="team-modal-overlay">
          <div className="team-modal result-modal">

            <IconButton
              className="fixture-model-close"
              onClick={() => setShowResultModal(false)}
            >
              <CloseIcon className="fixture-model-closex" />
            </IconButton>

            {/* 🔹 Outside Title */}
            <div className="result-header">
              MATCH {manualFixtures.findIndex(f => f.id === activeFixture.id) + 1}
              {" "}–{" "}
              {activeFixture.team1_name} vs {activeFixture.team2_name}
            </div>

            <div className="middle-line"></div>

            {/* 🔹 Teams Row */}
            <div className="result-teams">
              <div className="result-team">
                <img src={getImageUrl(activeFixture.team1_logo, baseURL)} />
                <span>{activeFixture.team1_name}</span>
              </div>
              <div className="vs-text">VS</div>
              <div className="result-team">
                <img src={getImageUrl(activeFixture.team2_logo, baseURL)} />
                <span>{activeFixture.team2_name}</span>
              </div>
            </div>

            {/* 🔹 Scores */}
            <div className="result-grid">
              {/* TEAM 1 */}
              <div className="result-box-wrapper">
                <div className="result-box labeled-box cricket-score-box">
                  <div className="result-input-row">
                    <span className="result-label">Runs :</span>
                    <input
                      type="number"
                      value={resultData.team1_score}
                      readOnly={isViewOnly}
                      className={isViewOnly ? "readonly-input" : ""}
                      onChange={(e) =>
                        setResultData({ ...resultData, team1_score: e.target.value })
                      }
                    />
                  </div>

                  <div className="result-input-row">
                    <span className="result-label">Wickets :</span>
                    <input
                      type="number"
                      value={resultData.team1_wickets}
                      readOnly={isViewOnly}
                      className={isViewOnly ? "readonly-input" : ""}
                      onChange={(e) =>
                        setResultData({ ...resultData, team1_wickets: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* TEAM 2 */}
              <div className="result-box-wrapper">
                <div className="result-box labeled-box cricket-score-box">
                  <div className="result-input-row">
                    <span className="result-label">Runs :</span>
                    <input
                      type="number"
                      value={resultData.team2_score}
                      readOnly={isViewOnly}
                      className={isViewOnly ? "readonly-input" : ""}
                      onChange={(e) =>
                        setResultData({ ...resultData, team2_score: e.target.value })
                      }
                    />
                  </div>

                  <div className="result-input-row">
                    <span className="result-label">Wickets :</span>
                    <input
                      type="number"
                      value={resultData.team2_wickets}
                      readOnly={isViewOnly}
                      className={isViewOnly ? "readonly-input" : ""}
                      onChange={(e) =>
                        setResultData({ ...resultData, team2_wickets: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 🔹 Winner */}
            <select
              className={`result-select ${isViewOnly ? "readonly-select" : ""}`}
              disabled={isViewOnly}
              value={String(resultData.winner_team_id ?? "")}
              onChange={(e) =>
                setResultData({ ...resultData, winner_team_id: e.target.value })
              }
            >
              <option value="">Select Winner</option>
              <option value={activeFixture.team1_id}>{activeFixture.team1_name}</option>
              <option value={activeFixture.team2_id}>{activeFixture.team2_name}</option>
            </select>

            {activeFixture.status === "completed" && activeFixture.sport_type === "cricket" && (
              <div className="completed-result-text">
                <strong>{getTeamName(activeFixture.winner_team_id)}</strong>{" "}
                won the match against{" "}
                {getOpponentName(activeFixture.winner_team_id)}{" "}
                <strong>{calculateCricketResult()}</strong>
              </div>
            )}

            {/* 🔹 Save Button */}
            {!isViewOnly && (
              <div className="result-footer">
                <button
                  className="fixture-generate-btn"
                  onClick={() => saveResult(activeFixture.id)}
                >
                  Save Result
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {showResultModal && activeFixture?.sport_type === 'badminton' && (
        <div className="team-modal-overlay">
          <div className="team-modal result-modal">

            <IconButton
              className="fixture-model-close"
              onClick={() => setShowResultModal(false)}
            >
              <CloseIcon className="fixture-model-closex" />
            </IconButton>

            <div className="result-header">
              MATCH {manualFixtures.findIndex(f => f.id === activeFixture.id) + 1}
              {" "}–{" "}
              {activeFixture.team1_name} vs {activeFixture.team2_name}
            </div>

            <div className="middle-line"></div>

            <div className="result-teams">
              <div className="result-team">
                <img src={getImageUrl(activeFixture.team1_logo, baseURL)} />
                <span>{activeFixture.team1_name}</span>
              </div>

              <div className="vs-text">VS</div>

              <div className="result-team">
                <img src={getImageUrl(activeFixture.team2_logo, baseURL)} />
                <span>{activeFixture.team2_name}</span>
              </div>
            </div>

            <div className="result-games">
              {resultData.games.map((g, i) => (
                <div className="result-game-row spaced" key={i}>
                  <span className="game-label">Game {i + 1}</span>

                  <input
                    type="number"
                    value={g.team1}
                    readOnly={isViewOnly}
                    className={isViewOnly ? "readonly-input" : ""}
                    onChange={(e) => {
                      const games = [...resultData.games];
                      games[i].team1 = e.target.value;
                      setResultData({ ...resultData, games });
                    }}
                  />

                  <input
                    type="number"
                    value={g.team2}
                    readOnly={isViewOnly}
                    className={isViewOnly ? "readonly-input" : ""}
                    onChange={(e) => {
                      const games = [...resultData.games];
                      games[i].team2 = e.target.value;
                      setResultData({ ...resultData, games });
                    }}
                  />
                </div>
              ))}
            </div>

            <select
              className={`result-select ${isViewOnly ? "readonly-select" : ""}`}
              disabled={isViewOnly}
              value={String(resultData.winner_team_id ?? "")}
              onChange={(e) =>
                setResultData({ ...resultData, winner_team_id: e.target.value })
              }
            >
              <option value="">Select Winner</option>
              <option value={activeFixture.team1_id}>{activeFixture.team1_name}</option>
              <option value={activeFixture.team2_id}>{activeFixture.team2_name}</option>
            </select>

            {activeFixture.status === "completed" && activeFixture.sport_type === "badminton" && (() => {
              const { team1Sets, team2Sets } = calculateBadmintonSets();
              const winnerSets =
                activeFixture.winner_team_id === activeFixture.team1_id
                  ? team1Sets
                  : team2Sets;
              const loserSets =
                activeFixture.winner_team_id === activeFixture.team1_id
                  ? team2Sets
                  : team1Sets;

              return (
                <div className="completed-result-text">
                  <strong>{getTeamName(activeFixture.winner_team_id)}</strong> won the match against{" "}
                  {getOpponentName(activeFixture.winner_team_id)}{" "}
                  <strong>
                    by {winnerSets}-{loserSets} sets
                  </strong>
                </div>
              );
            })()}

            {!isViewOnly && (
              <div className="result-footer">
                <button
                  className="fixture-generate-btn"
                  onClick={() => saveResult(activeFixture.id)}
                >
                  Save Result
                </button>
              </div>
            )}

          </div>
        </div>
      )}
    </div>
  );
};
export default TeamFixture;