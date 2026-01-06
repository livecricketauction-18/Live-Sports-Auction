import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { baseURL } from "../../http";
import { FaArrowLeft } from "react-icons/fa";
import { Edit, Delete, PhotoCamera } from "@mui/icons-material";
import Tooltip from "@mui/material/Tooltip";
import { customAlert } from "../SweetAlertCommon/Custom";
import Cropper from "../Cropper/Cropper";
import "./EditPlayer.css";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { getImageUrl } from "../../utils/imageUrl";

export default function EditPlayer() {
  const { state } = useLocation();
  const playerId = state?.playerId;
  const auctionId = state?.auctionId;
  const navigate = useNavigate();

  const [isHoveredImage, setIsHoveredImage] = useState(false);
  const [previewImage, setPreviewImage] = useState(null); // data URL or remote URL
  const [selectedImage, setSelectedImage] = useState(null);
  const [openCropper, setOpenCropper] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formattedBasePrice, setFormattedBasePrice] = useState("");
  const [sportType, setSportType] = useState("cricket");

  const [player, setPlayer] = useState({
    name: "",
    mobile: "",
    age: "",
    base_price: "",
    image: null,
    remove_image: false,

    // cricket
    jersey_name: "",
    jersey_number: "",
    jersey_style: "",
    jersey_size: "",
    batting_style: "",
    bowling_style: "",
    playing_style: "",

    // badminton (NEW)
    playing_category: "",
    player_style: "",
    competitive_level: "",
    dominant_hand: "",
  });

  const formatIndianNumber = (num) => {
    if (num === null || num === undefined || num === "") return "";
    const n = parseInt(num, 10);
    if (isNaN(n)) return "";
    return n.toLocaleString("en-IN");
  };

  useEffect(() => {
    if (!playerId) {
      customAlert("Error", "No playerId provided", "error");
      navigate(`/auction/players`, { state: { auctionId } });
      return;
    }

    setLoading(true);

    axios
      .get(`${baseURL}/players/show/${playerId}`)
      .then((res) => {
        const data = res.data;

        setSportType(data.sport_type || "cricket");

        setPlayer((prev) => ({
          ...prev,
          name: data.name || "",
          mobile: data.mobile || "",
          age: data.age || "",
          jersey_name: data.jersey_name || "",
          jersey_number: data.jersey_number || "",
          jersey_style: data.jersey_style || "",
          jersey_size: data.jersey_size || "",
          batting_style: data.batting_style || "",
          bowling_style: data.bowling_style || "",
          playing_style: data.playing_style || "",
          playing_category: data.playing_category || "",
          player_style: data.player_style || "",
          competitive_level: data.competitive_level || "",
          dominant_hand: data.dominant_hand || "",
          base_price: data.base_price ?? "",
          image: null,
          remove_image: false,
        }));

        setFormattedBasePrice(formatIndianNumber(data.base_price || 0));
        setPreviewImage(getImageUrl(data.image));
      })
      .catch((err) => {
        console.error("Failed to fetch player:", err);
        customAlert("Error", "Failed to load player data.", "error");
      })
      .finally(() => setLoading(false));
  }, [playerId, auctionId, navigate]);

  const [phoneError, setPhoneError] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "base_price") {
      const rawValue = value.replace(/[^0-9]/g, "");
      setPlayer((p) => ({ ...p, base_price: rawValue }));
      setFormattedBasePrice(formatIndianNumber(rawValue));
    } else {
      setPlayer((p) => ({ ...p, [name]: value }));
    }
  };

  const handlePhoneChange = (phone, data) => {
    const formattedPhone = phone ? `+${phone}`.replace(/^\++/, "+") : "";
    const phoneNumber = parsePhoneNumberFromString(formattedPhone);
    if (phoneNumber && phoneNumber.isValid()) {
      setPhoneError("");
      setPlayer((p) => ({ ...p, mobile: formattedPhone }));
    } else {
      setPhoneError("Invalid phone number");
      setPlayer((p) => ({ ...p, mobile: formattedPhone }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(null);
      setTimeout(() => {
        setSelectedImage(reader.result);
        setOpenCropper(true);
      }, 50);
    };
    reader.readAsDataURL(file);
  };

  const handleCroppedImage = (dataUrl) => {
    // convert dataUrl -> File
    const byteString = atob(dataUrl.split(",")[1]);
    const mimeString = dataUrl.split(",")[0].split(":")[1].split(";")[0];
    const ab = new ArrayBuffer(byteString.length);
    const ia = new Uint8Array(ab);
    for (let i = 0; i < byteString.length; i++) ia[i] = byteString.charCodeAt(i);
    const blob = new Blob([ab], { type: mimeString });
    const file = new File([blob], "cropped-player-image.png", { type: mimeString });

    setPreviewImage(dataUrl);
    setPlayer((prev) => ({ ...prev, image: file, remove_image: false }));

    customAlert("Player Image Updated", "Updated new player image and cropped.", "info");
  };

  const handleDeleteImage = () => {
    if (!previewImage && !player.image) return;

    customAlert("Confirm", "Are you sure you want to remove this image?", "warning").then((result) => {
      if (result.isConfirmed) {
        setPlayer((prev) => ({ ...prev, image: null, remove_image: true }));
        setPreviewImage(null);
        customAlert("Deleted", "Player image marked for removal.", "info");
      }
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;
    setIsSubmitting(true);

    if (!player.name || !player.mobile || !player.age || !player.base_price) {
      customAlert("Missing Fields", "Please fill all required fields.", "warning");
      setIsSubmitting(false);
      return;
    }

    if (
      sportType === "badminton" &&
      (!player.playing_category || !player.player_style || !player.competitive_level || !player.dominant_hand)
    ) {
      customAlert(
        "Missing Badminton Details",
        "Please fill all badminton-specific fields.",
        "warning"
      );
      setIsSubmitting(false);
      return;
    }

    if (phoneError) {
      customAlert("Invalid Phone", "Please enter a valid phone number.", "error");
      setIsSubmitting(false);
      return;
    }

    const formData = new FormData();
    formData.append("name", player.name);
    formData.append("mobile", player.mobile);
    formData.append("age", player.age ?? "");
    formData.append("jersey_name", player.jersey_name ?? "");
    formData.append("jersey_number", player.jersey_number ?? "");
    formData.append("jersey_style", player.jersey_style ?? "");
    formData.append("jersey_size", player.jersey_size ?? "");
    formData.append("batting_style", player.batting_style ?? "");
    formData.append("bowling_style", player.bowling_style ?? "");
    formData.append("playing_style", player.playing_style ?? "");
    formData.append("base_price", player.base_price ?? "");
    formData.append("playing_category", player.playing_category ?? "");
    formData.append("player_style", player.player_style ?? "");
    formData.append("competitive_level", player.competitive_level ?? "");
    formData.append("dominant_hand", player.dominant_hand ?? "");

    if (player.image instanceof File) {
      formData.append("image", player.image);
    }

    if (player.remove_image) {
      formData.append("remove_image", "1");
    }

    try {
      await axios.post(`${baseURL}/players/update/${playerId}`, formData);

      await customAlert("Success", "Player updated successfully!", "success");
      navigate(`/auction/players`, { state: { auctionId } });

    } catch (err) {
      console.error("Error updating player:", err.response?.data || err);
      const msg = err.response?.data?.message || "Error updating player.";
      customAlert("Error", msg, "error");
    } finally {
      setIsSubmitting(false);
    }
  };


  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner" />
        <p>Loading Player details...</p>
      </div>
    );
  }

  return (
    <div className="editplayer-container">
      <div className="editplayer-header">
        <button className="editplayer-back-btn" onClick={() => navigate(`/auction/players`, { state: { auctionId } })}>
          <FaArrowLeft /> Back
        </button>
        <h2 className="editplayer-title">Edit Player</h2>
      </div>

      <form onSubmit={handleSubmit} className="editplayer-form">
        <div className="editplayer-row">
          <div
            className="editplayer-img-wrapper"
            onMouseEnter={() => setIsHoveredImage(true)}
            onMouseLeave={() => setIsHoveredImage(false)}
          >
            <div className="editplayer-img-container">
              <img src={previewImage || "/default-logo.svg"} alt="Player" className="editplayer-img" />
              <div className={`editplayer-img-overlay ${isHoveredImage ? "visible" : ""}`}>
                {previewImage ? (
                  <>
                    <Tooltip title="Edit Image" arrow>
                      <label htmlFor="image-upload" className="editplayer-img-edit">
                        <Edit />
                      </label>
                    </Tooltip>
                    <Tooltip title="Delete Image" arrow>
                      <div className="editplayer-img-delete" onClick={handleDeleteImage}>
                        <Delete />
                      </div>
                    </Tooltip>
                  </>
                ) : (
                  <Tooltip title="Add Image" arrow>
                    <label htmlFor="image-upload" className="editplayer-img-add">
                      <PhotoCamera />
                    </label>
                  </Tooltip>
                )}
              </div>
            </div>
            <input type="file" id="image-upload" accept="image/*" onChange={handleFileChange} hidden />
          </div>

          <div className="editplayer-col">
            <label>Player Name *</label>
            <input type="text" name="name" value={player.name} onChange={handleChange} required />
          </div>
        </div>

        <div className="editplayer-row">
          <div className="editplayer-col">
            <label>Mobile *</label>
            <PhoneInput
              country={"in"}
              value={player.mobile}
              onChange={(phone, data) => {
                const formatted = phone ? `+${phone}`.replace(/^\++/, "+") : "";
                const phoneNumber = parsePhoneNumberFromString(formatted);
                if (phoneNumber && phoneNumber.isValid()) {
                  setPhoneError("");
                  setPlayer((p) => ({ ...p, mobile: formatted }));
                } else {
                  setPhoneError("Invalid phone number");
                  setPlayer((p) => ({ ...p, mobile: formatted }));
                }
              }}
              inputStyle={{ width: "100%" }}
              required
            />
            {phoneError && <div style={{ color: "red", fontSize: "small", marginTop: "1px" }}>{phoneError}</div>}
          </div>

          <div className="editplayer-col">
            <label>Age *</label>
            <input type="number" name="age" value={player.age} onChange={handleChange} required />
          </div>

          <div className="editplayer-col">
            <label>Base Price *</label>
            <input
              type="text"
              name="base_price"
              value={formattedBasePrice}
              onChange={(e) => handleChange({ target: { name: "base_price", value: e.target.value } })}
              required
            />
          </div>
        </div>

        <div className="editplayer-row">
          <div className="editplayer-col">
            <label>Jersey Name</label>
            <input type="text" name="jersey_name" value={player.jersey_name} onChange={handleChange} />
          </div>
          <div className="editplayer-col">
            <label>Jersey Number</label>
            <input type="text" name="jersey_number" value={player.jersey_number} onChange={handleChange} />
          </div>
          <div className="editplayer-col">
            <label>Jersey Style</label>
            <input type="text" name="jersey_style" value={player.jersey_style} onChange={handleChange} />
          </div>
          <div className="editplayer-col">
            <label>Jersey Size</label>
            <input type="text" name="jersey_size" value={player.jersey_size} onChange={handleChange} />
          </div>
        </div>

        {sportType === "cricket" && (
          <div className="editplayer-row">
            <div className="editplayer-col">
              <label>Playing Style</label>
              <select name="playing_style" value={player.playing_style} onChange={handleChange}>
                <option value="">Select</option>
                <option value="All-rounder">All-rounder</option>
                <option value="Batsman">Batsman</option>
                <option value="Bowler">Bowler</option>
                <option value="Wicket-keeper">Wicket-keeper</option>
              </select>
            </div>

            <div className="editplayer-col">
              <label>Batting Style</label>
              <select name="batting_style" value={player.batting_style} onChange={handleChange}>
                <option value="">Select</option>
                <option value="Right-hand">Right-hand</option>
                <option value="Left-hand">Left-hand</option>
              </select>
            </div>

            <div className="editplayer-col">
              <label>Bowling Style</label>
              <select name="bowling_style" value={player.bowling_style} onChange={handleChange}>
                <option value="">Select</option>
                <option value="Right-arm fast">Right-arm fast</option>
                <option value="Left-arm fast">Left-arm fast</option>
                <option value="Off-spinner">Off-spinner</option>
                <option value="Leg-spinner">Leg-spinner</option>
                <option value="Left-arm orthodox">Left-arm orthodox</option>
                <option value="Left-arm unorthodox">Left-arm unorthodox</option>
              </select>
            </div>
          </div>
        )}

        {sportType === "badminton" && (
          <div className="editplayer-row">

            <div className="editplayer-col">
              <label>Playing Category *</label>
              <select
                name="playing_category"
                value={player.playing_category}
                onChange={handleChange}
                required
              >
                <option value="">Select</option>
                <option value="Singles">Singles</option>
                <option value="Doubles">Doubles</option>
                <option value="Triples">Triples</option>
                <option value="Mixed">Mixed</option>
              </select>
            </div>

            <div className="editplayer-col">
              <label>Player Style *</label>
              <select
                name="player_style"
                value={player.player_style}
                onChange={handleChange}
                required
              >
                <option value="">Select</option>
                <option value="Attacking">Attacking</option>
                <option value="Defensive">Defensive</option>
                <option value="All-round">All-round</option>
              </select>
            </div>

            <div className="editplayer-col">
              <label>Competitive Level *</label>
              <select
                name="competitive_level"
                value={player.competitive_level}
                onChange={handleChange}
                required
              >
                <option value="Elite Captain">Elite Captain</option>
                <option value="Elite 1">Elite 1</option>
                <option value="Elite 2">Elite 2</option>
                <option value="Elite 3">Elite 3</option>
                <option value="Golden">Golden</option>
                <option value="Veterans">Veterans</option>
                <option value="Aspirants">Aspirants</option>
                <option value="Emerging Players">Emerging Players</option>
                <option value="Masters">Masters</option>
              </select>
            </div>

            <div className="editplayer-col">
              <label>Dominant Hand *</label>
              <select
                name="dominant_hand"
                value={player.dominant_hand}
                onChange={handleChange}
                required
              >
                <option value="">Select</option>
                <option value="Right">Right</option>
                <option value="Left">Left</option>
              </select>
            </div>

          </div>
        )}


        <div className="addplayer-btn-group">
          <button
            type="submit"
            className="editplayer-btn"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="btn-spinner" />
                <span>Updating...</span>
              </>
            ) : (
              "Update Player"
            )}
          </button>
        </div>
      </form>

      <Cropper open={openCropper} setOpen={setOpenCropper} setCroppedImageDataUrl={handleCroppedImage} initialImage={selectedImage} />
    </div>
  );
}
