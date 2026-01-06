import React, { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axios from "axios";
import { baseURL } from "../../http";
import { FaArrowLeft } from "react-icons/fa";
import { Edit, Delete, PhotoCamera } from "@mui/icons-material";
import Tooltip from "@mui/material/Tooltip";
import { customAlert } from "../SweetAlertCommon/Custom";
import "../New Auction/New Auction.css";
import Cropper from "../Cropper/Cropper";
import "./AddTeams.css";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { parsePhoneNumberFromString } from "libphonenumber-js";

export default function AddTeam() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const auctionId = state?.auctionId;

  const [openCropper, setOpenCropper] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [previewImage, setPreviewImage] = useState("/default-logo.svg");
  const [isHoveredImage, setIsHoveredImage] = useState(false);

  const [pointsPerTeam, setPointsPerTeam] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitType, setSubmitType] = useState(null);

  const [team, setTeam] = useState({
    team_logo: null,
    team_name: "",
    team_short_name: "",
    owner_name: "",
    owner_contact: "",
    amount_available: "",
    details: "",
  });

  const [phoneError, setPhoneError] = useState("");

  /* ================= FETCH AUCTION ================= */
  useEffect(() => {
    if (!auctionId) {
      customAlert("Error", "Auction ID is missing.", "error");
      navigate("/my-auction");
      return;
    }

    axios
      .get(`${baseURL}/auction/${auctionId}`)
      .then((res) => setPointsPerTeam(res.data.auction.points_per_team))
      .catch(() =>
        customAlert("Error", "Failed to fetch auction details.", "error")
      );
  }, [auctionId, navigate]);

  /* ================= HANDLERS ================= */

  const handleChange = (e) => {
    const { name, value } = e.target;
    setTeam((p) => ({ ...p, [name]: value }));
  };

  const handlePhoneChange = (phone, data) => {
    const formatted = `+${data.dialCode} ${phone.slice(data.dialCode.length)}`;
    const parsed = parsePhoneNumberFromString(formatted);

    if (parsed && parsed.isValid()) {
      setPhoneError("");
    } else {
      setPhoneError("Phone Number is Invalid.");
    }

    setTeam((p) => ({ ...p, owner_contact: formatted.trim() }));
  };

  const handleFileSelectForCropper = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(reader.result);
      setOpenCropper(true);
    };
    reader.readAsDataURL(file);
  };

  const handleCroppedImage = (dataUrl) => {
    setPreviewImage(dataUrl);
    setOpenCropper(false);

    const arr = dataUrl.split(",");
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    const u8arr = new Uint8Array(bstr.length);
    for (let i = 0; i < bstr.length; i++) u8arr[i] = bstr.charCodeAt(i);

    const file = new File([u8arr], "team_logo.png", { type: mime });
    setTeam((p) => ({ ...p, team_logo: file }));

    customAlert("Selected Logo", "Team logo selected and cropped.", "info");
  };

  const handleDeleteImage = () => {
    setTeam((p) => ({ ...p, team_logo: null }));
    setPreviewImage("/default-logo.svg");
    customAlert("Removed", "Team logo removed.", "info");
  };


  const validateTeam = () => {
    if (
      !team.team_name ||
      !team.team_short_name ||
      !team.owner_name ||
      !team.owner_contact ||
      !team.amount_available
    ) {
      customAlert("Missing Fields", "Fill all required fields.", "warning");
      return false;
    }

    if (phoneError) {
      customAlert("Invalid Phone", phoneError, "warning");
      return false;
    }

    if (parseInt(team.amount_available) > parseInt(pointsPerTeam)) {
      customAlert(
        "Invalid Amount",
        `Amount cannot exceed ${pointsPerTeam}`,
        "warning"
      );
      return false;
    }

    return true;
  };

  /* ================= FORM SUBMIT ================= */

  const submitTeam = async (addNew = false) => {
    const formData = new FormData();

    formData.append("team_name", team.team_name);
    formData.append("team_short_name", team.team_short_name);
    formData.append("owner_name", team.owner_name);
    formData.append("owner_contact", team.owner_contact);
    formData.append("amount_available", team.amount_available);
    formData.append("details", team.details || "");
    formData.append("auction_id", auctionId);

    if (team.team_logo instanceof File) {
      formData.append("team_logo", team.team_logo);
    }

    await axios.post(`${baseURL}/add-team`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    if (addNew) {
      setTeam({
        team_logo: null,
        team_name: "",
        team_short_name: "",
        owner_name: "",
        owner_contact: "",
        amount_available: "",
        details: "",
      });
      setPreviewImage("/default-logo.svg");
    } else {
      navigate("/auction/teams", { state: { auctionId } });
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    // ❌ validate first
    if (!validateTeam()) return;

    setIsSubmitting(true);
    setSubmitType("save");

    try {
      await submitTeam(false);
      customAlert("Success", "Team added successfully.", "success");
    } catch {
      customAlert("Error", "Failed to add team.", "error");
    } finally {
      setIsSubmitting(false);
      setSubmitType(null);
    }
  };


  const handleSaveAndAddNew = async () => {
    if (isSubmitting) return;

    // ❌ validate first
    if (!validateTeam()) return;

    setIsSubmitting(true);
    setSubmitType("saveAndNew");

    try {
      await submitTeam(true);
      customAlert("Success", "Team added. Add another!", "success");
    } catch {
      customAlert("Error", "Failed to add team.", "error");
    } finally {
      setIsSubmitting(false);
      setSubmitType(null);
    }
  };


  /* ================= JSX ================= */

  return (
    <div className="AddTeam-container">
      <div className="AddTeam-header">
        <button
          className="AddTeam-back-btn"
          onClick={() => navigate("/auction/teams", { state: { auctionId } })}
        >
          <FaArrowLeft /> Back
        </button>
        <h2 className="AddTeam-title">Add Teams</h2>
      </div>

      <form onSubmit={handleSubmit} className="AddTeam-form">
        <div className="AddTeam-row">
          <div
            className="AddTeam-logo-wrapper"
            onMouseEnter={() => setIsHoveredImage(true)}
            onMouseLeave={() => setIsHoveredImage(false)}
          >
            <div className="AddTeam-logo-container">
              <img
                src={previewImage}
                alt="Team Logo"
                className="AddTeam-logo"
              />

              <div
                className={`AddTeam-icon-wrap ${isHoveredImage ? "visible" : ""
                  }`}
              >
                {team.team_logo ? (
                  <>
                    <Tooltip title="Edit Logo">
                      <label htmlFor="logo-upload" className="AddTeam-icon edit">
                        <Edit />
                      </label>
                    </Tooltip>
                    <Tooltip title="Delete Logo">
                      <div
                        className="AddTeam-icon delete"
                        onClick={handleDeleteImage}
                      >
                        <Delete />
                      </div>
                    </Tooltip>
                  </>
                ) : (
                  <Tooltip title="Add Logo">
                    <label htmlFor="logo-upload" className="AddTeam-icon add">
                      <PhotoCamera />
                    </label>
                  </Tooltip>
                )}
              </div>
            </div>

            <input
              type="file"
              id="logo-upload"
              accept="image/*"
              onChange={handleFileSelectForCropper}
              hidden
            />
          </div>

          <div className="AddTeam-input-group">
            <label>Team Name *</label>
            <input
              type="text"
              name="team_name"
              value={team.team_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="AddTeam-input-group">
            <label>Short Name *</label>
            <input
              type="text"
              name="team_short_name"
              value={team.team_short_name}
              onChange={handleChange}
              required
            />
          </div>
        </div>

        <div className="AddTeam-row">
          <div className="AddTeam-input-group">
            <label>Owner Name *</label>
            <input
              type="text"
              name="owner_name"
              value={team.owner_name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="AddTeam-input-group">
            <label>Owner Contact Number *</label>
            <PhoneInput
              country={"in"}
              value={team.owner_contact}
              onChange={handlePhoneChange}
              inputStyle={{ width: "100%" }}
              inputProps={{ required: true }}
            />
            {phoneError && (
              <div style={{ color: "red", fontSize: "small", marginTop: "1px" }}>
                {phoneError}
              </div>
            )}
          </div>
        </div>

        <div className="AddTeam-row">
          <div className="AddTeam-input-group">
            <label>Auction Points Available *</label>
            <input
              type="number"
              name="amount_available"
              value={team.amount_available}
              onChange={handleChange}
              required
            />
          </div>

          <div className="AddTeam-input-group">
            <label>Details</label>
            <textarea
              name="details"
              value={team.details}
              onChange={handleChange}
              rows="4"
              style={{ resize: "none" }}
            />
          </div>
        </div>

        <div className="AddTeam-buttons">
          <button type="submit" className="AddTeam-submit" disabled={isSubmitting}>
            {isSubmitting && submitType === "save" ? "Saving..." : "Save Team"}
          </button>

          <button
            type="button"
            className="AddTeam-submit"
            onClick={handleSaveAndAddNew}
            disabled={isSubmitting}
          >
            {isSubmitting && submitType === "saveAndNew"
              ? "Saving..."
              : "Save and Add New"}
          </button>
        </div>
      </form>

      <Cropper
        open={openCropper}
        setOpen={setOpenCropper}
        setCroppedImageDataUrl={handleCroppedImage}
        initialImage={selectedImage}
      />
    </div>
  );
}