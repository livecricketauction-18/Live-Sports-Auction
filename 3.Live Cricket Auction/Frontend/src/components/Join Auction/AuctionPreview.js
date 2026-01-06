import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaArrowLeft } from 'react-icons/fa';
import axios from 'axios';
import { baseURL } from "../../http";
import './AuctionPreview.css';
import { customAlert } from "../SweetAlertCommon/Custom";
import { getImageUrl } from "../../utils/imageUrl";

const AuctionPreview = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const auction_id = location.state?.auction_id;

  const [auctionDetails, setAuctionDetails] = useState(null);
  const [allPlayers, setAllPlayers] = useState([]);
  const [players, setPlayers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState(0);
  const [filterType, setFilterType] = useState('serial');
  const [backgroundKey, setBackgroundKey] = useState('auctionbg1');

  // ✅ Use PUBLIC_URL for static assets (backgrounds + stamps)
  const publicUrl = process.env.PUBLIC_URL || '';

  const backgrounds = {
    auctionbg1: `/auction-themes/auctionbg1.png`,
    auctionbg2: `/auction-themes/auctionbg2.png`,
    auctionbg3: `/auction-themes/auctionbg3.png`,
    auctionbg4: `/auction-themes/auctionbg4.png`,
    auctionbg5: `/auction-themes/auctionbg5.png`,
    auctionbg6: `/auction-themes/auctionbg6.png`,
    auctionbg7: `/auction-themes/auctionbg7.png`,
    auctionbg8: `/auction-themes/auctionbg8.png`,
    auctionbg9: `/auction-themes/auctionbg9.png`,
    auctionbg10: `/auction-themes/auctionbg10.png`,
    auctionbg11: `/auction-themes/auctionbg11.png`,
    auctionbg12: `/auction-themes/auctionbg12.png`,
    auctionbg13: `/auction-themes/auctionbg13.png`,
    auctionbg14: `/auction-themes/auctionbg14.png`,
    auctionbg15: `/auction-themes/auctionbg15.png`,
    auctionbg16: `/auction-themes/auctionbg16.png`,
  };

  const soldStampUrl = `/sold1.png`;
  const unsoldStampUrl = `/unsold1.png`;

  const backgroundThemeMap = {
    auctionbg1: 'theme1',
    auctionbg2: 'theme2',
    auctionbg3: 'theme3',
    auctionbg4: 'theme4',
    auctionbg5: 'theme5',
    auctionbg6: 'theme6',
    auctionbg7: 'theme7',
    auctionbg8: 'theme8',
    auctionbg9: 'theme9',
    auctionbg10: 'theme10',
    auctionbg11: 'theme11',
    auctionbg12: 'theme12',
    auctionbg13: 'theme13',
    auctionbg14: 'theme14',
    auctionbg15: 'theme15',
    auctionbg16: 'theme16',
  };

  const backgroundTextColors = {
    theme1: {
      playerName: '#ffffff', //white 
      playerRole: '#ffffff', //white 
      playerInfo: '#16213e', //navy blue  
    },
    theme2: {
      playerName: '#16213e', //navy blue  
      playerRole: '#16213e', //navy blue
      playerInfo: '#ffffff', //white     
    },
    theme3: {
      playerName: '#ffa500', //orange
      playerRole: '#ffa500', //orange
      playerInfo: '#ffffff', //white
    },
    theme4: {
      playerName: '#16213e', //navy blue  
      playerRole: '#16213e', //navy blue  
      playerInfo: '#ffffff', //white    
    },
    theme5: {
      playerName: '#ffa500', //orange    
      playerRole: '#ffa500', //orange 
      playerInfo: '#00ffcc', //sky Blue
    },
    theme6: {
      playerName: '#ffffff', //white     
      playerRole: '#ffffff', //white  
      playerInfo: '#ffffff', //white        
    },
    theme7: {
      playerName: '#16213e', //navy blue  
      playerRole: '#16213e', //navy blue
      playerInfo: '#16213e', //navy blue      
    },
    theme8: {
      playerName: '#ffffff', //white     
      playerRole: '#ffffff', //white  
      playerInfo: '#ffffff', //white        
    },
    theme9: {
      playerName: '#ffa500', //orange    
      playerRole: '#ffa500', //orange  
      playerInfo: '#ffffff', //white        
    },
    theme10: {
      playerName: '#ffa500', //orange 
      playerRole: '#ffa500', //orange  
      playerInfo: '#ffffff', //white      
    },
    theme11: {
      playerName: '#ffa500', //orange    
      playerRole: '#ffa500', //orange 
      playerInfo: '#ffffff', //white 
    },
    theme12: {
      playerName: '#ffa500', //orange    
      playerRole: '#ffa500', //orange 
      playerInfo: '#ffffff', //white     
    },
    theme13: {
      playerName: '#ffa500', //orange    
      playerRole: '#ffa500', //orange 
      playerInfo: '#ffffff', //white     
    },
    theme14: {
      playerName: '#ffa500', //orange     
      playerRole: '#ffa500', //orange   
      playerInfo: '#16213e', //navy blue   
    },
    theme15: {
      playerName: '#ffa500', //orange   
      playerRole: '#ffa500', //orange
      playerInfo: '#16213e', //navy blue    
    },
    theme16: {
      playerName: '#ffffff', //white     
      playerRole: '#ffffff', //white  
      playerInfo: '#ffffff', //white        
    },
  };

  const initialBackground =
    localStorage.getItem(`selectedBackground_${auction_id}`) || 'auctionbg1';
  const initialTheme = backgroundThemeMap[initialBackground];

  const [textColors, setTextColors] = useState(
    backgroundTextColors[initialTheme] || backgroundTextColors.theme1
  );

  const totalPlayers = allPlayers.length;
  const soldPlayers = allPlayers.filter(p => p.sold_status === 'sold').length;
  const unsoldPlayers = allPlayers.filter(p => p.sold_status === 'unsold').length;

  // Redirect back if no auction_id
  useEffect(() => {
    if (!auction_id) {
      navigate(-1);
    }
  }, [auction_id, navigate]);

  // Load background key and theme from localStorage based on auction_id
  useEffect(() => {
    if (auction_id) {
      const storedBg = localStorage.getItem(`selectedBackground_${auction_id}`);
      if (storedBg && backgrounds[storedBg]) {
        setBackgroundKey(storedBg);
        const themeKey = backgroundThemeMap[storedBg];
        if (themeKey && backgroundTextColors[themeKey]) {
          setTextColors(backgroundTextColors[themeKey]);
        }
      }
    }
  }, [auction_id]);

  // Fetch auction details, players, teams
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [auctionRes, playersRes, teamsRes] = await Promise.all([
          axios.get(`${baseURL}/auction/${auction_id}`),
          axios.get(`${baseURL}/players/${auction_id}`),
          axios.get(`${baseURL}/auction/${auction_id}/teams`),
        ]);

        const allFetchedPlayers = playersRes.data;

        setAuctionDetails(auctionRes.data.auction);
        setAllPlayers(allFetchedPlayers);
        setPlayers(allFetchedPlayers);
        setTeams(teamsRes.data.teams);
      } catch (error) {
        customAlert('Error', 'Failed to fetch auction data.', 'error');
      }
    };

    if (auction_id) {
      fetchData();
    }
  }, [auction_id]);

  // Apply filters to player list
  const applyFilter = (type) => {
    let filtered = [];

    switch (type) {
      case 'serial':
        filtered = [...allPlayers];
        break;
      case 'sold':
        filtered = allPlayers.filter(p => p.sold_status === 'sold');
        break;
      case 'unsold':
        filtered = allPlayers.filter(p => p.sold_status === 'unsold');
        break;
      case 'batters':
        filtered = allPlayers.filter(p => p.playing_style?.toLowerCase().includes('bat'));
        break;
      case 'bowlers':
        filtered = allPlayers.filter(p => p.playing_style?.toLowerCase().includes('bowl'));
        break;
      case 'allrounders':
        filtered = allPlayers.filter(p => p.playing_style?.toLowerCase().includes('all'));
        break;

      // ===== BADMINTON LEVEL FILTERS =====
      case 'level_elite_captain':
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Elite Captain'
        );
        break;

      case 'level_elite_1':
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Elite 1'
        );
        break;

      case 'level_elite_2':
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Elite 2'
        );
        break;

      case 'level_elite_3': // ✅ NEW
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Elite 3'
        );
        break;

      case 'level_golden':
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Golden'
        );
        break;

      case 'level_veterans':
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Veterans'
        );
        break;

      case 'level_beginners':
        filtered = allPlayers.filter(
          p =>
            p.competitive_level === 'Aspirants'
        );
        break;

      case 'level_emerging':
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Emerging Players'
        );
        break;

      case 'level_masters':
        filtered = allPlayers.filter(
          p => p.competitive_level === 'Masters'
        );
        break;

      case 'base_price_desc':
        filtered = [...allPlayers].sort((a, b) => b.base_price - a.base_price);
        break;

      default:
        filtered = [...allPlayers];
    }

    if (filtered.length === 0) {
      customAlert(
        "No Players Found",
        `No players found for "${type}" filter. Resetting to All Players.`,
        "info"
      );
      setFilterType('serial');
      setPlayers([...allPlayers]);
      setCurrentPlayerIndex(0);
    } else {
      setFilterType(type);
      setPlayers(filtered);
      setCurrentPlayerIndex(0);
    }
  };

  const handleNextPlayer = () => {
    if (currentPlayerIndex < players.length - 1) {
      setCurrentPlayerIndex(prev => prev + 1);
    } else {
      customAlert('End of List', 'You have reached the end of the list.', 'info');
    }
  };

  const handlePreviousPlayer = () => {
    if (currentPlayerIndex > 0) {
      setCurrentPlayerIndex(prev => prev - 1);
    }
  };

  if (!auctionDetails || players.length === 0) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading Live Auction...</p>
      </div>
    );
  }

  const player = players[currentPlayerIndex];

  return (
    <div className="auction-preview-container">
      <div className="auction-preview-header">
        <button className="AuctionFixture-back-btn" onClick={() => navigate(-1)}>
          <FaArrowLeft /> Back
        </button>
      </div>

      <div className="auction-preview-auction">
        <h5>Auction Code : {auctionDetails.auction_code}</h5>
        <h3>
          {auctionDetails.auction_name} ➣ Season - {auctionDetails.auction_season}
        </h3>
        <h5>Date : {auctionDetails.auction_date}</h5>
      </div>

      <div
        className="auction-preview-card"
        style={{
          backgroundImage: `url(${backgrounds[backgroundKey]})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <div className="auction-preview-serial">{currentPlayerIndex + 1}</div>

        <div className="auction-preview-image-wrapper">
          <img
            src={getImageUrl(player.image, baseURL)}
            alt={player.name}
            className="auction-preview-image"
          />
          {/* Filter Dropdown */}
          <select
            className="auction-preview-filter"
            value={filterType}
            onChange={(e) => applyFilter(e.target.value)}
          >
            <option value="serial">All Players</option>
            <option value="sold">Sold</option>
            <option value="unsold">Unsold</option>

            {auctionDetails?.sport_type === "cricket" && (
              <>
                <option value="batters">Batters</option>
                <option value="bowlers">Bowlers</option>
                <option value="allrounders">All-rounders</option>
              </>
            )}

            {auctionDetails?.sport_type === "badminton" && (
              <>
                <option value="level_elite_captain">Elite Captain</option>
                <option value="level_elite_1">Elite 1</option>
                <option value="level_elite_2">Elite 2</option>
                <option value="level_elite_3">Elite 3</option>
                <option value="level_golden">Golden</option>
                <option value="level_veterans">Veterans</option>
                <option value="level_aspirants">Aspirants</option>
                <option value="level_emerging">Emerging Players</option>
                <option value="level_masters">Masters</option>
              </>
            )}

            <option value="base_price_desc">Base Price (High to Low)</option>
          </select>
        </div>

        <div className="auction-preview-info">
          <div
            className="auction-preview-name"
            style={{ color: textColors.playerName }}
          >
            {player.name}
          </div>
          <div
            className="auction-preview-role"
            style={{ color: textColors.playerRole }}
          >
            {auctionDetails?.sport_type === "badminton"
              ? player.competitive_level
              : player.playing_style}
          </div>

          <h2 style={{ color: textColors.playerInfo }}>
            Base Price: ₹{parseInt(player.base_price).toLocaleString('en-IN')}
          </h2>

          <h2
            style={{ color: textColors.playerInfo }}
            className={
              player.sold_status === 'sold' ? 'sold-status' : 'unsold-status'
            }
          >
            Status: {player.sold_status ? player.sold_status.toUpperCase() : 'Not Yet Sold'}
          </h2>

          {/* ✅ Use PUBLIC_URL-based stamps */}
          {player.sold_status === 'sold' && (
            <img
              src={soldStampUrl}
              alt="Sold"
              className="status-pre-stamp1"
            />
          )}
          {player.sold_status === 'unsold' && (
            <img
              src={unsoldStampUrl}
              alt="Unsold"
              className="status-pre-stamp2"
            />
          )}

          {player.sold_status === 'sold' ? (
            <h2 style={{ color: textColors.playerInfo }}>
              Sold to:{' '}
              {teams.find(t => t.id === player.sold_team_id)?.team_short_name ||
                'N/A'}{' '}
              for ₹{player.sold_price.toLocaleString('en-IN')}
            </h2>
          ) : (
            <h2>&nbsp;</h2>
          )}

          <div className="auction-preview-buttons">
            <button
              onClick={handlePreviousPlayer}
              disabled={currentPlayerIndex === 0}
            >
              Prev
            </button>
            <button
              onClick={handleNextPlayer}
              disabled={currentPlayerIndex === players.length - 1}
            >
              Next
            </button>
          </div>

          <div className="auction-preview-counts">
            <h4 style={{ color: textColors.playerName }}>
              ➤ Total Players : {totalPlayers}
            </h4>
            <h4 style={{ color: textColors.playerName }}>
              ➤ Sold Players : {soldPlayers}
            </h4>
            <h4 style={{ color: textColors.playerName }}>
              ➤ Unsold Players : {unsoldPlayers}
            </h4>
          </div>
        </div>
      </div>

      <div className="auction-preview-nav-buttons">
        <button
          onClick={() =>
            navigate('/auction/teampoints-preview', { state: { auction_id } })
          }
        >
          Team Points
        </button>
        <button
          onClick={() =>
            navigate('/auction/players-preview', { state: { auction_id } })
          }
        >
          Players List
        </button>
        <button
          onClick={() =>
            navigate('/auction/teams-preview', { state: { auction_id } })
          }
        >
          Teams List
        </button>
        <button
          onClick={() =>
            navigate('/auction/info-preview', { state: { auction_id } })
          }
        >
          Auction Info
        </button>
      </div>
    </div>
  );
};

export default AuctionPreview;
