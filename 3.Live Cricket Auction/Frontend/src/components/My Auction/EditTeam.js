import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { baseURL } from "../../http";
import { FaArrowLeft } from 'react-icons/fa';
import { Edit, Delete, PhotoCamera } from "@mui/icons-material";
import Tooltip from "@mui/material/Tooltip";
import '../New Auction/New Auction.css';
import './EditTeam.css';
import { customAlert } from "../SweetAlertCommon/Custom";
import Cropper from "../Cropper/Cropper";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { getImageUrl } from "../../utils/imageUrl";

export default function EditTeam() {
  const location = useLocation();
  const { auctionId, teamId } = location.state || {};
  const navigate = useNavigate();

  const [pointsPerTeam, setPointsPerTeam] = useState(null);
  const [isHoveredImage, setIsHoveredImage] = useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [selectedImage, setSelectedImage] = useState(null);
  const [openCropper, setOpenCropper] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [team, setTeam] = useState({
    team_logo: null,          // File when user uploads; null otherwise
    team_name: '',
    team_short_name: '',
    owner_name: '',
    owner_contact: '',
    amount_available: '',     // store as integer string (no decimals)
    details: '',
    remove_logo: false,       // NEW: flag to tell backend to delete remote logo
  });

  useEffect(() => {
    const fetchTeamAndAuction = async () => {
      if (!auctionId || !teamId) {
        customAlert("Error", "Missing auctionId or teamId", "error");
        navigate('/auction/teams');
        return;
      }

      try {
        const response = await axios.get(`${baseURL}/auction/${auctionId}/teams/${teamId}`);
        const data = response.data.team;

        // Normalize amount_available: remove decimals, keep integer string
        let normalizedAmount = '';
        if (data.amount_available !== undefined && data.amount_available !== null && data.amount_available !== '') {
          const numeric = Number(data.amount_available);
          if (!isNaN(numeric)) {
            normalizedAmount = String(Math.trunc(numeric)); // drop decimals (.00)
          }
        }

        setTeam(prev => ({
          ...prev,
          team_name: data.team_name ?? '',
          team_short_name: data.team_short_name ?? '',
          owner_name: data.owner_name ?? '',
          owner_contact: data.owner_contact ?? '',
          amount_available: normalizedAmount,
          details: data.details ?? '',
          remove_logo: false, // default
        }));

        if (data.team_logo) {
          // if absolute URL (Cloudinary) use directly; otherwise prepend baseURL
          const isFullUrl = typeof data.team_logo === 'string' && (data.team_logo.startsWith('http://') || data.team_logo.startsWith('https://'));
          setPreviewImage(getImageUrl(data.team_logo));
        } else {
          setPreviewImage(null);
        }
      } catch (err) {
        console.error("Error fetching team:", err);
        customAlert("Error", "Failed to load team data.", "error");
      }

      try {
        const res2 = await axios.get(`${baseURL}/auction/${auctionId}`);
        setPointsPerTeam(res2.data.auction?.points_per_team ?? null);
      } catch (err) {
        console.error("Error fetching auction details:", err);
        // not fatal; just warn
      }

      setLoading(false);
    };

    fetchTeamAndAuction();
  }, [auctionId, teamId, navigate]);

  const [phoneError, setPhoneError] = useState("");

  const handlePhoneChange = (phone, data) => {
    // Format to E.164-ish display but keep as string
    const formattedPhone = phone ? `+${phone}`.replace(/^\++/, '+') : '';
    const phoneNumber = parsePhoneNumberFromString(formattedPhone);
    if (phoneNumber && phoneNumber.isValid()) {
      setPhoneError("");
      setTeam(prev => ({ ...prev, owner_contact: formattedPhone.trim() }));
    } else {
      setPhoneError("Phone Number is Invalid.");
      setTeam(prev => ({ ...prev, owner_contact: formattedPhone.trim() }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    // If editing amount_available, keep only integer digits (strip decimals and non-digits)
    if (name === 'amount_available') {
      const cleaned = (value ?? '').toString().replace(/[^0-9]/g, '');
      setTeam(prevTeam => ({ ...prevTeam, [name]: cleaned }));
    } else {
      setTeam(prevTeam => ({ ...prevTeam, [name]: value }));
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSelectedImage(null);
      // small delay to reset Cropper properly
      setTimeout(() => {
        setSelectedImage(reader.result);
        setOpenCropper(true);
      }, 50);
    };
    reader.readAsDataURL(file);
  };

  const dataURLtoBlob = (dataurl) => {
    const arr = dataurl.split(',');
    const mime = arr[0].match(/:(.*?);/)[1];
    const bstr = atob(arr[1]);
    let n = bstr.length;
    const u8arr = new Uint8Array(n);
    while (n--) u8arr[n] = bstr.charCodeAt(n);
    return new Blob([u8arr], { type: mime });
  };

  const handleCroppedImage = (dataUrl) => {
    setPreviewImage(dataUrl);
    const blob = dataURLtoBlob(dataUrl);
    const file = new File([blob], "cropped_team_logo.png", { type: blob.type || "image/png" });

    // set uploaded file and clear any remove flag (user replaced logo)
    setTeam(prev => ({ ...prev, team_logo: file, remove_logo: false }));

    customAlert('Team Logo Updated', 'Updated New Team Logo and cropped.', 'info');
  };

  const handleDeleteImage = () => {
    if (!previewImage && !team.team_logo) return;

    customAlert("Confirm", "Are you sure you want to remove this logo?", "warning").then((result) => {
      if (result.isConfirmed) {
        // mark for removal: clear local file and set remove flag so backend deletes remote image
        setTeam(prevTeam => ({ ...prevTeam, team_logo: null, remove_logo: true }));
        setPreviewImage(null);
        customAlert("Deleted", "Team logo marked for removal.", "info");
      }
    });
  };

  const validateTeam = () => {
    if (
      !team.team_name ||
      !team.team_short_name ||
      !team.owner_name ||
      !team.owner_contact ||
      !team.amount_available
    ) {
      customAlert(
        "Missing Fields",
        "Please fill all required fields.",
        "warning"
      );
      return false;
    }

    if (phoneError) {
      customAlert(
        "Invalid Phone Number",
        phoneError,
        "warning"
      );
      return false;
    }

    if (
      pointsPerTeam &&
      Number(team.amount_available) > Number(pointsPerTeam)
    ) {
      customAlert(
        "Invalid Amount",
        `Points Available cannot exceed Points per Team (${pointsPerTeam})`,
        "warning"
      );
      return false;
    }

    return true;
  };


  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSubmitting) return;

    // ❌ VALIDATE FIRST (NO SPINNER YET)
    if (!validateTeam()) return;

    // ✅ START SPINNER ONLY AFTER VALIDATION
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.append('team_name', team.team_name);
      formData.append('team_short_name', team.team_short_name);
      formData.append('owner_name', team.owner_name);
      formData.append('owner_contact', team.owner_contact);
      formData.append(
        'amount_available',
        team.amount_available
          ? String(Math.trunc(Number(team.amount_available)))
          : ''
      );
      formData.append('details', team.details ?? '');

      if (team.team_logo instanceof File) {
        formData.append('team_logo', team.team_logo);
      }

      if (team.remove_logo) {
        formData.append('remove_logo', '1');
      }

      await axios.post(
        `${baseURL}/auction/${auctionId}/teams/${teamId}/update`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );

      await customAlert(
        "Success",
        "Team updated successfully!",
        "success"
      );

      navigate('/auction/teams', { state: { auctionId } });

    } catch (error) {
      console.error('Error updating team:', error.response?.data || error);
      const msg =
        error.response?.data?.message ||
        "Failed to update team. Please try again.";
      customAlert("Error", msg, "error");
    } finally {
      setIsSubmitting(false); // 🔓 ALWAYS UNLOCK
    }
  };


  if (loading) {
    return (
      <div className="spinner-container">
        <div className="spinner"></div>
        <p>Loading Team details...</p>
      </div>
    );
  }

  return (
    <div className="EditTeam-container">
      <div className="EditTeam-header">
        <button className="EditTeam-back-btn" onClick={() => navigate('/auction/teams', { state: { auctionId } })}>
          <FaArrowLeft /> Back
        </button>
        <h2 className="EditTeam-title">Edit Team</h2>
      </div>

      <form onSubmit={handleSubmit} className="EditTeam-form">
        <div className="EditTeam-row">
          <div
            className="EditTeam-logo-wrapper"
            onMouseEnter={() => setIsHoveredImage(true)}
            onMouseLeave={() => setIsHoveredImage(false)}
          >
            <div className="EditTeam-logo-container">
              <img
                src={previewImage || "/default-logo.svg"}
                alt="Team Logo"
                className="EditTeam-logo"
              />
              <div className={`EditTeam-icon-wrap ${isHoveredImage ? "visible" : ""}`}>
                {previewImage ? (
                  <>
                    <Tooltip title="Edit Logo" arrow>
                      <label htmlFor="logo-upload" className="EditTeam-icon edit">
                        <Edit fontSize="small" />
                      </label>
                    </Tooltip>
                    <Tooltip title="Delete Logo" arrow>
                      <div className="EditTeam-icon delete" onClick={handleDeleteImage}>
                        <Delete fontSize="small" />
                      </div>
                    </Tooltip>
                  </>
                ) : (
                  <Tooltip title="Add Logo" arrow>
                    <label htmlFor="logo-upload" className="EditTeam-icon add">
                      <PhotoCamera fontSize="small" />
                    </label>
                  </Tooltip>
                )}
              </div>
            </div>
            <input
              type="file"
              id="logo-upload"
              accept="image/*"
              onChange={handleFileSelect}
              hidden
            />
          </div>

          <div className="EditTeam-input-group">
            <label>Team Name *</label>
            <input type="text" name="team_name" value={team.team_name} onChange={handleChange} required />
          </div>

          <div className="EditTeam-input-group">
            <label>Short Name *</label>
            <input type="text" name="team_short_name" value={team.team_short_name} onChange={handleChange} required />
          </div>
        </div>

        <div className="EditTeam-row">
          <div className="EditTeam-input-group">
            <label>Owner Name *</label>
            <input type="text" name="owner_name" value={team.owner_name} onChange={handleChange} required />
          </div>

          <div className="EditTeam-input-group">
            <label>Owner Contact Number *</label>
            <PhoneInput
              country={"in"}
              value={team.owner_contact}
              onChange={(value, data) => handlePhoneChange(value, data)}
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

        <div className="EditTeam-row">
          <div className="EditTeam-input-group">
            <label>Points Available *</label>
            <input
              type="number"
              name="amount_available"
              value={team.amount_available}
              onChange={handleChange}
              required
              min="0"
              step="1"
            />
          </div>

          <div className="EditTeam-input-group">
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

        <div className="EditTeam-buttons">
          <button
            type="submit"
            className="EditTeam-submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="btn-spinner" />
                <span>Updating...</span>
              </>
            ) : (
              "Update Team"
            )}
          </button>
        </div>
      </form>

      {/* Cropper Modal */}
      <Cropper
        open={openCropper}
        setOpen={setOpenCropper}
        setCroppedImageDataUrl={handleCroppedImage}
        initialImage={selectedImage}
      />
    </div>
  );
}
