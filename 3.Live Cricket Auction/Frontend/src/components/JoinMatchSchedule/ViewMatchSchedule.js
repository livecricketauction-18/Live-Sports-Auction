import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { baseURL } from "../../http";
import "./ViewMatchSchedule.css";
import { useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaCalendarAlt } from "react-icons/fa";
import { IconButton } from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import { getImageUrl } from "../../utils/imageUrl";
import { customAlert } from '../SweetAlertCommon/Custom';
import Swal from "sweetalert2";

const ViewMatchSchedule = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const auction_id = location.state?.auctionId;

    const [fixtures, setFixtures] = useState([]);
    const [pointsTable, setPointsTable] = useState([]);

    const [loading, setLoading] = useState(true);
    const [loadingPoints, setLoadingPoints] = useState(false);

    const [showPointsTable, setShowPointsTable] = useState(false);
    const [showResultModal, setShowResultModal] = useState(false);
    const [activeFixture, setActiveFixture] = useState(null);
    const [activeMatchIndex, setActiveMatchIndex] = useState(null);

    /* ================= FETCH ================= */

    const fetchFixtures = useCallback(async () => {
        const res = await axios.get(`${baseURL}/auction/${auction_id}/fixtures`);
        setFixtures(res.data.fixtures || []);
    }, [auction_id]);

    const fetchPointsTable = async () => {
        try {
            setLoadingPoints(true);

            const token = localStorage.getItem("token");
            if (!token) {
                customAlert("Login Required", "Please login to view points table", "warning");
                return;
            }

            const res = await axios.get(`${baseURL}/points-table/${auction_id}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            setPointsTable(res.data.points_table || []);
            setShowPointsTable(true);
        } catch (err) {
            customAlert("Error", "Failed to load points table", "error");
        } finally {
            setLoadingPoints(false);
        }
    };

    useEffect(() => {
        if (!auction_id) {
            navigate("/dashboard");
            return;
        }
        fetchFixtures().finally(() => setLoading(false));
    }, [fetchFixtures, auction_id, navigate]);

    /* ================= HELPERS ================= */

    const isCompleted = (fixture) =>
        fixture.status === "completed" ||
        fixture.status === "Completed" ||
        fixture.status === 1 ||
        fixture.status === true;

    const openResultModal = (fixture) => {
        if (!isCompleted(fixture)) return;
        setActiveFixture(fixture);
        setShowResultModal(true);
    };

    const getMiniResult = (f) => {
        if (!isCompleted(f)) return "";

        if (f.sport_type === "cricket") {
            if (f.winner_team_id === f.team1_id) {
                return `Won by ${f.team1_score - f.team2_score} runs`;
            }
            return `Won by ${10 - (f.team2_wickets || 0)} wickets`;
        }

        if (f.sport_type === "badminton" && f.game_scores) {
            let t1 = 0,
                t2 = 0;
            f.game_scores.forEach((g) => {
                if (g.team1 > g.team2) t1++;
                if (g.team2 > g.team1) t2++;
            });
            return `Won ${Math.max(t1, t2)}-${Math.min(t1, t2)}`;
        }
        return "";
    };

    const auctionSportType =
        pointsTable[0]?.team?.sport_type || fixtures[0]?.sport_type || "cricket";

    const isViewOnly = true;

    // same helpers from TeamFixture
    const getTeamName = (id) => {
        if (!id) return "";
        return id === activeFixture?.team1_id
            ? activeFixture?.team1_name
            : activeFixture?.team2_name;
    };

    const getOpponentName = (winnerId) => {
        if (!winnerId) return "";
        return winnerId === activeFixture?.team1_id
            ? activeFixture?.team2_name
            : activeFixture?.team1_name;
    };

    const calculateCricketResult = () => {
        const t1 = Number(activeFixture?.team1_score || 0);
        const t2 = Number(activeFixture?.team2_score || 0);

        if (t1 === t2) return "Match Tied";

        if (activeFixture?.winner_team_id === activeFixture?.team1_id) {
            return `by ${t1 - t2} runs`;
        }
        return `by ${10 - (activeFixture?.team2_wickets || 0)} wickets`;
    };

    const calculateBadmintonSets = () => {
        let team1Sets = 0;
        let team2Sets = 0;

        (activeFixture?.game_scores || []).forEach((g) => {
            if (Number(g.team1) > Number(g.team2)) team1Sets++;
            if (Number(g.team2) > Number(g.team1)) team2Sets++;
        });

        return { team1Sets, team2Sets };
    };

    const isLoser = (fixture, teamId) =>
        isCompleted(fixture) &&
        fixture?.winner_team_id &&
        Number(fixture.winner_team_id) !== Number(teamId);

    /* ================= UI ================= */

    return (
        <div className="fixture-container">
            <div className="fixture-header">
                <button className="fixture-back-btn" onClick={() => navigate(-1)}>
                    <FaArrowLeft /> Back
                </button>

                <h2 className="teamslist-title">Match Schedule</h2>

                <button
                    className="fixture-reset-btn header-points-btn"
                    onClick={fetchPointsTable}
                >
                    🏆 Points Table
                </button>
            </div>
            <div className="middle-line"></div>

            {/* ================= FIXTURES ================= */}
            <div className="fixture-table">
                {loading ? (
                    <div className="spinner-container">
                        <div className="spinner" />
                        <p>Loading Matches...</p>
                    </div>
                ) : fixtures.length === 0 ? (
                    <p>No fixtures found.</p>
                ) : (
                    fixtures.map((f, idx) => (
                        <div
                            key={f.id}
                            className={`fixture-row ${isCompleted(f) ? "match-completed" : ""
                                }`}
                        >
                            <div className="match-number">
                                <span className="match-label">MATCH {idx + 1}</span>
                                <div className="match-date">
                                    {f.date
                                        ? new Date(f.date).toLocaleDateString("en-IN", {
                                            weekday: "short",
                                            day: "numeric",
                                            month: "short",
                                            year: "numeric",
                                        })
                                        : "Date TBD"}
                                </div>
                                <div className="match-time">
                                    <FaCalendarAlt />{" "}
                                    {f.time
                                        ? new Date(`2000-01-01T${f.time}`).toLocaleTimeString(
                                            "en-IN",
                                            { hour: "2-digit", minute: "2-digit", hour12: true }
                                        )
                                        : "Time TBD"}
                                </div>
                            </div>

                            <div className="match-details">
                                <span className="team-name">
                                    <img
                                        src={getImageUrl(f.team1_logo, baseURL)}
                                        className={`team-logo ${isLoser(f, f.team1_id) ? "loser-logo" : ""}`}
                                        alt=""
                                    />
                                    {f.team1_name}
                                </span>

                                <span className="vs-text">v/s</span>

                                <span className="team-name">
                                    {f.team2_name}
                                    <img
                                        src={getImageUrl(f.team2_logo, baseURL)}
                                        className={`team-logo ${isLoser(f, f.team2_id) ? "loser-logo" : ""}`}
                                        alt=""
                                    />
                                </span>

                                <div className="match-mini-result-placeholder">
                                    {isCompleted(f) && (
                                        <div className="match-mini-result-badge">
                                            <div className="badge-team">
                                                {f.winner_team_id === f.team1_id
                                                    ? f.team1_name
                                                    : f.team2_name}
                                            </div>
                                            <div className="badge-result">
                                                {getMiniResult(f)}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            </div>

                            <div className="match-meta">
                                {f.venue || "Venue TBD"}
                                {f.sport_type === "cricket" && <> | {f.overs ?? 20} overs</>}
                                {f.sport_type === "badminton" && (
                                    <> | Best of {f.best_of_games}</>
                                )}
                            </div>

                            <div className="view-result-placeholder">
                                {isCompleted(f) && (
                                    <button
                                        className="fixture-reset-btn view-result-btn"
                                        onClick={() => {
                                            setActiveMatchIndex(idx + 1);
                                            openResultModal(f);
                                        }}
                                    >
                                        View Result
                                    </button>
                                )}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* ================= POINTS TABLE ================= */}
            {showPointsTable && (
                <div
                    className="team-modal-overlay-points-table"
                    onClick={() => setShowPointsTable(false)}
                >
                    <div className="team-modal-points-table" onClick={(e) => e.stopPropagation()}>
                        <IconButton className="fixture-model-close" onClick={() => setShowPointsTable(false)}>
                            <CloseIcon className="fixture-model-closex-two" />
                        </IconButton>
                        <h2 style={{ textAlign: "center" }}>🏆 Points Table</h2>

                        {loadingPoints ? (
                            <div className="spinner-container">
                                <div className="spinner" />
                            </div>
                        ) : (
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
                                            <th>{auctionSportType === "cricket" ? "NRR" : "Sets"}</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pointsTable.map((r, i) => (
                                            <tr key={r.id}>
                                                <td>{i + 1}</td>
                                                <td className="team-cell">
                                                    <img
                                                        src={getImageUrl(r.team.team_logo, baseURL)}
                                                        className="points-team-logo"
                                                        alt=""
                                                    />
                                                    {r.team.team_name}
                                                </td>
                                                <td>{r.played}</td>
                                                <td>{r.won}</td>
                                                <td>{r.lost}</td>
                                                <td>{r.points}</td>
                                                <td>
                                                    {auctionSportType === "cricket"
                                                        ? Number(r.net_run_rate || 0).toFixed(2)
                                                        : `${r.sets_won}-${r.sets_lost}`}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* ================= VIEW RESULT MODAL ================= */}
            {showResultModal && activeFixture?.sport_type === "cricket" && (
                <div className="team-modal-overlay">
                    <div className="team-modal result-modal">

                        <IconButton
                            className="fixture-model-close"
                            onClick={() => setShowResultModal(false)}
                        >
                            <CloseIcon className="fixture-model-closex" />
                        </IconButton>

                        <div className="result-header">
                            <span className="result-match-number">
                                MATCH {activeMatchIndex}
                            </span>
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

                        <div className="result-grid">
                            <div className="result-box-wrapper">
                                <div className="result-box cricket-score-box">
                                    <div className="result-input-row">
                                        <span className="result-label">Runs :</span>
                                        <input
                                            type="number"
                                            value={activeFixture.team1_score ?? 0}
                                            readOnly
                                            className="readonly-input"
                                        />
                                    </div>

                                    <div className="result-input-row">
                                        <span className="result-label">Wickets :</span>
                                        <input
                                            type="number"
                                            value={activeFixture.team1_wickets ?? 0}
                                            readOnly
                                            className="readonly-input"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="result-box-wrapper">
                                <div className="result-box cricket-score-box">
                                    <div className="result-input-row">
                                        <span className="result-label">Runs :</span>
                                        <input
                                            type="number"
                                            value={activeFixture.team2_score ?? 0}
                                            readOnly
                                            className="readonly-input"
                                        />
                                    </div>

                                    <div className="result-input-row">
                                        <span className="result-label">Wickets :</span>
                                        <input
                                            type="number"
                                            value={activeFixture.team2_wickets ?? 0}
                                            readOnly
                                            className="readonly-input"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <select
                            className="result-select readonly-select"
                            disabled
                            value={activeFixture.winner_team_id ?? ""}
                        >
                            <option value={activeFixture.team1_id}>
                                {activeFixture.team1_name}
                            </option>
                            <option value={activeFixture.team2_id}>
                                {activeFixture.team2_name}
                            </option>
                        </select>

                        <div className="completed-result-text">
                            <strong>{getTeamName(activeFixture.winner_team_id)}</strong>{" "}
                            won the match against{" "}
                            {getOpponentName(activeFixture.winner_team_id)}{" "}
                            <strong>{calculateCricketResult()}</strong>
                        </div>

                    </div>
                </div>
            )}

            {showResultModal && activeFixture?.sport_type === "badminton" && (
                <div className="team-modal-overlay">
                    <div className="team-modal result-modal">

                        <IconButton
                            className="fixture-model-close"
                            onClick={() => setShowResultModal(false)}
                        >
                            <CloseIcon className="fixture-model-closex" />
                        </IconButton>

                        <div className="result-header">
                            <span className="result-match-number">
                                MATCH {activeMatchIndex}
                            </span>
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
                            {activeFixture.game_scores.map((g, i) => (
                                <div className="result-game-row spaced" key={i}>
                                    <span className="game-label">Game {i + 1}</span>
                                    <input value={g.team1} readOnly className="readonly-input" />
                                    <input value={g.team2} readOnly className="readonly-input" />
                                </div>
                            ))}
                        </div>

                        <select
                            className="result-select readonly-select"
                            disabled
                            value={activeFixture.winner_team_id ?? ""}
                        >
                            <option value={activeFixture.team1_id}>
                                {activeFixture.team1_name}
                            </option>
                            <option value={activeFixture.team2_id}>
                                {activeFixture.team2_name}
                            </option>
                        </select>

                        {(() => {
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
                                    <strong>{getTeamName(activeFixture.winner_team_id)}</strong> won against{" "}
                                    {getOpponentName(activeFixture.winner_team_id)}{" "}
                                    <strong>by {winnerSets}-{loserSets} sets</strong>
                                </div>
                            );
                        })()}

                    </div>
                </div>
            )}

        </div>
    );
};

export default ViewMatchSchedule;
